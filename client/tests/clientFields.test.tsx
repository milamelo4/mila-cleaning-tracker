/**
 * @vitest-environment jsdom
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import ClientFields from "../src/components/clients/ClientFields";
import type { ClientFormState } from "../src/types/clientForm";

const client: ClientFormState = {
  name: "Example Client",
  phone: "(801) 555-1234",
  address: "123 Example St",
  gateCode: "",
  billingType: "Per Cleaning",
  pricePerCleaning: 125,
  biweeklyRate: 0,
  biweeklyAnchorDate: "",
  monthlyRate: 0,
  startDate: "2026-01-01",
  estimatedHours: 3,
  frequency: "Weekly",
  notes: "",
  pricingNotes: "",
  cleaningInstructions: "",
  assignedHelpers: [],
};

afterEach(cleanup);

describe("shared client form fields", () => {
  it.each(["create", "edit"] as const)(
    "keeps the same controlled inputs for %s mode",
    (mode) => {
      const onChange = vi.fn();
      render(<ClientFields client={client} onChange={onChange} mode={mode} />);

      expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe(
        "Example Client",
      );
      expect((screen.getByLabelText("Price Per Cleaning") as HTMLInputElement).value)
        .toBe("125");

      fireEvent.change(screen.getByLabelText("Name"), {
        target: { value: "Updated Client" },
      });
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange.mock.calls[0][0].target.name).toBe("name");
    },
  );

  it("shows the 14-day billing fields only for biweekly clients", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <ClientFields client={client} onChange={onChange} />,
    );
    expect(screen.queryByLabelText("Biweekly Rate")).toBeNull();

    rerender(
      <ClientFields
        client={{
          ...client,
          billingType: "Biweekly",
          biweeklyRate: 500,
          biweeklyAnchorDate: "2026-10-05",
        }}
        onChange={onChange}
        mode="edit"
      />,
    );

    expect((screen.getByLabelText("Biweekly Rate") as HTMLInputElement).value)
      .toBe("500");
    expect((screen.getByLabelText("Pay Cycle Anchor Date") as HTMLInputElement).value)
      .toBe("2026-10-05");
    expect(screen.queryByLabelText("Monthly Rate")).toBeNull();
  });

  it("shows monthly pricing only for fixed-monthly clients", () => {
    render(
      <ClientFields
        client={{ ...client, billingType: "Fixed Monthly", monthlyRate: 1000 }}
        onChange={vi.fn()}
      />,
    );

    expect((screen.getByLabelText("Monthly Rate") as HTMLInputElement).value)
      .toBe("1000");
    expect(screen.queryByLabelText("Price Per Cleaning")).toBeNull();
    expect(screen.queryByLabelText("Biweekly Rate")).toBeNull();
  });
});
