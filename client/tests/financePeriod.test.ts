import { describe, expect, it } from "vitest";
import { matchesFinancePeriod } from "../src/utils/financePeriod";

const today = new Date(2026, 11, 1); // December 1, 2026, in local time

describe("Finance reporting month selector", () => {
  it("can show July 2026 without changing payment dates", () => {
    expect(matchesFinancePeriod("2026-07-14", "custom-month", today, 2026, 7))
      .toBe(true);
    expect(matchesFinancePeriod("2026-06-30", "custom-month", today, 2026, 7))
      .toBe(false);
    expect(matchesFinancePeriod("2026-08-01", "custom-month", today, 2026, 7))
      .toBe(false);
    expect(matchesFinancePeriod("2025-07-14", "custom-month", today, 2026, 7))
      .toBe(false);
  });

  it("allows an older July and rejects invalid months", () => {
    expect(matchesFinancePeriod("2025-07-03", "custom-month", today, 2025, 7))
      .toBe(true);
    expect(matchesFinancePeriod("2026-07-03", "custom-month", today, 2026, 13))
      .toBe(false);
  });

  it("preserves the existing current/previous year filters", () => {
    expect(matchesFinancePeriod("2026-07-03", "this-year", today, 2020, 1))
      .toBe(true);
    expect(matchesFinancePeriod("2025-07-03", "last-year", today, 2020, 1))
      .toBe(true);
    expect(matchesFinancePeriod("2025-07-03", "this-year", today, 2020, 1))
      .toBe(false);
  });

  it("preserves current month and last month including year boundaries", () => {
    expect(matchesFinancePeriod("2026-12-01", "this-month", today, 2025, 7))
      .toBe(true);
    expect(matchesFinancePeriod("2026-11-30", "last-month", today, 2025, 7))
      .toBe(true);
    const january = new Date(2027, 0, 1);
    expect(matchesFinancePeriod("2026-12-30", "last-month", january, 2025, 7))
      .toBe(true);
  });

  it("does not include empty-date records", () => {
    expect(matchesFinancePeriod("", "custom-month", today, 2026, 7))
      .toBe(false);
  });
});
