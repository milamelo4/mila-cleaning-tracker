import { describe, expect, it } from "vitest";
import type { Cleaning } from "../src/types/cleaning";
import type { Payment } from "../src/types/payment";
import type { WorkedEarning } from "../src/utils/workedEarnings";
import {
  getReportBounds,
  reconcilePaidWork,
} from "../src/utils/paidWorkReconciliation";

const date = (day: number) => "2026-11-" + String(day).padStart(2, "0");
const cleaning = (id: string, clientId: string, workDate: string): Cleaning => ({
  firestoreId: id,
  clientId,
  clientName: clientId,
  date: workDate,
  startTime: "09:00",
  estimatedHours: 2,
  status: "Completed",
  assignedHelpers: [],
  clientPhone: "",
  clientAddress: "",
  clientGateCode: "",
  clientNotes: "",
  notes: "",
});

const invoice = (
  clientId: string,
  amount: number,
  net: number,
  ids: string[],
  paidDate: string,
  paid = true,
): Payment => ({
  clientId,
  clientName: clientId,
  cleaningId: "",
  cleaningDate: "",
  includedCleaningIds: ids,
  billingType: "Biweekly",
  amountCharged: amount,
  helperPayout: amount - net,
  actualHours: 4,
  paid,
  paidDate: paid ? paidDate : "",
  notes: "",
});

const args = (
  payments: Payment[],
  cleanings: Cleaning[],
  workedEntries: WorkedEarning[],
) => ({
  payments,
  cleanings,
  workedEntries,
  today: new Date(2026, 11, 1),
  period: "last-month" as const,
  selectedMonth: 12,
  selectedYear: 2026,
  matchesClient: () => true,
});

