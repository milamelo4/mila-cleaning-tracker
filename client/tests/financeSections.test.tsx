/**
 * @vitest-environment jsdom
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import type { Client } from "../src/types/client";
import FinanceFilters from "../src/components/finances/FinanceFilters";
import MoneyReceivedSection from "../src/components/finances/MoneyReceivedSection";
import FinanceAtGlanceSection from "../src/components/finances/FinanceAtGlanceSection";
import FinanceOutlookSection from "../src/components/finances/FinanceOutlookSection";

type FilterProps = ComponentProps<typeof FinanceFilters>;

const client: Client = {
  id: 1,
  firestoreId: "client-1",
  name: "Example Client",
  phone: "",
  address: "",
  gateCode: "",
  billingType: "Per Cleaning",
  pricePerCleaning: 100,
  biweeklyRate: 0,
  biweeklyAnchorDate: "",
  monthlyRate: 0,
  startDate: "2026-01-01",
  estimatedHours: 2,
  frequency: "Weekly",
  helperNeeded: false,
  assignedHelpers: [],
  notes: "",
  pricingNotes: "",
  cleaningInstructions: "",
  active: true,
};

const makeFilters = (overrides: Partial<FilterProps> = {}): FilterProps => ({
  period: "this-month",
  selectedMonth: 12,
  selectedYear: 2026,
  clientFilter: "all",
  availableYears: [2026, 2025],
  sortedClients: [client],
  onPeriodChange: vi.fn(),
  onMonthChange: vi.fn(),
  onYearChange: vi.fn(),
  onClientChange: vi.fn(),
  ...overrides,
});

afterEach(cleanup);

describe("Finances presentation components", () => {
  it("forwards filter changes and only shows custom-month selectors when selected", () => {
    const props = makeFilters();
    const view = render(<FinanceFilters {...props} />);
    expect(screen.queryByLabelText("Month")).toBeNull();

    fireEvent.change(screen.getByLabelText("Period"), {
      target: { value: "custom-month" },
    });
    expect(props.onPeriodChange).toHaveBeenCalledWith("custom-month");

    view.rerender(<FinanceFilters {...props} period="custom-month" />);
    fireEvent.change(screen.getByLabelText("Month"), {
      target: { value: "11" },
    });
    expect(props.onMonthChange).toHaveBeenCalledWith(11);
    fireEvent.change(screen.getByLabelText("Year"), {
      target: { value: "2025" },
    });
    expect(props.onYearChange).toHaveBeenCalledWith(2025);
    fireEvent.change(screen.getByLabelText("Client"), {
      target: { value: "client-1" },
    });
    expect(props.onClientChange).toHaveBeenCalledWith("client-1");
  });

  it("keeps recorded paid income distinct from billed values", () => {
    render(<MoneyReceivedSection netPaidIncome={125} />);
    expect(screen.getByText("Money Received (Recorded)")).toBeTruthy();
    expect(screen.getByText("$125.00")).toBeTruthy();
    expect(screen.getByText(/Not checked against your bank deposits/)).toBeTruthy();
  });

  it("preserves gross, helper, unpaid and secondary billed metrics", () => {
    render(
      <FinanceAtGlanceSection
        grossRevenue={500}
        helperPayouts={100}
        unpaidBalance={75}
        hoursWorked={10}
        netEarnings={400}
        cashReceived={425}
        averageHourly={40}
      />,
    );
    expect(screen.getByText("Gross Billed")).toBeTruthy();
    expect(screen.getByText("Helper Costs")).toBeTruthy();
    expect(screen.getByText("Still Unpaid")).toBeTruthy();
    expect(screen.getByText("Net Billed")).toBeTruthy();
    expect(screen.getByText("Payments Marked Paid")).toBeTruthy();
    expect(screen.getByText("$75.00")).toBeTruthy();
  });

  it("keeps projection values labeled as billed, not received", () => {
    render(
      <FinanceOutlookSection
        netEarnings={400}
        remainingScheduledNet={150}
        expectedNet={550}
        hasRemainingScheduledCleanings
      />,
    );
    expect(screen.getByText("Net Billed So Far")).toBeTruthy();
    expect(screen.getByText("Expected Net Billed")).toBeTruthy();
    expect(screen.getByText("$550.00")).toBeTruthy();
    expect(screen.getByText(/Future helper payouts use configured percentages/)).toBeTruthy();
  });
});
