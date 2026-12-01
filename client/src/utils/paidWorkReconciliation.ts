import type { Cleaning } from "../types/cleaning";
import type { Client } from "../types/client";
import type { Payment } from "../types/payment";
import type { WorkedEarning } from "./workedEarnings";
import type { FinancePeriod } from "./financePeriod";
import { calculateNetEarnings } from "./paymentCalculations";

type Source = "linked-cleanings" | "cleaning-date" | "billing-period" | "unknown";
type Timing = "earlier" | "current" | "later" | "mixed" | "unknown";

export type ReconciliationClientAmount = {
  clientId: string;
  clientName: string;
  amount: number;
};

export type PaymentReconciliationRow = {
  id: string;
  clientName: string;
  paidDate: string;
  net: number;
  workDates: string[];
  periodStart?: string;
  periodEnd?: string;
  source: Source;
  timing: Timing;
  mixedAllocation?: {
    earlier: number;
    current: number;
    later: number;
  };
};

type ReconciliationInput = {
  payments: readonly Payment[];
  cleanings: readonly Cleaning[];
  clients?: readonly Pick<Client, "firestoreId" | "pricePerCleaning">[];
  workedEntries: readonly WorkedEarning[];
  period: FinancePeriod;
  today: Date;
  selectedYear: number;
  selectedMonth: number;
  matchesClient: (clientId: string) => boolean;
};

const toCents = (value: number) => Math.round(value * 100);
const toMoney = (value: number) => value / 100;

type ClientCents = { clientName: string; cents: number };

const addClientAmount = (
  totals: Map<string, ClientCents>,
  clientId: string,
  clientName: string,
  amountCents: number,
) => {
  const existing = totals.get(clientId);
  totals.set(clientId, {
    clientName: clientName || existing?.clientName || "Unknown client",
    cents: (existing?.cents ?? 0) + amountCents,
  });
};

const sortedClientAmounts = (
  totals: ReadonlyMap<string, ClientCents>,
): ReconciliationClientAmount[] =>
  [...totals.entries()]
    .map(([clientId, total]) => ({
      clientId,
      clientName: total.clientName,
      amount: toMoney(total.cents),
    }))
    .sort((first, second) =>
      second.amount - first.amount ||
      first.clientName.localeCompare(second.clientName));
const dateKey = (year: number, month: number) =>
  String(year) + "-" + String(month).padStart(2, "0") + "-01";
const isDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value);

// A grouped invoice can carry one legacy cleaningId without representing
// just that visit. Only an explicit list of all included visits is sufficient
// to match the whole group to work dates.
const getReferencedCleaningIds = (payment: Payment): string[] => {
  if (payment.includedCleaningIds?.length) {
    return payment.includedCleaningIds;
  }
  if (payment.billingType === "Biweekly" ||
      payment.billingType === "Fixed Monthly" ||
      payment.periodStart || payment.periodEnd) {
    return [];
  }
  return payment.cleaningId ? [payment.cleaningId] : [];
};

export function getReportBounds(
  period: FinancePeriod,
  today: Date,
  selectedYear: number,
  selectedMonth: number,
) {
  let year = today.getFullYear();
  let month = today.getMonth() + 1;
  let annual = false;

  switch (period) {
    case "last-month": {
      const previous = new Date(year, month - 2, 1);
      year = previous.getFullYear();
      month = previous.getMonth() + 1;
      break;
    }
    case "this-year":
      annual = true;
      break;
    case "last-year":
      year -= 1;
      annual = true;
      break;
    case "custom-month":
      year = selectedYear;
      month = selectedMonth;
      break;
    case "this-month":
      break;
  }

  if (!Number.isInteger(year) || !Number.isInteger(month) ||
      month < 1 || month > 12) {
    throw new RangeError("Invalid reporting period.");
  }

  const start = dateKey(year, annual ? 1 : month);
  const endExclusive = annual
    ? dateKey(year + 1, 1)
    : (() => {
        const next = new Date(year, month, 1);
        return dateKey(next.getFullYear(), next.getMonth() + 1);
      })();

  return { start, endExclusive };
}

/**
 * Explains timing differences between marked-paid invoices and completed work.
 *
 * Uses cleaning IDs where available. Falls back to a dated single-cleaning
 * invoice, or to a wholly in/out-of-range billing period. Cross-boundary
 * billing periods without linked cleanings stay UNKNOWN (never guessed).
 * Financial records are read only, and no amount is split across work dates.
 */
