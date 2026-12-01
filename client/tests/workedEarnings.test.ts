import { describe, expect, it } from "vitest";
import type { Client } from "../src/types/client";
import type { Cleaning } from "../src/types/cleaning";
import type { Payment } from "../src/types/payment";
import type { Member } from "../src/context/MemberContext";
import { calculateWorkedEarnings } from "../src/utils/workedEarnings";

const makeClient = (
  id: string,
  name: string,
  billingType: Client["billingType"],
  pricePerCleaning: number,
  biweeklyRate = 0,
  monthlyRate = 0,
): Client => ({
  id: Number(id.replace(/\D/g, "")) || 1,
  firestoreId: id,
  name,
  phone: "",
  address: "",
  gateCode: "",
  billingType,
  pricePerCleaning,
  biweeklyRate,
  monthlyRate,
  biweeklyAnchorDate: billingType === "Biweekly" ? "2026-11-02" : "",
  startDate: "2026-01-01",
  estimatedHours: 2,
  frequency: "Weekly",
  helperNeeded: false,
  assignedHelpers: [],
  notes: "",
  pricingNotes: "",
  cleaningInstructions: "",
  active: true,
});

const makeCleaning = (
  id: string,
  clientId: string,
  date: string,
  assignedHelpers: string[] = [],
  status: Cleaning["status"] = "Completed",
): Cleaning => ({
  firestoreId: id,
  clientId,
  clientName: clientId,
  clientPhone: "",
  clientAddress: "",
  clientGateCode: "",
  clientNotes: "",
  date,
  startTime: "09:00",
  estimatedHours: 2,
  assignedHelpers,
  status,
  notes: "",
});

const helpers: Member[] = [
  {
    uid: "helper1",
    email: "helper@example.com",
    role: "helper",
    payoutPercentage: 50,
  },
];

