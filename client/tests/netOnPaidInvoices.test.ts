import { describe, expect, it } from "vitest";
import { calculateNetOnPaidInvoices } from "../src/utils/paymentCalculations";

describe("net on paid invoices", () => {
  it("excludes unpaid invoices and includes recorded helper costs", () => {
    const payments = [
      { paid: true, amountCharged: 1000, helperPayout: 200 },
      { paid: true, amountCharged: 1450, helperPayout: 75 },
      { paid: false, amountCharged: 310, helperPayout: 0 },
      { paid: false, amountCharged: 140, helperPayout: 0 },
    ];

    expect(calculateNetOnPaidInvoices(payments)).toBe(2175);
    expect(payments[2].paid).toBe(false);
    expect(payments[3].paid).toBe(false);
  });

  it("excludes helper costs on unpaid invoices until their invoices are paid", () => {
    expect(calculateNetOnPaidInvoices([
      { paid: false, amountCharged: 200, helperPayout: 70 },
      { paid: true, amountCharged: 100, helperPayout: 35 },
    ])).toBe(65);
  });

  it("preserves cents without floating point drift", () => {
    expect(calculateNetOnPaidInvoices([
      { paid: true, amountCharged: 0.3, helperPayout: 0.1 },
      { paid: true, amountCharged: 0.2, helperPayout: 0.1 },
    ])).toBe(0.3);
  });

  it("handles no invoices", () => {
    expect(calculateNetOnPaidInvoices([])).toBe(0);
  });
});
