import type { Client } from "../../types/client";
import type { Member } from "../../context/MemberContext";
import type { RepeatPattern } from "../../utils/cleaningSchedule";

const repeatPatternLabels: Record<RepeatPattern, string> = {
  none: "Does not repeat",
  weekly: "Weekly",
  biweekly: "Every two weeks",
  monthly: "Monthly",
};

type AddCleaningFieldsProps = {
  clients: readonly Client[];
  helpers: readonly Member[];
  clientId: string;
  date: string;
  startTime: string;
  estimatedHours: number;
  notes: string;
  assignedHelpers: readonly string[];
  repeatPattern: RepeatPattern;
  repeatEndDate: string;
  isRecurring: boolean;
  today: string;
  generatedAppointmentCount: number;
  onClientChange: (id: string) => void;
  onDateChange: (date: string) => void;
  onStartTimeChange: (time: string) => void;
  onEstimatedHoursChange: (hours: number) => void;
  onRepeatPatternChange: (pattern: RepeatPattern) => void;
  onRepeatEndDateChange: (date: string) => void;
  onNotesChange: (notes: string) => void;
  onHelperChange: (helperId: string, checked: boolean) => void;
};

/** Controlled form fields; validation, scheduling and saving remain in AddCleaning. */
export default function AddCleaningFields({
  clients,
  helpers,
  clientId,
  date,
  startTime,
  estimatedHours,
  notes,
  assignedHelpers,
  repeatPattern,
  repeatEndDate,
  isRecurring,
  today,
  generatedAppointmentCount,
  onClientChange,
  onDateChange,
  onStartTimeChange,
  onEstimatedHoursChange,
  onRepeatPatternChange,
  onRepeatEndDateChange,
  onNotesChange,
  onHelperChange,
}: AddCleaningFieldsProps) {
  return (
    <>
        <label
          htmlFor="client"
          className="mb-2 block font-medium text-[var(--charcoal)]"
        >
          Client
        </label>

        <select
          id="client"
          value={clientId}
          required
          onChange={(event) =>
            onClientChange(event.target.value)
          }
          className="w-full rounded-xl border border-[var(--border-soft)] bg-white px-4 py-3"
        >
          <option value="">Select a client</option>

          {clients.map((client) => (
            <option
              key={client.firestoreId}
              value={client.firestoreId}
            >
              {client.name}
            </option>
          ))}
        </select>

        <label
          htmlFor="date"
          className="mb-2 mt-5 block font-medium text-[var(--charcoal)]"
        >
          {isRecurring ? "First Cleaning Date" : "Date"}
        </label>

        <input
          id="date"
          type="date"
          value={date}
          required
          min={today}
          onChange={(event) => onDateChange(event.target.value)}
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
          type="time"
          value={startTime}
          required
          onChange={(event) =>
            onStartTimeChange(event.target.value)
          }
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
          type="number"
          min="0.5"
          max="24"
          step="0.5"
          value={estimatedHours}
          required
          onWheel={(event) => event.currentTarget.blur()}
          onChange={(event) =>
            onEstimatedHoursChange(Number(event.target.value))
          }
          className="w-full rounded-md border border-[var(--border-soft)] bg-white px-4 py-3"
        />

        <label
          htmlFor="repeatPattern"
          className="mb-2 mt-5 block font-medium text-[var(--charcoal)]"
        >
          Repeat
        </label>

        <select
          id="repeatPattern"
          value={repeatPattern}
          onChange={(event) =>
            onRepeatPatternChange(event.target.value as RepeatPattern)
          }
          className="w-full rounded-md border border-[var(--border-soft)] bg-white px-4 py-3"
        >
          {Object.entries(repeatPatternLabels).map(
            ([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            )
          )}
        </select>

        {isRecurring && (
          <div className="mt-4 rounded-xl border border-[var(--border-soft)] bg-white p-4">
            <label
              htmlFor="repeatEndDate"
              className="mb-2 block font-medium text-[var(--charcoal)]"
            >
              Repeat Until
            </label>

            <input
              id="repeatEndDate"
              type="date"
              value={repeatEndDate}
              min={date || today}
              required
              onChange={(event) =>
                onRepeatEndDateChange(event.target.value)
              }
              className="block w-0 min-w-full max-w-full appearance-none rounded-md border border-[var(--border-soft)] bg-white px-4 py-3"
            />

            {generatedAppointmentCount > 0 && (
              <p className="mt-3 text-sm text-[var(--muted)]">
                This will create{" "}
                <strong>
                  {generatedAppointmentCount}
                </strong>{" "}
                appointment
                {generatedAppointmentCount === 1
                  ? ""
                  : "s"}
                .
              </p>
            )}
          </div>
        )}

        <label
          htmlFor="notes"
          className="mb-2 mt-5 block font-medium text-[var(--charcoal)]"
        >
          Notes
        </label>

        <textarea
          id="notes"
          value={notes}
          onChange={(event) =>
            onNotesChange(event.target.value)
          }
          rows={4}
          maxLength={1000}
          className="w-full rounded-md border border-[var(--border-soft)] bg-white px-4 py-3"
        />

        <div className="mt-5">
          <p className="mb-2 font-medium text-[var(--charcoal)]">
            Assign Helpers
          </p>

          {helpers.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">
              No helpers available.
            </p>
          ) : (
            helpers.map((helper) => (
              <label
                key={helper.uid}
                className="mb-2 flex items-center gap-3"
              >
                <input
                  type="checkbox"
                  checked={assignedHelpers.includes(
                    helper.uid
                  )}
                  onChange={(event) =>
                    onHelperChange(helper.uid, event.target.checked)
                  }
                />

                <span>{helper.email}</span>
              </label>
            ))
          )}
        </div>
    </>
  );
}
