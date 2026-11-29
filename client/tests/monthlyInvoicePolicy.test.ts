import { expect, test } from "vitest";
import {
  assertNoPaidLegacyPayments,
  getMonthlyInvoiceUpdate,
} from "../src/utils/monthlyInvoicePolicy";

test("paid monthly invoice keeps its recorded amount", () => {
  const update = getMonthlyInvoiceUpdate(
    { paid: true }, 800, 9, 140,
  );

  expect(update).toEqual({
    actualHours: 9,
    helperPayout: 140,
  });
});

test("unpaid monthly invoice can use the current monthly rate", () => {
  const update = getMonthlyInvoiceUpdate(
    { paid: false }, 800, 9, 140,
  );

  expect(update).toEqual({
    amountCharged: 800,
    actualHours: 9,
    helperPayout: 140,
  });
});

test("paid legacy payments cannot be deleted by consolidation", () => {
  expect(() =>
    assertNoPaidLegacyPayments([
      { paid: false },
      { paid: true },
    ]),
  ).toThrow(/Paid older payments/);
});

test("unpaid legacy payments can be consolidated", () => {
  expect(() =>
    assertNoPaidLegacyPayments([{ paid: false }]),
  ).not.toThrow();
});
