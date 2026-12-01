import type { Client } from "../types/client";
import type { Cleaning } from "../types/cleaning";
import type { Payment } from "../types/payment";
import type { Member } from "../context/MemberContext";
import { calculateCleaningHelperPayout } from "./paymentCalculations";

export type WorkedEarning = {
  id: string;
  date: string;
  clientName: string;
  gross: number | null;
  helperCost: number | null;
  net: number | null;
  source: "invoice" | "configured" | "monthly-allocated" | "unavailable";
  issue?: string;
};

type WorkedEarningsInput = {
  clients: readonly Client[];
  cleanings: readonly Cleaning[];
  payments: readonly Payment[];
  helpers: readonly Member[];
  matchesPeriod: (date: string) => boolean;
  matchesClient: (clientId: string) => boolean;
  today?: string;
};

const cents = (amount: number) => Math.round(amount * 100);
const asMoney = (amountCents: number) => amountCents / 100;

const validPrice = (price: number) =>
  Number.isFinite(price) && price > 0 && price <= 50000;

const validCost = (amount: number) =>
  Number.isFinite(amount) && amount >= 0;

const cleaningKey = (cleaning: Cleaning) =>
  cleaning.firestoreId ??
  `${cleaning.clientId}-${cleaning.date}-${cleaning.startTime}`;

/**
 * Work-date view (not a cash or invoice report).
 *
 * Biweekly: per-cleaning reference price is the work value, independent of
 * the date when an invoice closes. This is an estimate, not historical billed
 * revenue. Per-cleaning: an existing matching invoice supplies actual price
 * and helper cost where present. Fixed monthly: spread one monthly rate across
 * ALL completed visits for that client/month (even when viewing a date range).
 *
 * Never create or modify a cleaning, client, helper or payment record here.
 */
export function calculateWorkedEarnings({
  clients,
  cleanings,
  payments,
  helpers,
  matchesPeriod,
  matchesClient,
  today,
}: WorkedEarningsInput) {
  const clientsById = new Map(
    clients.filter((client) => client.firestoreId)
      .map((client) => [client.firestoreId as string, client]),
  );

  const completed = cleanings
    .filter((cleaning) =>
      cleaning.status === "Completed" &&
      /^\d{4}-\d{2}-\d{2}$/.test(cleaning.date))
    .sort((a, b) =>
      a.date.localeCompare(b.date) ||
      a.startTime.localeCompare(b.startTime) ||
      cleaningKey(a).localeCompare(cleaningKey(b)));

  // Monthly allocations use the full calendar month, not just visible rows.
  const completedByClientMonth = new Map<string, Cleaning[]>();
  for (const cleaning of completed) {
    const key = `${cleaning.clientId}:${cleaning.date.slice(0, 7)}`;
    const existing = completedByClientMonth.get(key) ?? [];
    existing.push(cleaning);
    completedByClientMonth.set(key, existing);
  }

  const perCleaningPayments = new Map<string, Payment[]>();
  for (const payment of payments) {
    if (payment.billingType === "Biweekly" ||
        payment.billingType === "Fixed Monthly" ||
        !payment.cleaningId) {
      continue;
    }
    const key = `${payment.clientId}:${payment.cleaningId}`;
    const existing = perCleaningPayments.get(key) ?? [];
    existing.push(payment);
    perCleaningPayments.set(key, existing);
  }

  const unconfirmedCount = today
    ? cleanings.filter((cleaning) =>
        cleaning.status === "Scheduled" &&
        cleaning.date < today &&
        matchesPeriod(cleaning.date) &&
        matchesClient(cleaning.clientId),
      ).length
    : 0;

  const entries: WorkedEarning[] = [];
  let grossCents = 0;
  let helperCents = 0;
  let incompleteCount = 0;
  let estimatedCount = 0;

  for (const cleaning of completed) {
    if (!matchesPeriod(cleaning.date) ||
        !matchesClient(cleaning.clientId)) continue;

    const id = cleaningKey(cleaning);
    const client = clientsById.get(cleaning.clientId);
    const clientName = client?.name || cleaning.clientName || "Unknown client";

    const unavailable = (issue: string) => {
      incompleteCount++;
      entries.push({
        id,
        date: cleaning.date,
        clientName,
        gross: null,
        helperCost: null,
        net: null,
        source: "unavailable",
        issue,
      });
    };

    if (!client) {
      unavailable("Client record missing.");
      continue;
    }

    let chargedCents: number;
    let payoutCents: number;
    let source: WorkedEarning["source"] = "configured";

    if (client.billingType === "Fixed Monthly") {
      if (!validPrice(client.monthlyRate)) {
        unavailable("Monthly rate is missing.");
        continue;
      }

      const monthCleanings = completedByClientMonth.get(
        `${cleaning.clientId}:${cleaning.date.slice(0, 7)}`,
      ) ?? [];
      const position = monthCleanings.indexOf(cleaning);
      if (position === -1 || monthCleanings.length === 0) {
        unavailable("Unable to distribute monthly amount.");
        continue;
      }

      const rateCents = cents(client.monthlyRate);
      const base = Math.floor(rateCents / monthCleanings.length);
      chargedCents = base +
        (position < rateCents % monthCleanings.length ? 1 : 0);
      source = "monthly-allocated";
    } else {
      if (!validPrice(client.pricePerCleaning)) {
        unavailable("Per-cleaning reference price is missing.");
        continue;
      }
      chargedCents = cents(client.pricePerCleaning);
    }

    const linked = client.billingType === "Per Cleaning" &&
      cleaning.firestoreId
      ? perCleaningPayments.get(`${cleaning.clientId}:${cleaning.firestoreId}`)
      : undefined;

    if (linked && linked.length > 1) {
      unavailable("Multiple invoices match this cleaning; review needed.");
      continue;
    }

    // Actual single-visit invoice amounts are preferred over current pricing.
    if (linked?.length === 1) {
      const invoice = linked[0];
      if (!validPrice(invoice.amountCharged) ||
          !validCost(invoice.helperPayout) ||
          invoice.helperPayout > invoice.amountCharged) {
        unavailable("Invalid amount or helper cost in the invoice.");
        continue;
      }
      chargedCents = cents(invoice.amountCharged);
      payoutCents = cents(invoice.helperPayout);
      source = "invoice";
    } else {
      if (cleaning.assignedHelpers.length === 0) {
        if (client.helperNeeded) {
          unavailable("Helper required but none assigned.");
          continue;
        }
        payoutCents = 0;
      } else {
        if (!validPrice(client.pricePerCleaning)) {
          unavailable("Helper reference price is missing.");
          continue;
        }

        try {
          const cost = calculateCleaningHelperPayout(
            client.pricePerCleaning,
            cleaning.assignedHelpers,
            helpers,
          );
          if (!validCost(cost)) throw new RangeError("Invalid helper cost.");
          payoutCents = cents(cost);
        } catch {
          unavailable("Helper rate is missing or invalid.");
          continue;
        }
      }
    }

    const netCents = chargedCents - payoutCents;
    grossCents += chargedCents;
    helperCents += payoutCents;
    if (source !== "invoice") estimatedCount++;

    entries.push({
      id,
      date: cleaning.date,
      clientName,
      gross: asMoney(chargedCents),
      helperCost: asMoney(payoutCents),
      net: asMoney(netCents),
      source,
    });
  }

  return {
    entries,
    completedCount: entries.length,
    totalGross: asMoney(grossCents),
    totalHelperCost: asMoney(helperCents),
    totalNet: asMoney(grossCents - helperCents),
    incompleteCount,
    estimatedCount,
    unconfirmedCount,
  };
}