describe("finance paid versus worked reconciliation", () => {
  it("explains a $450 difference as $950 from earlier work less $500 not yet paid", () => {
    // Illustrative fixture: dates below are not assumed to be the user's
    // exact October cleaning dates; they verify how the real links work.
    const maryOctober = ["mo1", "mo2", "mo3", "mo4"];
    const maryEarly = ["me1", "me2", "me3", "me4"];
    const maryLate = ["ml1", "ml2", "ml3", "ml4"];
    const hOctober = ["ho1", "ho2"];
    const hEarly = ["he1", "he2"];
    const hLate = ["hl1", "hl2"];
    const zOctober = ["zo1"];
    const zEarly = ["ze1"];
    const zLate = ["zl1"];

    const cleanings = [
      ...maryOctober.map((id, i) => cleaning(id, "mary", "2026-10-" + (20 + i))),
      ...maryEarly.map((id, i) => cleaning(id, "mary", date(3 + i * 3))),
      ...maryLate.map((id, i) => cleaning(id, "mary", date(17 + i * 3))),
      ...hOctober.map((id, i) => cleaning(id, "h", "2026-10-" + (22 + i * 7))),
      ...hEarly.map((id, i) => cleaning(id, "h", date(6 + i * 7))),
      ...hLate.map((id, i) => cleaning(id, "h", date(20 + i * 7))),
      cleaning("zo1", "z", "2026-10-24"),
      cleaning("ze1", "z", date(14)),
      cleaning("zl1", "z", date(28)),
      cleaning("a1", "a", date(4)),
      cleaning("a2", "a", date(18)),
      cleaning("m1", "m", date(11)),
    ];

    const payments = [
      invoice("mary", 500, 500, maryOctober, date(9)),
      invoice("mary", 500, 500, maryEarly, date(23)),
      invoice("mary", 500, 500, maryLate, "", false),
      invoice("h", 310, 310, hOctober, date(1)),
      invoice("h", 310, 310, hEarly, date(15)),
      invoice("h", 310, 310, hLate, date(29)),
      invoice("z", 140, 140, zOctober, date(1)),
      invoice("z", 140, 140, zEarly, date(15)),
      invoice("z", 140, 140, zLate, date(29)),
      invoice("a", 200, 100, ["a1"], date(4)),
      invoice("a", 200, 100, ["a2"], date(18)),
      invoice("m", 150, 75, ["m1"], date(11)),
    ];

    const referenceNet: Record<string, number> = {
      mary: 125, h: 155, z: 140, a: 100, m: 75,
    };
    const workedEntries: WorkedEarning[] = cleanings
      .filter((cleaning) => cleaning.date.startsWith("2026-11-"))
      .map((cleaning) => ({
        id: cleaning.firestoreId!,
        date: cleaning.date,
        clientName: cleaning.clientId,
        gross: referenceNet[cleaning.clientId],
        helperCost: 0,
        net: referenceNet[cleaning.clientId],
        source: "configured",
      }));

    const report = reconcilePaidWork(args(payments, cleanings, workedEntries));
    expect(report.paidIncome).toBe(2625);
    expect(report.workEarnings).toBe(2175);
    expect(report.difference).toBe(450);
    expect(report.earlierPaid).toBe(950);
    expect(report.notPaidWork).toBe(500);
    expect(report.earlierPaidByClient).toEqual([
      { clientId: "mary", clientName: "mary", amount: 500 },
      { clientId: "h", clientName: "h", amount: 310 },
      { clientId: "z", clientName: "z", amount: 140 },
    ]);
    expect(report.notPaidWorkByClient).toEqual([
      { clientId: "mary", clientName: "mary", amount: 500 },
    ]);
    expect(report.earlierPaidByClient.reduce(
      (sum, client) => sum + client.amount, 0,
    )).toBe(report.earlierPaid);
    expect(report.notPaidWorkByClient.reduce(
      (sum, client) => sum + client.amount, 0,
    )).toBe(report.notPaidWork);
    expect(report.remaining).toBe(0);
    expect(report.unknownPaid).toBe(0);
    expect(report.rows.find((row) => row.clientName === "mary" &&
      row.timing === "earlier")?.source).toBe("linked-cleanings");
  });

  it("groups multiple earlier-work invoices from the same client into one amount", () => {
    const work = [cleaning("oct1", "mary", "2026-10-06"),
      cleaning("oct2", "mary", "2026-10-20")];
    const report = reconcilePaidWork(args([
      invoice("mary", 500, 500, ["oct1"], date(3)),
      invoice("mary", 500, 500, ["oct2"], date(17)),
    ], work, []));
    expect(report.earlierPaid).toBe(1000);
    expect(report.earlierPaidByClient).toEqual([
      { clientId: "mary", clientName: "mary", amount: 1000 },
    ]);
    expect(report.notPaidWorkByClient).toEqual([]);
  });

  it("fully reconciles October mixed invoices without inventing extra income", () => {
    const oct = (day: number) =>
      "2026-10-" + String(day).padStart(2, "0");
    const clients = [
      { firestoreId: "mary", pricePerCleaning: 125 },
      { firestoreId: "h", pricePerCleaning: 155 },
    ];
    const octoberCleanings = [
      ...[1, 6, 8, 13, 15, 20, 22, 27, 29].map(
        (day) => cleaning("m" + day, "mary", oct(day)),
      ),
      ...[2, 9, 16, 23, 30].map(
        (day) => cleaning("h" + day, "h", oct(day)),
      ),
      ...[3, 17, 31].map(
        (day) => cleaning("z" + day, "z", oct(day)),
      ),
      cleaning("a21", "a", oct(21)),
      cleaning("y7", "y", oct(7)),
    ];
    const sepCleanings = [
      ...[8, 10, 15, 17, 22, 24, 29].map(
        (day) => cleaning("sep-m" + day, "mary", "2026-09-" + String(day).padStart(2, "0")),
      ),
      cleaning("sep-h25", "h", "2026-09-25"),
    ];
    const payments = [
      invoice("mary", 500, 500, ["sep-m8", "sep-m10", "sep-m15", "sep-m17"], oct(2)),
      invoice("mary", 500, 500, ["sep-m22", "sep-m24", "sep-m29", "m1"], oct(14)),
      invoice("mary", 500, 500, ["m6", "m8", "m13", "m15"], oct(26)),
      invoice("mary", 500, 500, ["m20", "m22", "m27", "m29"], "", false),
      invoice("h", 310, 310, ["sep-h25", "h2"], oct(4)),
      invoice("h", 310, 310, ["h9", "h16"], oct(20)),
      invoice("h", 310, 310, ["h23", "h30"], "", false),
      invoice("z", 140, 140, ["z3"], oct(20)),
      invoice("z", 140, 140, ["z17"], oct(20)),
      invoice("z", 140, 140, ["z31"], "", false),
      invoice("a", 200, 100, ["a21"], oct(21)),
      invoice("y", 150, 75, ["y7"], oct(7)),
    ];
    const rates: Record<string, number> = {
      mary: 125, h: 155, z: 140, a: 100, y: 75,
    };
    const workedEntries: WorkedEarning[] = octoberCleanings.map(
      (work) => ({
        id: work.firestoreId!,
        date: work.date,
        clientName: work.clientId,
        gross: rates[work.clientId],
        helperCost: 0,
        net: rates[work.clientId],
        source: "configured",
      }),
    );

    const report = reconcilePaidWork({
      ...args(payments, [...sepCleanings, ...octoberCleanings], workedEntries),
      today: new Date(2026, 10, 1),
      clients,
    });

    expect(report.workEarnings).toBe(2495);
    expect(report.paidIncome).toBe(2575);
    expect(report.difference).toBe(80);
    expect(report.earlierPaid).toBe(1030);
    expect(report.notPaidWork).toBe(950);
    expect(report.remaining).toBe(0);
    expect(report.mixedPaid).toBe(0);
    expect(report.earlierPaidByClient).toEqual([
      { clientId: "mary", clientName: "mary", amount: 875 },
      { clientId: "h", clientName: "h", amount: 155 },
    ]);
    expect(report.rows.find((row) => row.clientName === "mary" &&
      row.paidDate === oct(14))?.mixedAllocation).toEqual({
        earlier: 375, current: 125, later: 0,
      });
    expect(report.rows.find((row) => row.clientName === "h" &&
      row.paidDate === oct(4))?.mixedAllocation).toEqual({
        earlier: 155, current: 155, later: 0,
      });
  });

  it("does not split mixed-month invoices when reference rates do not match", () => {
    const payment = invoice("mary", 500, 500, ["sep", "oct"], date(9));
    const report = reconcilePaidWork({
      ...args(
        [payment],
        [
          cleaning("sep", "mary", "2026-10-30"),
          cleaning("oct", "mary", date(3)),
        ],
        [],
      ),
      clients: [{ firestoreId: "mary", pricePerCleaning: 125 }],
    });
    expect(report.mixedPaid).toBe(500);
    expect(report.earlierPaid).toBe(0);
    expect(report.rows[0].mixedAllocation).toBeUndefined();
  });

  it("does not claim October when an invoice period crosses months without linked cleanings", () => {
    const payment = invoice("h", 310, 310, [], date(1));
    payment.periodStart = "2026-10-19";
    payment.periodEnd = "2026-11-01";
    const report = reconcilePaidWork(args([payment], [], []));
    expect(report.earlierPaid).toBe(0);
    expect(report.unknownPaid).toBe(310);
    expect(report.rows[0].timing).toBe("unknown");
  });

  it("can identify an older billing period with no links, but labels the evidence", () => {
    const payment = invoice("h", 310, 310, [], date(6));
    payment.periodStart = "2026-10-01";
    payment.periodEnd = "2026-10-14";
    const report = reconcilePaidWork(args([payment], [], []));
    expect(report.earlierPaid).toBe(310);
    expect(report.rows[0].source).toBe("billing-period");
  });

  it("does not assign an entire cross-month invoice to October when cleanings span both months", () => {
    const report = reconcilePaidWork(args(
      [invoice("mary", 500, 500, ["oct", "nov"], date(9))],
      [
        cleaning("oct", "mary", "2026-10-30"),
        cleaning("nov", "mary", "2026-11-03"),
      ],
      [],
    ));
    expect(report.mixedPaid).toBe(500);
    expect(report.earlierPaid).toBe(0);
  });

  it("flags duplicate invoice links for review", () => {
    const c = cleaning("c1", "h", date(6));
    const report = reconcilePaidWork(args(
      [invoice("h", 310, 310, ["c1"], date(10)),
        invoice("h", 310, 310, ["c1"], date(15))],
      [c],
      [{
        id: "c1", date: date(6), clientName: "h", gross: 155,
        helperCost: 0, net: 155, source: "configured",
      }],
    ));
    expect(report.unknownPaid).toBe(620);
    expect(report.ambiguousWorkCount).toBe(1);
  });

  it("does not treat one legacy cleaningId as full biweekly work coverage", () => {
    const payment = invoice("mary", 500, 500, [], date(9));
    payment.cleaningId = "oct";
    payment.periodStart = "2026-10-20";
    payment.periodEnd = "2026-11-02";
    const report = reconcilePaidWork(args(
      [payment],
      [cleaning("oct", "mary", "2026-10-29")],
      [],
    ));
    expect(report.earlierPaid).toBe(0);
    expect(report.unknownPaid).toBe(500);
    expect(report.rows[0].source).toBe("unknown");
  });

  it("handles previous December when viewing last month in January", () => {
    expect(getReportBounds("last-month", new Date(2027, 0, 5), 2027, 1))
      .toEqual({ start: "2026-12-01", endExclusive: "2027-01-01" });
    expect(getReportBounds("custom-month", new Date(2026, 11, 1), 2026, 7))
      .toEqual({ start: "2026-07-01", endExclusive: "2026-08-01" });
  });
});
