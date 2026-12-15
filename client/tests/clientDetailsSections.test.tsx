/**
 * @vitest-environment jsdom
 */
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import type { Client } from "../src/types/client";
import ClientProfileSection from "../src/components/clients/ClientProfileSection";
import ClientCleaningInfoSection from "../src/components/clients/ClientCleaningInfoSection";
import ClientAccessNotesSections from "../src/components/clients/ClientAccessNotesSections";

const client: Client = {
  id: 1,
  firestoreId: "client-1",
  name: "Example Client",
  phone: "8015551234",
  address: "123 Main St, Salt Lake City, UT",
  gateCode: "1234",
  billingType: "Per Cleaning",
  pricePerCleaning: 125,
  biweeklyRate: 0,
  biweeklyAnchorDate: "",
  monthlyRate: 0,
  startDate: "2026-01-01",
  estimatedHours: 3,
  frequency: "Weekly",
  helperNeeded: false,
  assignedHelpers: [],
  notes: "Private admin note",
  pricingNotes: "2026 rate agreed",
  cleaningInstructions: "Use side door",
  active: true,
};

afterEach(cleanup);

describe("ClientDetails sections", () => {
  it("shows the client contact links and status", () => {
    const { container } = render(<ClientProfileSection client={client} />);
    expect(screen.getByText("Example Client")).toBeTruthy();
    expect(screen.getByText("Active")).toBeTruthy();
    expect(container.querySelector('a[href="tel:8015551234"]')).toBeTruthy();
    expect(container.querySelector('a[href^="https://maps.apple.com/"]')).toBeTruthy();
  });

  it("shows the same reference-price and schedule numbers", () => {
    render(
      <ClientCleaningInfoSection
        client={client}
        monthlyEstimate={500}
        hourlyEstimate={125 / 3}
        formattedStartDate="Jan 1, 2026"
      />,
    );
    expect(screen.getByText("$500.00")).toBeTruthy();
    expect(screen.getByText("$41.67/hr")).toBeTruthy();
    expect(screen.getByText("Jan 1, 2026")).toBeTruthy();
  });

  it("shows the existing access and notes sections", () => {
    render(<ClientAccessNotesSections client={client} />);
    expect(screen.getByText("1234")).toBeTruthy();
    expect(screen.getByText("Private admin note")).toBeTruthy();
    expect(screen.getByText("2026 rate agreed")).toBeTruthy();
    expect(screen.getByText("Use side door")).toBeTruthy();
  });
});
