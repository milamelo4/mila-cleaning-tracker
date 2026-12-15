import type { ChangeEventHandler } from "react";
import type { ClientFormState } from "../../types/clientForm";

type ClientFieldsProps = {
  client: ClientFormState;
  mode?: "create" | "edit";
  onChange: ChangeEventHandler<
    HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
  >;
};

/** Shared client fields. Validation and saving stay in each parent form. */
export default function ClientFields({
  client,
  onChange: handleChange,
  mode = "create",
}: ClientFieldsProps) {
  return (
    <>
        <div className="mb-4">
          <label
            htmlFor="name"
            className="mb-2 block font-medium text-[var(--charcoal)]"
          >
            Name
          </label>

          <input
            type="text"
            id="name"
            name="name"
            value={client.name}
            onChange={handleChange}
            placeholder="John Smith"
            required
            minLength={2}
            maxLength={100}
            className="w-full rounded-md border border-[var(--border-soft)] p-3"
          />
        </div>

        <div className="mb-4">
          <label
            htmlFor="phone"
            className="mb-2 block font-medium text-[var(--charcoal)]"
          >
            Phone
          </label>

          <input
            type="tel"
            id="phone"
            name="phone"
            value={client.phone}
            onChange={handleChange}
            placeholder="(801) 555-1234"
            required
            inputMode="tel"
            maxLength={14}
            className="w-full rounded-md border border-[var(--border-soft)] p-3"
          />
        </div>

        <div className="mb-4">
          <label
            htmlFor="address"
            className="mb-2 block font-medium text-[var(--charcoal)]"
          >
            Address
          </label>

          <input
            type="text"
            id="address"
            name="address"
            value={client.address}
            onChange={handleChange}
            placeholder="123 Main St, Salt Lake City, UT"
            required
            minLength={5}
            maxLength={200}
            className="w-full rounded-md border border-[var(--border-soft)] p-3"
          />
        </div>

        <div className="mb-4">
          <label
            htmlFor="gateCode"
            className="mb-2 block font-medium text-[var(--charcoal)]"
          >
            Gate / Garage Code
          </label>

          <input
            type="text"
            id="gateCode"
            name="gateCode"
            value={client.gateCode}
            onChange={handleChange}
            placeholder="1234"
            maxLength={50}
            className="w-full rounded-md border border-[var(--border-soft)] p-3"
          />
        </div>

        <div className="mb-4">
          <label
            htmlFor="billingType"
            className="mb-2 block font-medium text-[var(--charcoal)]"
          >
            Billing Type
          </label>

          <select
            id="billingType"
            name="billingType"
            value={client.billingType}
            onChange={handleChange}
            className="w-full rounded-md border border-[var(--border-soft)] p-3"
          >
            <option value="Per Cleaning">Per Cleaning</option>

            <option value="Biweekly">Biweekly</option>

            <option value="Fixed Monthly">Fixed Monthly</option>
          </select>
        </div>

        {(client.billingType === "Per Cleaning" ||
          client.billingType === "Biweekly") && (
          <div className="mb-4">
            <label
              htmlFor="pricePerCleaning"
              className="mb-2 block font-medium text-[var(--charcoal)]"
            >
              Price Per Cleaning
            </label>

            <input
              type="number"
              id="pricePerCleaning"
              name="pricePerCleaning"
              value={client.pricePerCleaning}
              onChange={handleChange}
              onWheel={(event) => event.currentTarget.blur()}
              placeholder="125"
              required
              min="0.01"
              max="10000"
              step="0.01"
              className="w-full rounded-md border border-[var(--border-soft)] p-3"
            />
          </div>
        )}

        {client.billingType === "Biweekly" && (
          <>
            <div className="mb-4">
              <label
                htmlFor="biweeklyRate"
                className="mb-2 block font-medium text-[var(--charcoal)]"
              >
                Biweekly Rate
              </label>

              <input
                type="number"
                id="biweeklyRate"
                name="biweeklyRate"
                value={client.biweeklyRate}
                onChange={handleChange}
                onWheel={(event) => event.currentTarget.blur()}
                placeholder="500"
                required
                min="0.01"
                max="50000"
                step="0.01"
                className="w-full rounded-md border border-[var(--border-soft)] p-3"
              />
            </div>

            <div className="mb-4">
              <label
                htmlFor="biweeklyAnchorDate"
                className="mb-2 block font-medium text-[var(--charcoal)]"
              >
                Pay Cycle Anchor Date
              </label>

              <input
                type="date"
                id="biweeklyAnchorDate"
                name="biweeklyAnchorDate"
                value={client.biweeklyAnchorDate}
                onChange={handleChange}
                required
                className="block w-0 min-w-full max-w-full appearance-none rounded-md border border-[var(--border-soft)] p-3"
              />

              <p className="mt-2 text-sm text-[var(--muted)]">
                {mode === "edit"
                  ? "Enter one known invoice/pay-cycle date. The app will repeat the cycle every 14 days."
                  : "Enter one known invoice or pay-cycle date. The app will use it to calculate the repeating 14-day cycle."}
              </p>
            </div>
          </>
        )}

        {client.billingType === "Fixed Monthly" && (
          <div className="mb-4">
            <label
              htmlFor="monthlyRate"
              className="mb-2 block font-medium text-[var(--charcoal)]"
            >
              Monthly Rate
            </label>

            <input
              type="number"
              id="monthlyRate"
              name="monthlyRate"
              value={client.monthlyRate}
              onChange={handleChange}
              onWheel={(event) => event.currentTarget.blur()}
              placeholder="1000"
              required
              min="0.01"
              max="50000"
              step="0.01"
              className="w-full rounded-md border border-[var(--border-soft)] p-3"
            />
          </div>
        )}

        <div className="mb-4">
          <label
            htmlFor="startDate"
            className="mb-2 block font-medium text-[var(--charcoal)]"
          >
            Start Date
          </label>

          <input
            type="date"
            id="startDate"
            name="startDate"
            value={client.startDate}
            onChange={handleChange}
            required
            className="block w-0 min-w-full max-w-full appearance-none rounded-md border border-[var(--border-soft)] p-3"
          />
        </div>

        <div className="mb-4">
          <label
            htmlFor="estimatedHours"
            className="mb-2 block font-medium text-[var(--charcoal)]"
          >
            Estimated Hours Per Cleaning
          </label>

          <input
            type="number"
            id="estimatedHours"
            name="estimatedHours"
            value={client.estimatedHours}
            onChange={handleChange}
            onWheel={(event) => event.currentTarget.blur()}
            placeholder="3"
            required
            min="0.5"
            max="24"
            step="0.25"
            className="w-full rounded-md border border-[var(--border-soft)] p-3"
          />
        </div>

        <div className="mb-4">
          <label
            htmlFor="frequency"
            className="mb-2 block font-medium text-[var(--charcoal)]"
          >
            Frequency
          </label>

          <select
            id="frequency"
            name="frequency"
            value={client.frequency}
            onChange={handleChange}
            className="w-full rounded-md border border-[var(--border-soft)] p-3"
          >
            <option>Weekly</option>

            <option>Twice Weekly</option>

            <option>Twice Monthly</option>

            <option>Monthly</option>

            <option>As Needed</option>
          </select>
        </div>

        <div className="mb-4">
          <label
            htmlFor="notes"
            className="mb-2 block font-medium text-[var(--charcoal)]"
          >
            Admin Notes
          </label>

          <p className="mb-2 text-sm text-[var(--muted)]">
            Private. Helpers will not see these notes.
          </p>

          <textarea
            id="notes"
            rows={4}
            name="notes"
            value={client.notes}
            maxLength={1000}
            onChange={handleChange}
            className="w-full rounded-md border border-[var(--border-soft)] p-3"
            placeholder="Private client or business notes..."
          />
        </div>

        <div className="mb-4">
          <label
            htmlFor="pricingNotes"
            className="mb-2 block font-medium text-[var(--charcoal)]"
          >
            Pricing Notes
          </label>

          <p className="mb-2 text-sm text-[var(--muted)]">
            Private. Use this for raises and pricing history.
          </p>

          <textarea
            id="pricingNotes"
            rows={3}
            name="pricingNotes"
            value={client.pricingNotes}
            maxLength={1000}
            onChange={handleChange}
            className="w-full rounded-md border border-[var(--border-soft)] p-3"
            placeholder="Raised from $35 to $40 — July 2026"
          />
        </div>

        <div className="mb-6">
          <label
            htmlFor="cleaningInstructions"
            className="mb-2 block font-medium text-[var(--charcoal)]"
          >
            Cleaning Instructions
          </label>

          <p className="mb-2 text-sm text-[var(--muted)]">
            Helpers assigned to a cleaning can see this information.
          </p>

          <textarea
            id="cleaningInstructions"
            rows={4}
            name="cleaningInstructions"
            value={client.cleaningInstructions}
            maxLength={1000}
            onChange={handleChange}
            className="w-full rounded-md border border-[var(--border-soft)] p-3"
            placeholder="Dogs, alarm instructions, rooms to skip, special cleaning requests..."
          />
        </div>
    </>
  );
}
