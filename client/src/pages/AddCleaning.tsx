import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";

import { CleaningContext } from "../context/CleaningContext";
import { ClientContext } from "../context/ClientContext";
import { MemberContext } from "../context/MemberContext";
import {
  findCleaningConflict,
  generateRecurringDates,
  type RepeatPattern,
} from "../utils/cleaningSchedule";
import type { Cleaning } from "../types/cleaning";
import AddCleaningFields from "../components/cleanings/AddCleaningFields";

function AddCleaning() {
  const navigate = useNavigate();

  const clientContext = useContext(ClientContext);
  const memberContext = useContext(MemberContext);
  const cleaningContext = useContext(CleaningContext);

  const [clientId, setClientId] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [estimatedHours, setEstimatedHours] = useState(0);
  const [notes, setNotes] = useState("");
  const [assignedHelpers, setAssignedHelpers] = useState<string[]>([]);

  const [repeatPattern, setRepeatPattern] =
    useState<RepeatPattern>("none");

  const [repeatEndDate, setRepeatEndDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  if (!clientContext) {
    throw new Error("ClientContext not found");
  }

  if (!memberContext) {
    throw new Error("MemberContext not found");
  }

  if (!cleaningContext) {
    throw new Error("CleaningContext not found");
  }

  const { clients } = clientContext;
  const { helpers } = memberContext;
  const { addCleanings, cleanings } = cleaningContext;

  const now = new Date();

  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");

  const isRecurring = repeatPattern !== "none";

  const previewDates = date
    ? generateRecurringDates(
        date,
        repeatEndDate,
        repeatPattern
      )
    : [];

  const generatedAppointmentCount = previewDates.length;

  const handleHelperChange = (
    helperId: string,
    checked: boolean
  ) => {
    if (checked) {
      setAssignedHelpers((current) => [
        ...current,
        helperId,
      ]);

      return;
    }

    setAssignedHelpers((current) =>
      current.filter((uid) => uid !== helperId)
    );
  };

  const handleDateChange = (selectedDate: string) => {
    setDate(selectedDate);

    if (
      isRecurring &&
      (!repeatEndDate || repeatEndDate < selectedDate)
    ) {
      setRepeatEndDate(selectedDate);
    }
  };

  const handleRepeatPatternChange = (
    selectedPattern: RepeatPattern
  ) => {
    setRepeatPattern(selectedPattern);

    if (selectedPattern === "none") {
      setRepeatEndDate("");
      return;
    }

    if (
      date &&
      (!repeatEndDate || repeatEndDate < date)
    ) {
      setRepeatEndDate(date);
    }
  };

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setErrorMessage("");

    const selectedClient = clients.find(
      (client) => client.firestoreId === clientId
    );

    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date);

    const validStartTime =
      /^([01]\d|2[0-3]):[0-5]\d$/.test(startTime);

    const validHours =
      Number.isFinite(estimatedHours) &&
      estimatedHours >= 0.5 &&
      estimatedHours <= 24;

    const validHelperIds = assignedHelpers.every(
      (helperId) =>
        helpers.some((helper) => helper.uid === helperId)
    );

    if (!selectedClient) {
      alert("Please select a valid client.");
      return;
    }

    if (!validDate) {
      alert("Please enter a valid date.");
      return;
    }

    if (date < today) {
      alert("You cannot schedule a cleaning in the past.");
      return;
    }

    if (!validStartTime) {
      alert("Please enter a valid start time.");
      return;
    }

    if (!validHours) {
      alert(
        "Estimated hours must be between 0.5 and 24."
      );
      return;
    }

    if (!validHelperIds) {
      alert(
        "One or more selected helpers are invalid."
      );
      return;
    }

    if (notes.trim().length > 1000) {
      alert("Notes must be 1,000 characters or fewer.");
      return;
    }

    if (isRecurring) {
      const validEndDate =
        /^\d{4}-\d{2}-\d{2}$/.test(repeatEndDate);

      if (!validEndDate) {
        alert(
          "Please select when the recurring appointments should end."
        );
        return;
      }

      if (repeatEndDate < date) {
        alert(
          "The repeat end date cannot be before the first cleaning."
        );
        return;
      }
    }

    const appointmentDates = generateRecurringDates(
      date,
      repeatEndDate,
      repeatPattern
    );

    if (appointmentDates.length === 0) {
      alert(
        "The appointment dates could not be generated."
      );
      return;
    }

    const conflict = findCleaningConflict({
      dates: appointmentDates,
      clientId,
      startTime,
      estimatedHours,
      existingCleanings: cleanings,
    });

    if (conflict?.type === "same-client") {
      alert(
        `This client already has a cleaning scheduled on ${conflict.date}.`
      );
      return;
    }

    if (conflict?.type === "overlap") {
      alert(
        `The cleaning on ${conflict.date} overlaps with another appointment. Please choose a different time.`
      );
      return;
    }

    const newCleanings: Cleaning[] =
      appointmentDates.map((appointmentDate) => ({
        clientId,
        clientName: selectedClient.name,
        clientPhone: selectedClient.phone,
        clientAddress: selectedClient.address,
        clientGateCode: selectedClient.gateCode,
        clientNotes: selectedClient.cleaningInstructions,
        date: appointmentDate,
        startTime,
        estimatedHours,
        assignedHelpers,
        status: "Scheduled",
        notes: notes.trim(),
      }));

    setSaving(true);

    try {
      await addCleanings(newCleanings);
      navigate("/cleanings");
    } catch (error) {
      console.error("Failed to save cleanings:", error);

      setErrorMessage(
        "The cleaning appointments could not be saved. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="mx-auto w-full max-w-2xl">
        <button
          type="button"
          onClick={() => navigate("/cleanings")}
          className="mb-4 text-sm font-semibold text-[var(--blue-dark)] hover:underline"
        >
          ← Back to Cleanings
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mx-auto max-w-2xl rounded-lg border border-[var(--border-soft)] bg-[var(--card)] p-6 shadow"
      >
        <h1 className="mb-6 text-2xl font-bold text-[var(--charcoal)]">
          New Cleaning
        </h1>

        <AddCleaningFields
          clients={clients}
          helpers={helpers}
          clientId={clientId}
          date={date}
          startTime={startTime}
          estimatedHours={estimatedHours}
          notes={notes}
          assignedHelpers={assignedHelpers}
          repeatPattern={repeatPattern}
          repeatEndDate={repeatEndDate}
          isRecurring={isRecurring}
          today={today}
          generatedAppointmentCount={generatedAppointmentCount}
          onClientChange={setClientId}
          onDateChange={handleDateChange}
          onStartTimeChange={setStartTime}
          onEstimatedHoursChange={setEstimatedHours}
          onRepeatPatternChange={handleRepeatPatternChange}
          onRepeatEndDateChange={setRepeatEndDate}
          onNotesChange={setNotes}
          onHelperChange={handleHelperChange}
        />

        {errorMessage && (
          <p className="mt-5 text-sm font-medium text-red-700">
            {errorMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="mt-6 w-full rounded-xl bg-[var(--blue-dark)] py-3 font-medium text-white transition hover:bg-[var(--blue)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving
            ? "Saving..."
            : generatedAppointmentCount > 1
              ? `Save ${generatedAppointmentCount} Cleanings`
              : "Save Cleaning"}
        </button>
      </form>
    </div>
  );
}

export default AddCleaning;