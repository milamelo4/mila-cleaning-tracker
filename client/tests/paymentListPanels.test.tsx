/**
 * @vitest-environment jsdom
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import PaymentFilters from "../src/components/payments/PaymentFilters";
import PaymentMonthSummary from "../src/components/payments/PaymentMonthSummary";

afterEach(cleanup);

describe("PaymentList presentation panels", () => {
  it("forwards year, month, and client search changes", () => {
    const onYearChange = vi.fn();
    const onMonthChange = vi.fn();
    const onClientSearchChange = vi.fn();

    render(
      <PaymentFilters
        selectedYear="2026"
        selectedMonth="12"
        clientSearch=""
        availableYears={["2026", "2025"]}
        onYearChange={onYearChange}
        onMonthChange={onMonthChange}
        onClientSearchChange={onClientSearchChange}
      />,
    );

    fireEvent.change(screen.getByLabelText("Year"), {
      target: { value: "2025" },
    });
    expect(onYearChange).toHaveBeenCalledWith("2025");

    fireEvent.change(screen.getByLabelText("Month"), {
      target: { value: "11" },
    });
    expect(onMonthChange).toHaveBeenCalledWith("11");

    fireEvent.change(screen.getByLabelText("Search client"), {
      target: { value: "Holladay" },
    });
    expect(onClientSearchChange).toHaveBeenCalledWith("Holladay");
  });

  it("shows the provided monthly amounts without changing their meaning", () => {
    render(
      <PaymentMonthSummary
        selectedYear="2026"
        selectedMonth="12"
        paymentCount={2}
        totals={{
          charged: 500,
          helper: 100,
          net: 400,
          paid: 200,
          unpaid: 300,
        }}
      />,
    );

    expect(screen.getByText("December 2026")).toBeTruthy();
    expect(screen.getByText("2 payments")).toBeTruthy();
    expect(screen.getByText("Total charged")).toBeTruthy();
    expect(screen.getByText("Helper payouts")).toBeTruthy();
    expect(screen.getByText("Net earnings")).toBeTruthy();
    expect(screen.getByText("$500.00")).toBeTruthy();
    expect(screen.getByText("$100.00")).toBeTruthy();
    expect(screen.getByText("$400.00")).toBeTruthy();
    expect(screen.getByText("$200.00")).toBeTruthy();
    expect(screen.getByText("$300.00")).toBeTruthy();
  });
});
