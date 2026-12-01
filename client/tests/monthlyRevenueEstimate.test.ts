import { expect, test } from "vitest";
import {
  getAnnualGrossEstimate,
  getAverageMonthlyGross,
} from "../src/utils/monthlyRevenueEstimate";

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

test("annual forecast counts 26 biweekly payments, not 24", () => {
  const mary = getAnnualGrossEstimate({
    ...base,
    billingType: "Biweekly",
    biweeklyRate: 500,
  });
  const holladay = getAnnualGrossEstimate({
    ...base,
    billingType: "Biweekly",
    biweeklyRate: 310,
  });
  const zineide = getAnnualGrossEstimate({
    ...base,
    billingType: "Biweekly",
    biweeklyRate: 140,
  });

  expect(mary).toBe(13000);
  expect(holladay).toBe(8060);
  expect(zineide).toBe(3640);
  expect(mary + holladay + zineide).toBe(24700);
  expect(mary + holladay + zineide - (500 + 310 + 140) * 24)
    .toBe(1900);
});

test("monthly and annual recurring forecast use the same assumptions", () => {
  const cases = [
    base,
    { ...base, frequency: "Twice Weekly" as const },
    { ...base, frequency: "Twice Monthly" as const },
    { ...base, frequency: "Monthly" as const },
    { ...base, billingType: "Fixed Monthly" as const, monthlyRate: 800 },
    { ...base, billingType: "Biweekly" as const, biweeklyRate: 310 },
    { ...base, frequency: "As Needed" as const },
  ];

  for (const client of cases) {
    expect(getAnnualGrossEstimate(client)).toBeCloseTo(
      getAverageMonthlyGross(client) * 12, 2,
    );
  }

  expect(getAnnualGrossEstimate({
    ...base,
    billingType: "Fixed Monthly",
    monthlyRate: 800,
  })).toBe(9600);
  expect(getAnnualGrossEstimate({
    ...base,
    frequency: "As Needed",
  })).toBe(0);
});

test("invalid recurring rate produces no annual forecast", () => {
  expect(getAnnualGrossEstimate({
    ...base,
    billingType: "Biweekly",
    biweeklyRate: Number.NaN,
  })).toBe(0);
});
