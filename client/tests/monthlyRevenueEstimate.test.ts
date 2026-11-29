import { expect, test } from "vitest";
import { getAverageMonthlyGross } from "../src/utils/monthlyRevenueEstimate";

const base = {
  billingType: "Per Cleaning" as const,
  frequency: "Weekly" as const,
  pricePerCleaning: 200,
  monthlyRate: 0,
  biweeklyRate: 0,
};

test("weekly cleaning uses 52 weeks per year", () => {
  expect(getAverageMonthlyGross(base)).toBeCloseTo(866.67, 2);
});

test("twice weekly cleaning uses 104 visits per year", () => {
  expect(getAverageMonthlyGross({
    ...base,
    frequency: "Twice Weekly",
  })).toBeCloseTo(1733.33, 2);
});

test("twice monthly cleaning uses 24 visits per year", () => {
  expect(getAverageMonthlyGross({
    ...base,
    frequency: "Twice Monthly",
  })).toBe(400);
});

test("fixed monthly uses the actual monthly rate", () => {
  expect(getAverageMonthlyGross({
    ...base,
    billingType: "Fixed Monthly",
    monthlyRate: 800,
  })).toBe(800);
});

test("biweekly uses 26 billing periods per year", () => {
  expect(getAverageMonthlyGross({
    ...base,
    billingType: "Biweekly",
    biweeklyRate: 310,
  })).toBeCloseTo(671.67, 2);
});

test("as-needed cleaning has no predictable monthly amount", () => {
  expect(getAverageMonthlyGross({
    ...base,
    frequency: "As Needed",
  })).toBe(0);
});

test("invalid prices do not produce revenue", () => {
  expect(getAverageMonthlyGross({
    ...base,
    pricePerCleaning: Number.NaN,
  })).toBe(0);
});