export function reconcilePaidWork({
  payments,
  cleanings,
  clients = [],
  workedEntries,
  period,
  today,
  selectedYear,
  selectedMonth,
  matchesClient,
}: ReconciliationInput) {
  const { start, endExclusive } = getReportBounds(
    period, today, selectedYear, selectedMonth,
  );

  const inRange = (date: string) =>
    isDate(date) && date >= start && date < endExclusive;

  const ratesByClient = new Map(
    clients
      .filter((client) => client.firestoreId)
      .map((client) => [client.firestoreId as string, client.pricePerCleaning]),
  );

  const cleaningsById = new Map(
    cleanings
      .filter((cleaning): cleaning is Cleaning & { firestoreId: string } =>
        Boolean(cleaning.firestoreId))
      .map((cleaning) => [cleaning.firestoreId, cleaning]),
  );

  const linkedPaymentsByCleaningId = new Map<string, Payment[]>();
  for (const payment of payments) {
    const referencedIds = getReferencedCleaningIds(payment);
    for (const id of new Set(referencedIds)) {
      const key = payment.clientId + ":" + id;
      const matching = linkedPaymentsByCleaningId.get(key) ?? [];
      matching.push(payment);
      linkedPaymentsByCleaningId.set(key, matching);
    }
  }

  let paidCents = 0;
  let earlierPaidCents = 0;
  let unknownPaidCents = 0;
  let mixedPaidCents = 0;
  let laterPaidCents = 0;

  const earlierPaidByClientCents = new Map<string, ClientCents>();
  const notPaidWorkByClientCents = new Map<string, ClientCents>();

  const rows: PaymentReconciliationRow[] = [];
  for (const [index, payment] of payments.entries()) {
    if (!payment.paid || !inRange(payment.paidDate) ||
        !matchesClient(payment.clientId)) continue;

    const net = calculateNetEarnings(payment.amountCharged, payment.helperPayout);
    if (!Number.isFinite(net)) continue;
    const netCents = toCents(net);
    paidCents += netCents;

    let workDates: string[] = [];
    let source: Source = "unknown";
    let linkedCleanings: Cleaning[] = [];

    const referencedIds = getReferencedCleaningIds(payment);

    if (referencedIds.length > 0) {
      const resolved = referencedIds.map((id) => cleaningsById.get(id));
      const hasConflict = referencedIds.some((id) =>
        (linkedPaymentsByCleaningId.get(payment.clientId + ":" + id)?.length ?? 0) !== 1,
      );
      if (!hasConflict &&
          resolved.every((cleaning) =>
            cleaning && cleaning.clientId === payment.clientId &&
            cleaning.status === "Completed" && isDate(cleaning.date) &&
            (!payment.periodStart || cleaning.date >= payment.periodStart) &&
            (!payment.periodEnd || cleaning.date <= payment.periodEnd))) {
        linkedCleanings = resolved as Cleaning[];
        workDates = [...new Set(linkedCleanings.map((cleaning) => cleaning.date))].sort();
        source = "linked-cleanings";
      }
    } else if (payment.billingType !== "Biweekly" &&
               payment.billingType !== "Fixed Monthly" &&
               isDate(payment.cleaningDate)) {
      workDates = [payment.cleaningDate];
      source = "cleaning-date";
    }

    let timing: Timing = "unknown";

    if (source === "linked-cleanings" || source === "cleaning-date") {
      const allEarlier = workDates.every((date) => date < start);
      const allCurrent = workDates.every(inRange);
      const allLater = workDates.every((date) => date >= endExclusive);
      timing = allEarlier ? "earlier"
        : allCurrent ? "current"
        : allLater ? "later" : "mixed";
    } else if (referencedIds.length === 0 &&
               payment.periodStart && payment.periodEnd &&
               isDate(payment.periodStart) && isDate(payment.periodEnd) &&
               payment.periodStart <= payment.periodEnd) {
      // Period windows wholly inside or outside the range are useful
      // secondary evidence. A range crossing the boundary isn't enough.
      if (payment.periodEnd < start) timing = "earlier";
      else if (payment.periodStart >= endExclusive) timing = "later";
      else if (payment.periodStart >= start && payment.periodEnd < endExclusive) {
        timing = "current";
      }
      if (timing !== "unknown") source = "billing-period";
    }

    // A biweekly invoice can cover both the previous month and this one.
    // Split it ONLY when every linked visit is verified, no helper costs
    // need allocation, and the recorded invoice amount agrees exactly with
    // the configured per-cleaning price. Otherwise leave the split unknown.
    let mixedAllocation: PaymentReconciliationRow["mixedAllocation"];
    if (timing === "mixed" &&
        source === "linked-cleanings" &&
        payment.billingType === "Biweekly" &&
        payment.helperPayout === 0 &&
        linkedCleanings.length > 1 &&
        linkedCleanings.every((cleaning) => cleaning.assignedHelpers.length === 0)) {
      const referencePrice = ratesByClient.get(payment.clientId);
      const referenceCents = referencePrice === undefined
        ? 0 : toCents(referencePrice);
      if (referenceCents > 0 &&
          Number.isFinite(referenceCents) &&
          referenceCents * linkedCleanings.length === toCents(payment.amountCharged)) {
        const earlierCents = linkedCleanings.filter(
          (cleaning) => cleaning.date < start,
        ).length * referenceCents;
        const currentCents = linkedCleanings.filter(
          (cleaning) => inRange(cleaning.date),
        ).length * referenceCents;
        const laterCents = linkedCleanings.filter(
          (cleaning) => cleaning.date >= endExclusive,
        ).length * referenceCents;

        if (earlierCents + currentCents + laterCents === netCents) {
          mixedAllocation = {
            earlier: toMoney(earlierCents),
            current: toMoney(currentCents),
            later: toMoney(laterCents),
          };
          earlierPaidCents += earlierCents;
          addClientAmount(
            earlierPaidByClientCents,
            payment.clientId,
            payment.clientName,
            earlierCents,
          );
        }
      }
    }

    if (timing === "earlier") {
      earlierPaidCents += netCents;
      addClientAmount(
        earlierPaidByClientCents,
        payment.clientId,
        payment.clientName,
        netCents,
      );
    }
    if (timing === "unknown") unknownPaidCents += netCents;
    if (timing === "mixed" && !mixedAllocation) mixedPaidCents += netCents;
    if (timing === "later") laterPaidCents += netCents;

    rows.push({
      id: payment.firestoreId ?? payment.clientId + ":" + payment.paidDate + ":" + index,
      clientName: payment.clientName,
      paidDate: payment.paidDate,
      net: toMoney(netCents),
      workDates,
      periodStart: payment.periodStart,
      periodEnd: payment.periodEnd,
      source,
      timing,
      mixedAllocation,
    });
  }

  rows.sort((a, b) =>
    b.paidDate.localeCompare(a.paidDate) || a.clientName.localeCompare(b.clientName));

  let notPaidWorkCents = 0;
  let withoutInvoiceCount = 0;
  let ambiguousWorkCount = 0;
  for (const entry of workedEntries) {
    if (entry.net === null || !inRange(entry.date)) continue;
    const cleaning = cleaningsById.get(entry.id);
    if (!cleaning) {
      withoutInvoiceCount++;
      continue;
    }
    const linked = linkedPaymentsByCleaningId.get(
      cleaning.clientId + ":" + cleaning.firestoreId,
    ) ?? [];
    if (linked.length === 0) {
      withoutInvoiceCount++;
      continue;
    }
    if (linked.length > 1) {
      ambiguousWorkCount++;
      continue;
    }
    if (!linked[0].paid || !inRange(linked[0].paidDate)) {
      // Work-date value, not necessarily the later invoice amount.
      const amountCents = toCents(entry.net);
      notPaidWorkCents += amountCents;
      addClientAmount(
        notPaidWorkByClientCents,
        cleaning.clientId,
        entry.clientName,
        amountCents,
      );
    }
  }

  const workCents = workedEntries.reduce(
    (sum, entry) => sum + (entry.net === null ? 0 : toCents(entry.net)), 0,
  );
  const differenceCents = paidCents - workCents;
  const remainingCents = differenceCents - earlierPaidCents + notPaidWorkCents;

  return {
    rows,
    paidIncome: toMoney(paidCents),
    workEarnings: toMoney(workCents),
    difference: toMoney(differenceCents),
    earlierPaid: toMoney(earlierPaidCents),
    earlierPaidByClient: sortedClientAmounts(earlierPaidByClientCents),
    notPaidWork: toMoney(notPaidWorkCents),
    notPaidWorkByClient: sortedClientAmounts(notPaidWorkByClientCents),
    remaining: toMoney(remainingCents),
    unknownPaid: toMoney(unknownPaidCents),
    mixedPaid: toMoney(mixedPaidCents),
    laterPaid: toMoney(laterPaidCents),
    withoutInvoiceCount,
    ambiguousWorkCount,
  };
}
