/**
 * @vitest-environment jsdom
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import AddCleaningFields from "../src/components/cleanings/AddCleaningFields";
import type { ComponentProps } from "react";

type FieldsProps = ComponentProps<typeof AddCleaningFields>;

const buildProps = (
  overrides: Partial<FieldsProps> = {},
): FieldsProps => ({
  clients: [],
  helpers: [],
  clientId: "",
  date: "",
  startTime: "09:00",
  estimatedHours: 2,
  notes: "",
  assignedHelpers: [],
  repeatPattern: "none",
  repeatEndDate: "",
  isRecurring: false,
  today: "2026-12-15",
  generatedAppointmentCount: 0,
  onClientChange: vi.fn(),
  onDateChange: vi.fn(),
  onStartTimeChange: vi.fn(),
  onEstimatedHoursChange: vi.fn(),
  onRepeatPatternChange: vi.fn(),
  onRepeatEndDateChange: vi.fn(),
  onNotesChange: vi.fn(),
  onHelperChange: vi.fn(),
  ...overrides,
});

afterEach(cleanup);

describe("AddCleaningFields", () => {
  it("shows one-time cleaning fields and forwards date edits", () => {
    const props = buildProps();
    render(<AddCleaningFields {...props} />);

    expect(screen.getByLabelText("Date")).toBeTruthy();
    expect(screen.queryByLabelText("Repeat Until")).toBeNull();
    expect(screen.getByText("No helpers available.")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Date"), {
      target: { value: "2026-12-22" },
    });
    expect(props.onDateChange).toHaveBeenCalledWith("2026-12-22");
  });

  it("shows recurring cleaning dates and forwards changes", () => {
    const props = buildProps({
      repeatPattern: "weekly",
      isRecurring: true,
      date: "2026-12-22",
      repeatEndDate: "2027-01-05",
      generatedAppointmentCount: 3,
    });
    render(<AddCleaningFields {...props} />);

    expect(screen.getByLabelText("First Cleaning Date")).toBeTruthy();
    expect(screen.getByLabelText("Repeat Until")).toBeTruthy();
    expect(screen.getByText("3")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Repeat Until"), {
      target: { value: "2027-01-12" },
    });
    expect(props.onRepeatEndDateChange).toHaveBeenCalledWith("2027-01-12");

    fireEvent.change(screen.getByLabelText("Repeat"), {
      target: { value: "monthly" },
    });
    expect(props.onRepeatPatternChange).toHaveBeenCalledWith("monthly");
  });

  it("keeps helper selection controlled by the parent", () => {
    const props = buildProps({
      helpers: [{ uid: "helper-1", role: "helper", email: "helper@example.com" }],
    });
    render(<AddCleaningFields {...props} />);

    fireEvent.click(screen.getByLabelText("helper@example.com"));
    expect(props.onHelperChange).toHaveBeenCalledWith("helper-1", true);
  });
});
