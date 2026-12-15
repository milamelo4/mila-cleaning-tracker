/**
 * @vitest-environment jsdom
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import EditCleaningFields from "../src/components/cleanings/EditCleaningFields";
import type { ComponentProps } from "react";
import type { Cleaning } from "../src/types/cleaning";
import type { Client } from "../src/types/client";

type Props = ComponentProps<typeof EditCleaningFields>;

const cleaning: Cleaning = {
  firestoreId: "cleaning-1",
  clientId: "client-1",
  clientName: "Example Client",
  clientPhone: "",
  clientAddress: "",
  clientGateCode: "",
  clientNotes: "",
  date: "2026-12-18",
  startTime: "09:00",
  estimatedHours: 2,
  assignedHelpers: [],
  status: "Scheduled",
  notes: "",
};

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

const createProps = (overrides: Partial<Props> = {}): Props => ({
  cleaning,
  clients: [client],
  helpers: [],
  onChange: vi.fn(),
  onHelperChange: vi.fn(),
  ...overrides,
});

afterEach(cleanup);

describe("EditCleaningFields", () => {
  it("shows the existing appointment and forwards field changes", () => {
    const props = createProps();
    render(<EditCleaningFields {...props} />);

    expect((screen.getByLabelText("Client") as HTMLSelectElement).value).toBe(
      "client-1",
    );
    expect((screen.getByLabelText("Status") as HTMLSelectElement).value).toBe(
      "Scheduled",
    );

    fireEvent.change(screen.getByLabelText("Status"), {
      target: { value: "Completed" },
    });
    expect(props.onChange).toHaveBeenCalledTimes(1);
    expect((props.onChange as ReturnType<typeof vi.fn>).mock.calls[0][0].target.name)
      .toBe("status");
  });

  it("keeps helper selection controlled and forwards toggles", () => {
    const props = createProps({
      helpers: [
        { uid: "helper-1", email: "helper@example.com", role: "helper" },
      ],
    });

    render(<EditCleaningFields {...props} />);

    fireEvent.click(screen.getByLabelText("helper@example.com"));
    expect(props.onHelperChange).toHaveBeenCalledWith("helper-1", true);
  });

  it("shows the empty helper message when there are no helpers", () => {
    render(<EditCleaningFields {...createProps()} />);
    expect(screen.getByText("No helpers available.")).toBeTruthy();
  });
});
