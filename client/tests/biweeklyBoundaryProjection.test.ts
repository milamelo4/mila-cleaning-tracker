import { expect, test } from "vitest";
import { calculateFinanceProjection } from "../src/utils/financeProjections";
import { calculateRevenueProjectionMetrics } from "../../functions/src/metrics/revenueProjectionMetrics";

import type { Client } from "../src/types/client";
import type { Cleaning } from "../src/types/cleaning";
import type { Member } from "../src/context/MemberContext";

const client: Client = {
  id: 1,
  firestoreId: "client-1",
  name: "Boundary Test",
  phone: "",
  address: "",
  gateCode: "",
  billingType: "Biweekly",
  pricePerCleaning: 200,
  biweeklyRate: 310,
  biweeklyAnchorDate: "2026-12-01",
  monthlyRate: 0,
  startDate: "2026-11-01",
  estimatedHours: 3,
  frequency: "Weekly",
  helperNeeded: true,
  assignedHelpers: ["helper-1"],
  notes: "",
  pricingNotes: "",
  cleaningInstructions: "",
  active: true,
};

const cleaning: Cleaning = {
  firestoreId: "visit-1",
  clientId: "client-1",
  clientName: "Boundary Test",
  clientPhone: "",
  clientAddress: "",
  clientGateCode: "",
  clientNotes: "",
  date: "2026-11-30",
  startTime: "09:00",
  estimatedHours: 3,
  assignedHelpers: ["helper-1"],
  status: "Scheduled",
  notes: "",
};

const helpers: Member[] = [{
  uid: "helper-1",
  email: "helper@example.com",
  role: "helper",
  payoutPercentage: 35,
}];

const backend = calculateRevenueProjectionMetrics(
  [{
    id: "client-1",
    name: client.name,
    billingType: "Biweekly",
    pricePerCleaning: 200,
    monthlyRate: 0,
    biweeklyRate: 310,
    biweeklyAnchorDate: "2026-12-01",
    frequency: "Weekly",
    helperNeeded: true,
    active: true,
  }],
  [{
    id: "visit-1",
    clientId: cleaning.clientId,
    clientName: cleaning.clientName,
    date: cleaning.date,
    startTime: cleaning.startTime,
    estimatedHours: cleaning.estimatedHours,
    assignedHelpers: cleaning.assignedHelpers,
    status: cleaning.status,
  }],
  [],
  "2026-11-01",
  [{ uid: "helper-1", payoutPercentage: 35 }],
);

test.each([
  ["2026-11", 0, 0, 0],
  ["2026-12", 310, 70, 240],
] as const)(
  "%s biweekly revenue and helper costs stay together",
  (month, expectedGross, expectedHelper, expectedNet) => {
    const frontend = calculateFinanceProjection({
      clients: [client],
      cleanings: [cleaning],
      payments: [],
      helpers,
      today: "2026-11-01",
      matchesPeriod: (date) => date.startsWith(month),
      matchesClient: () => true,
    });

    const gross =
      backend.remainingScheduledRevenueByMonth[month] ?? 0;

    const helper =
      backend.remainingScheduledHelperPayoutsByMonth[month] ?? 0;

    expect(gross).toBe(expectedGross);
    expect(helper).toBe(expectedHelper);
    expect(gross - helper).toBe(expectedNet);
    expect(frontend.remainingScheduledNet).toBe(expectedNet);
  },
);