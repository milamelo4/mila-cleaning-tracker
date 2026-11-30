/**
 * @vitest-environment jsdom
 */
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import MomTransferCalculator from "../src/components/MomTransferCalculator";
import type { Payment } from "../src/types/payment";

afterEach(cleanup);

function payment(id: string, name: string, amount: number): Payment {
  return {
    firestoreId: id,
    clientId: id,
    clientName: name,
    cleaningId: "",
    cleaningDate: "",
    billingType: "Biweekly",
    periodStart: "2026-11-16",
    periodEnd: "2026-11-29",
    amountCharged: amount,
    actualHours: 4,
    helperPayout: 0,
    paid: false,
    paidDate: "",
    notes: "",
  };
}

test("calculates the expected $350 transfer without changing payments", () => {
  const payments = [
    payment("holladay", "Holladay Dermatology", 310),
    payment("zineide", "Zineide Melo", 140),
  ];

  render(<MomTransferCalculator payments={payments} />);

  fireEvent.click(screen.getByLabelText(/Holladay Dermatology/));
  fireEvent.click(screen.getByLabelText(/Zineide Melo/));

  expect(screen.getByText("$450.00")).toBeTruthy();
  expect(screen.getByText("$100.00")).toBeTruthy();
  expect(screen.getByText("$350.00")).toBeTruthy();

  expect(payments.every((item) => !item.paid)).toBe(true);
});

test("allows selecting paid invoices that Mom collected", () => {
  const paid = { ...payment("paid", "Already paid", 200), paid: true };

  render(<MomTransferCalculator payments={[paid]} />);

  expect(screen.getByLabelText(/Already paid/)).toBeTruthy();
});

test("records a confirmed transfer without modifying invoices", async () => {
  const payments = [
    payment("holladay", "Holladay Dermatology", 310),
    payment("zineide", "Zineide Melo", 140),
  ];

  const save = vi.fn(async () => {});
  render(
    <MomTransferCalculator
      payments={payments}
      onRecordTransfer={save}
    />,
  );

  fireEvent.click(screen.getByLabelText(/Holladay Dermatology/));
  fireEvent.click(screen.getByLabelText(/Zineide Melo/));

  expect(
    (screen.getByLabelText("Two-week period ending") as HTMLSelectElement).value,
  ).toBe("2026-11-29");

  fireEvent.click(
    screen.getByLabelText(/I confirm I received/),
  );

  fireEvent.click(
    screen.getByRole("button", { name: "Record received transfer" }),
  );

  await waitFor(() => expect(save).toHaveBeenCalledOnce());

  expect(save).toHaveBeenCalledWith({
    periodEnd: "2026-11-29",
    transferDate: expect.any(String),
    collectedCents: 45000,
    momKeptCents: 10000,
    receivedCents: 35000,
    paymentIds: ["holladay", "zineide"],
  });

  expect(payments.every((item) => item.paid === false)).toBe(true);
});

test("does not offer payments already included in saved transfers", () => {
  render(
    <MomTransferCalculator
      payments={[payment("holladay", "Holladay", 310)]}
      transfers={[{
        periodEnd: "2026-11-29",
        transferDate: "2026-11-29",
        collectedCents: 31000,
        momKeptCents: 10000,
        receivedCents: 21000,
        paymentIds: ["holladay"],
        recordedBy: "test-admin",
      }]}
    />,
  );

  expect(screen.getByText("No available payments to select.")).toBeTruthy();
  expect(screen.getByText("Saved Transfer History")).toBeTruthy();
});

test("only shows invoices in the latest two-week period", () => {
  const oldInvoice = payment("older", "Holladay Dermatology", 310);
  oldInvoice.periodStart = "2026-11-02";
  oldInvoice.periodEnd = "2026-11-15";

  render(
    <MomTransferCalculator
      payments={[
        oldInvoice,
        payment("current", "Zineide Melo", 140),
      ]}
    />,
  );

  expect(
    (screen.getByLabelText("Two-week period ending") as HTMLSelectElement).value,
  ).toBe("2026-11-29");

  expect(screen.getByLabelText(/Zineide Melo/)).toBeTruthy();
  expect(screen.queryByLabelText(/Holladay Dermatology/)).toBeNull();

  fireEvent.change(screen.getByLabelText("Two-week period ending"), {
    target: { value: "2026-11-15" },
  });

  expect(screen.getByLabelText(/Holladay Dermatology/)).toBeTruthy();
  expect(screen.queryByLabelText(/Zineide Melo/)).toBeNull();
});
