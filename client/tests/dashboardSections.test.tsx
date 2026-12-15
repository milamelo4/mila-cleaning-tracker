/**
 * @vitest-environment jsdom
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import DashboardAttentionSection from "../src/components/dashboard/DashboardAttentionSection";
import DashboardNextCleanings from "../src/components/dashboard/DashboardNextCleanings";
import DashboardSnapshotSection from "../src/components/dashboard/DashboardSnapshotSection";
import type { Cleaning } from "../src/types/cleaning";
import type { Client } from "../src/types/client";
import { addCleaningToCalendar } from "../src/utils/calendar";

vi.mock("../src/utils/calendar", () => ({
  addCleaningToCalendar: vi.fn(),
}));

const client: Client = {
  id: 1,
  firestoreId: "client-1",
  name: "Example Client",
  phone: "",
  address: "123 Example St",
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

const cleaning: Cleaning = {
  firestoreId: "cleaning-1",
  clientId: "client-1",
  clientName: "Example Client",
  clientPhone: "",
  clientAddress: "123 Example St",
  clientGateCode: "",
  clientNotes: "Use side door",
  date: "2026-12-18",
  startTime: "09:00",
  estimatedHours: 2,
  assignedHelpers: [],
  status: "Scheduled",
  notes: "",
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Dashboard presentation sections", () => {
  it("preserves the business snapshot labels and values", () => {
    render(
      <DashboardSnapshotSection
        activeClients={7}
        appointments={12}
        completed={8}
        upcoming={4}
      />,
    );

    expect(screen.getByText("Business Snapshot")).toBeTruthy();
    expect(screen.getByText("Active Clients")).toBeTruthy();
    expect(screen.getByText("7")).toBeTruthy();
    expect(screen.getByText("Appointments")).toBeTruthy();
    expect(screen.getByText("12")).toBeTruthy();
    expect(screen.getByText("Completed")).toBeTruthy();
    expect(screen.getByText("8")).toBeTruthy();
    expect(screen.getByText("Upcoming")).toBeTruthy();
    expect(screen.getByText("4")).toBeTruthy();
  });

  it("preserves the unpaid balance warning and payment link", () => {
    render(
      <MemoryRouter>
        <DashboardAttentionSection unpaidCount={2} unpaidBalance={450} />
      </MemoryRouter>,
    );

    expect(screen.getByText("Needs Attention")).toBeTruthy();
    expect(screen.getByText("$450.00")).toBeTruthy();
    expect(screen.getByText("2 payments are still unpaid.")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /Review payments/ }).getAttribute("href"),
    ).toBe("/payments");
  });

  it("keeps the next-cleaning calendar action unchanged", () => {
    render(
      <MemoryRouter>
        <DashboardNextCleanings cleanings={[cleaning]} clients={[client]} />
      </MemoryRouter>,
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: /Add Example Client .* to calendar/,
      }),
    );

    expect(addCleaningToCalendar).toHaveBeenCalledWith({
      clientName: "Example Client",
      date: "2026-12-18",
      startTime: "09:00",
      estimatedHours: 2,
      address: "123 Example St",
      notes: "Use side door",
      eventId: "cleaning-1",
    });
  });
});
