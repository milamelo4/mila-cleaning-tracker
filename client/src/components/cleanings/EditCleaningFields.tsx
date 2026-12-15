import type { ChangeEventHandler } from "react";
import type { Client } from "../../types/client";
import type { Cleaning } from "../../types/cleaning";
import type { Member } from "../../context/MemberContext";

type EditCleaningFieldsProps = {
  cleaning: Cleaning;
  clients: readonly Client[];
  helpers: readonly Member[];
  onChange: ChangeEventHandler<
    HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
  >;
  onHelperChange: (helperId: string, checked: boolean) => void;
};

/** Controlled inputs; validation and persistence stay in EditCleaning. */
export default function EditCleaningFields({
  cleaning,
  clients,
  helpers,
  onChange,
  onHelperChange,
}: EditCleaningFieldsProps) {
  return (
    <>
        <label
          htmlFor="clientId"
          className="mb-2 block font-medium text-[var(--charcoal)]"
        >
          Client
        </label>

        <select
          id="clientId"
          name="clientId"
          value={cleaning.clientId}
          onChange={onChange}
          required
          className="w-full rounded-xl border border-[var(--border-soft)] bg-white px-4 py-3"
        >
          <option value="">
            Select a client
          </option>

          {clients.map(
            (client) => (
              <option
                key={
                  client.firestoreId
                }
                value={
                  client.firestoreId
                }
              >
                {client.name}
              </option>
            )
          )}
        </select>

        <label
          htmlFor="date"
          className="mb-2 mt-5 block font-medium text-[var(--charcoal)]"
        >
          Date
        </label>

        <input
          id="date"
          name="date"
          type="date"
          value={cleaning.date}
          onChange={onChange}
          required
          className="block w-0 min-w-full max-w-full appearance-none rounded-md border border-[var(--border-soft)] bg-white px-4 py-3"
        />

        <label
          htmlFor="startTime"
          className="mb-2 mt-5 block font-medium text-[var(--charcoal)]"
        >
          Start Time
        </label>

        <input
          id="startTime"
          name="startTime"
          type="time"
          value={
            cleaning.startTime
          }
          onChange={onChange}
          required
          className="block w-0 min-w-full max-w-full appearance-none rounded-md border border-[var(--border-soft)] bg-white px-4 py-3"
        />

        <label
          htmlFor="estimatedHours"
          className="mb-2 mt-5 block font-medium text-[var(--charcoal)]"
        >
          Estimated Hours
        </label>

        <input
          id="estimatedHours"
          name="estimatedHours"
          type="number"
          min="0.5"
          max="24"
          step="0.5"
          value={
            cleaning.estimatedHours
          }
          onChange={onChange}
          onWheel={(event) =>
            event.currentTarget.blur()
          }
          required
          className="w-full rounded-md border border-[var(--border-soft)] bg-white px-4 py-3"
        />

        <label
          htmlFor="status"
          className="mb-2 mt-5 block font-medium text-[var(--charcoal)]"
        >
          Status
        </label>

        <select
          id="status"
          name="status"
          value={cleaning.status}
          onChange={onChange}
          required
          className="w-full rounded-md border border-[var(--border-soft)] bg-white px-4 py-3"
        >
          <option value="Scheduled">
            Scheduled
          </option>
          <option value="Completed">
            Completed
          </option>
          <option value="Cancelled">
            Cancelled
          </option>
        </select>

        <label
          htmlFor="notes"
          className="mb-2 mt-5 block font-medium text-[var(--charcoal)]"
        >
          Notes
        </label>

        <textarea
          id="notes"
          name="notes"
          value={cleaning.notes}
          onChange={onChange}
          rows={4}
          maxLength={1000}
          className="w-full rounded-md border border-[var(--border-soft)] bg-white px-4 py-3"
        />

        <div className="mt-5">
          <p className="mb-2 font-medium text-[var(--charcoal)]">
            Assign Helpers
          </p>

          {helpers.length ===
          0 ? (
            <p className="text-sm text-[var(--muted)]">
              No helpers available.
            </p>
          ) : (
            helpers.map(
              (helper) => (
                <label
                  key={helper.uid}
                  className="mb-2 flex items-center gap-3"
                >
                  <input
                    type="checkbox"
                    checked={cleaning.assignedHelpers.includes(
                      helper.uid
                    )}
                    onChange={(
                      event
                    ) =>
                      onHelperChange(
                        helper.uid,
                        event.target.checked
                      )
                    }
                  />

                  <span>
                    {helper.email}
                  </span>
                </label>
              )
            )
          )}
        </div>
    </>
  );
}