describe("work-date earnings", () => {
  it("matches November's 17 completed cleanings: $2,175, not $3,125 billed", () => {
    const clients = [
      makeClient("mary", "Made by Mary", "Biweekly", 125, 500),
      makeClient("holladay", "Holladay", "Biweekly", 155, 310),
      makeClient("zineide", "Zineide", "Biweekly", 140, 140),
      makeClient("alexa", "Alexa", "Per Cleaning", 200),
      makeClient("myrna", "Myrna", "Per Cleaning", 150),
    ];
    const cleanings = [
      ...["03", "05", "10", "12", "17", "19", "24", "26"].map((day) =>
        makeCleaning(`mary-${day}`, "mary", `2026-11-${day}`)),
      ...["06", "13", "20", "27"].map((day) =>
        makeCleaning(`h-${day}`, "holladay", `2026-11-${day}`)),
      ...["14", "28"].map((day) =>
        makeCleaning(`z-${day}`, "zineide", `2026-11-${day}`)),
      makeCleaning("a-04", "alexa", "2026-11-04", ["helper1"]),
      makeCleaning("a-18", "alexa", "2026-11-18", ["helper1"]),
      makeCleaning("m-11", "myrna", "2026-11-11", ["helper1"]),
    ];

    const report = calculateWorkedEarnings({
      clients,
      cleanings,
      payments: [],
      helpers,
      matchesPeriod: (date) => date.startsWith("2026-11-"),
      matchesClient: () => true,
    });

    expect(report.completedCount).toBe(17);
    expect(report.totalGross).toBe(2450);
    expect(report.totalHelperCost).toBe(275);
    expect(report.totalNet).toBe(2175);
    expect(report.incompleteCount).toBe(0);
    expect(report.estimatedCount).toBe(17);
    expect(report.entries[0].date).toBe("2026-11-03");
  });

  it("ignores bills dated November for work completed in October", () => {
    const mary = makeClient("mary", "Mary", "Biweekly", 125, 500);
    const result = calculateWorkedEarnings({
      clients: [mary],
      cleanings: [
        makeCleaning("oct", "mary", "2026-10-29"),
        makeCleaning("nov", "mary", "2026-11-03"),
        makeCleaning("not-done", "mary", "2026-11-05", [], "Scheduled"),
        makeCleaning("cancelled", "mary", "2026-11-10", [], "Cancelled"),
      ],
      payments: [{
        clientId: "mary",
        clientName: "Mary",
        cleaningId: "",
        cleaningDate: "",
        billingType: "Biweekly",
        periodStart: "2026-10-20",
        periodEnd: "2026-11-02",
        amountCharged: 500,
        actualHours: 8,
        helperPayout: 0,
        paid: true,
        paidDate: "2026-11-02",
        notes: "",
      }],
      helpers: [],
      matchesPeriod: (date) => date.startsWith("2026-11-"),
      matchesClient: () => true,
      today: "2026-12-01",
    });
    expect(result.entries.map((row) => row.id)).toEqual(["nov"]);
    expect(result.totalNet).toBe(125);
    expect(result.unconfirmedCount).toBe(1);
  });

  it("uses an individual cleaning's recorded invoice values when present", () => {
    const client = makeClient("alexa", "Alexa", "Per Cleaning", 200);
    const payment: Payment = {
      clientId: "alexa",
      clientName: "Alexa",
      cleaningId: "a1",
      cleaningDate: "2026-11-05",
      amountCharged: 240,
      actualHours: 2,
      helperPayout: 84,
      paid: false,
      paidDate: "",
      notes: "",
    };
    const report = calculateWorkedEarnings({
      clients: [client],
      cleanings: [makeCleaning("a1", "alexa", "2026-11-05", ["helper1"])],
      payments: [payment],
      helpers,
      matchesPeriod: () => true,
      matchesClient: () => true,
    });
    expect(report.totalGross).toBe(240);
    expect(report.totalHelperCost).toBe(84);
    expect(report.totalNet).toBe(156);
    expect(report.estimatedCount).toBe(0);
    expect(report.entries[0].source).toBe("invoice");
  });

  it("distributes fixed monthly amounts without losing a cent", () => {
    const report = calculateWorkedEarnings({
      clients: [makeClient("fixed", "Fixed", "Fixed Monthly", 0, 0, 100)],
      cleanings: [
        makeCleaning("one", "fixed", "2026-11-03"),
        makeCleaning("two", "fixed", "2026-11-12"),
        makeCleaning("three", "fixed", "2026-11-22"),
      ],
      payments: [],
      helpers: [],
      matchesPeriod: () => true,
      matchesClient: () => true,
    });
    expect(report.entries.map((row) => row.net))
      .toEqual([33.34, 33.33, 33.33]);
    expect(report.totalNet).toBe(100);
  });

  it("flags unknown helper costs instead of showing inflated income", () => {
    const report = calculateWorkedEarnings({
      clients: [makeClient("alexa", "Alexa", "Per Cleaning", 200)],
      cleanings: [makeCleaning("a1", "alexa", "2026-11-10", ["missing"])],
      payments: [],
      helpers: [],
      matchesPeriod: () => true,
      matchesClient: () => true,
    });
    expect(report.incompleteCount).toBe(1);
    expect(report.totalNet).toBe(0);
    expect(report.entries[0].net).toBeNull();
  });

  it("excludes prices for a different selected client or month", () => {
    const report = calculateWorkedEarnings({
      clients: [
        makeClient("mary", "Mary", "Biweekly", 125, 500),
        makeClient("alexa", "Alexa", "Per Cleaning", 200),
      ],
      cleanings: [
        makeCleaning("mary-nov", "mary", "2026-11-03"),
        makeCleaning("alexa-nov", "alexa", "2026-11-04"),
        makeCleaning("mary-jul", "mary", "2026-07-03"),
      ],
      payments: [],
      helpers: [],
      matchesPeriod: (date) => date.startsWith("2026-07-"),
      matchesClient: (id) => id === "mary",
    });
    expect(report.totalNet).toBe(125);
    expect(report.completedCount).toBe(1);
  });
});
