import { expect, test } from "vitest";
import { calculateFinanceProjection } from "../src/utils/financeProjections";
import { calculateRevenueProjectionMetrics } from "../../functions/src/metrics/revenueProjectionMetrics";

import type { Client, BillingType } from "../src/types/client";
import type { Cleaning } from "../src/types/cleaning";
import type { Payment } from "../src/types/payment";
import type { Member } from "../src/context/MemberContext";

type ExistingInvoice =
  | "none"
  | "monthly"
  | "legacy-monthly"
  | "legacy-biweekly";

function compareProjections(
  billingType: BillingType,
  existing: ExistingInvoice,
) {
  const client: Client = {
    id: 1,
    firestoreId: "client-1",
    name: "Test Client",
    phone: "",
    address: "",
    gateCode: "",
    billingType,
    pricePerCleaning: 200,
    monthlyRate: 800,
    biweeklyRate: 400,
    biweeklyAnchorDate: "2026-11-16",
    startDate: "2026-11-01",
    estimatedHours: 3,
    frequency: "Monthly",
    helperNeeded: true,
    assignedHelpers: ["helper-a"],
    notes: "",
    pricingNotes: "",
    cleaningInstructions: "",
    active: true,
  };

  const cleaning: Cleaning = {
    firestoreId: "cleaning-upcoming",
    clientId: "client-1",
    clientName: "Test Client",
    clientPhone: "",
    clientAddress: "",
    clientGateCode: "",
    clientNotes: "",
    date: "2026-11-25",
    startTime: "09:00",
    estimatedHours: 3,
    assignedHelpers: ["helper-a"],
    status: "Scheduled",
    notes: "",
  };

  const helpers: Member[] = [{
    uid: "helper-a",
    email: "helper@example.com",
    role: "helper",
    payoutPercentage: 35,
  }];

  const payments: Payment[] = existing === "none"
    ? []
    : [{
        firestoreId:
          existing === "legacy-biweekly"
            ? "biweekly_client-1_2026-11-30"
            : "monthly_client-1_2026-11",
        clientId: "client-1",
        clientName: "Test Client",
        billingType:
          existing === "monthly" ? "Fixed Monthly" : undefined,
        cleaningId: "",
        cleaningDate:
          existing === "legacy-biweekly" ? "" : "2026-11-10",
        periodStart:
          existing === "legacy-biweekly"
            ? "2026-11-17" : undefined,
        periodEnd:
          existing === "legacy-biweekly"
            ? "2026-11-30" : undefined,
        amountCharged:
          existing === "legacy-biweekly" ? 400 : 800,
        actualHours: 3,
        helperPayout: 0,
        paid: true,
        paidDate: "2026-11-20",
        notes: "",
      }];

  const frontend = calculateFinanceProjection({
    clients: [client],
    cleanings: [cleaning],
    payments,
    helpers,
    today: "2026-11-01",
    matchesPeriod: (date) => date.startsWith("2026-11"),
    matchesClient: () => true,
  });

  const backend = calculateRevenueProjectionMetrics(
    [{
      id: "client-1",
      name: client.name,
      billingType,
      pricePerCleaning: client.pricePerCleaning,
      monthlyRate: client.monthlyRate,
      biweeklyRate: client.biweeklyRate,
      biweeklyAnchorDate: client.biweeklyAnchorDate,
      frequency: client.frequency,
      helperNeeded: true,
      active: true,
    }],
    [{
      id: cleaning.firestoreId!,
      clientId: cleaning.clientId,
      clientName: cleaning.clientName,
      date: cleaning.date,
      startTime: cleaning.startTime,
      estimatedHours: cleaning.estimatedHours,
      assignedHelpers: cleaning.assignedHelpers,
      status: cleaning.status,
    }],
    payments.map((payment) => ({
      ...payment,
      id: payment.firestoreId!,
    })),
    "2026-11-01",
    [{ uid: "helper-a", payoutPercentage: 35 }],
  );

  const backendNet =
    (backend.remainingScheduledRevenueByMonth["2026-11"] ?? 0) -
    (backend.remainingScheduledHelperPayoutsByMonth["2026-11"] ?? 0);

  return {
    frontendNet: frontend.remainingScheduledNet,
    backendNet,
  };
}

test.each([
  ["Per Cleaning", "none", 130],
  ["Fixed Monthly", "none", 730],
  ["Biweekly", "none", 330],
  ["Fixed Monthly", "monthly", -70],
  ["Fixed Monthly", "legacy-monthly", -70],
  ["Biweekly", "legacy-biweekly", -70],
] as const)(
  "%s with %s invoice matches expected net",
  (billingType, existing, expectedNet) => {
    const result = compareProjections(billingType, existing);

    expect(result.frontendNet).toBe(expectedNet);
    expect(result.backendNet).toBe(expectedNet);
  },
);
