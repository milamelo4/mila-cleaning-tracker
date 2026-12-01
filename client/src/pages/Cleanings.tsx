import { useContext, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";

import { CleaningContext } from "../context/CleaningContext";
import { ClientContext } from "../context/ClientContext";
import { MemberContext } from "../context/MemberContext";

import CleaningCalendar from "../components/CleaningCalendar";
import CleaningCard from "../components/CleaningCard";

type HelperView = "upcoming" | "history";

function Cleanings() {
  const navigate = useNavigate();
  const cleaningContext = useContext(CleaningContext);
  const clientContext = useContext(ClientContext);
  const memberContext = useContext(MemberContext);

  const [selectedMonth, setSelectedMonth] = useState(() => {
    const today = new Date();

    return {
      year: today.getFullYear(),
      month: today.getMonth(),
    };
  });

  const [viewMode, setViewMode] = useState<"calendar" | "list">(
    "calendar"
  );

  const [helperView, setHelperView] =
    useState<HelperView>("upcoming");

  if (!cleaningContext) {
    throw new Error("CleaningContext not found");
  }

  if (!clientContext) {
    throw new Error("ClientContext not found");
  }

  if (!memberContext) {
    throw new Error("MemberContext not found");
  }

  const { cleanings, deleteCleaning } = cleaningContext;
  const { clients } = clientContext;
  const { role, helpers } = memberContext;

  const isAdmin = role === "admin";

  const selectedMonthLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(
    new Date(
      selectedMonth.year,
      selectedMonth.month,
      1
    )
  );

  const selectedMonthPrefix = `${selectedMonth.year}-${String(
    selectedMonth.month + 1
  ).padStart(2, "0")}`;

  const monthCleanings = cleanings.filter((cleaning) =>
    cleaning.date.startsWith(selectedMonthPrefix)
  );

  const today = new Date();
  const todayDate = `${today.getFullYear()}-${String(
    today.getMonth() + 1
  ).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  const helperCleanings = cleanings.filter((cleaning) => {
    if (helperView === "upcoming") {
      return (
        cleaning.status === "Scheduled" &&
        cleaning.date >= todayDate
      );
    }

    return cleaning.status === "Completed";
  });

  const displayCleanings = isAdmin
    ? [...monthCleanings].sort((a, b) => {
        const first = `${a.date}T${a.startTime}`;
        const second = `${b.date}T${b.startTime}`;

        return first.localeCompare(second);
      })
    : [...helperCleanings].sort((a, b) => {
        const first = `${a.date}T${a.startTime}`;
        const second = `${b.date}T${b.startTime}`;

        return helperView === "history"
          ? second.localeCompare(first)
          : first.localeCompare(second);
      });

  const summaryCleanings = isAdmin
    ? monthCleanings.filter(
        (cleaning) => cleaning.status !== "Cancelled"
      )
    : displayCleanings;

  const totalEstimatedHours = summaryCleanings.reduce(
    (total, cleaning) =>
      total + cleaning.estimatedHours,
    0
  );

  const totalAppointments = summaryCleanings.length;

  const getClientById = (clientId: string) =>
    clients.find(
      (client) => client.firestoreId === clientId
    );

  const goToPreviousMonth = () => {
    setSelectedMonth((current) => {
      const date = new Date(
        current.year,
        current.month - 1,
        1
      );

      return {
        year: date.getFullYear(),
        month: date.getMonth(),
      };
    });
  };

  const goToNextMonth = () => {
    setSelectedMonth((current) => {
      const date = new Date(
        current.year,
        current.month + 1,
        1
      );

      return {
        year: date.getFullYear(),
        month: date.getMonth(),
      };
    });
  };

  const formatDateHeading = (date: string) =>
    new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    }).format(new Date(`${date}T00:00:00`));

  const groupedCleanings = displayCleanings.reduce<
    Record<string, typeof displayCleanings>
  >((groups, cleaning) => {
    if (!groups[cleaning.date]) {
      groups[cleaning.date] = [];
    }

    groups[cleaning.date].push(cleaning);

    return groups;
  }, {});

  const emptyMessage = isAdmin
    ? `No appointments scheduled for ${selectedMonthLabel}.`
    : helperView === "upcoming"
      ? "No upcoming cleanings."
      : "No completed cleanings yet.";

  const renderCleaningList = () => {
    if (displayCleanings.length === 0) {
      return (
        <div className="rounded-2xl border border-dashed border-[var(--border-soft)] bg-white p-8 text-center">
          <p className="font-semibold text-[var(--charcoal)]">
            {emptyMessage}
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {Object.entries(groupedCleanings).map(
          ([date, dateCleanings]) => (
            <section key={date}>
              <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--charcoal)]">
                <CalendarDays size={18} />
                {formatDateHeading(date)}
              </h2>

              <div className="mt-3 space-y-4">
                {dateCleanings.map((cleaning) => (
                  <CleaningCard
                    key={cleaning.firestoreId ?? `${cleaning.clientId}-${cleaning.date}-${cleaning.startTime}`}
                    cleaning={cleaning}
                    client={isAdmin ? getClientById(cleaning.clientId) : undefined}
                    helpers={helpers}
                    isAdmin={isAdmin}
                    showHistoryBadge={!isAdmin && helperView === "history"}
                    formatDateHeading={formatDateHeading}
                    onDelete={deleteCleaning}
                  />
                ))}
              </div>
            </section>
          )
        )}
      </div>
    );
  };

  const firstSummaryLabel = isAdmin
    ? "Appointments"
    : helperView === "upcoming"
      ? "Upcoming"
      : "Completed";

  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-[var(--charcoal)]">
          {isAdmin
            ? selectedMonthLabel
            : "My Cleanings"}
        </h1>

        {isAdmin && (
          <Link
            to="/cleanings/new"
            className="flex items-center gap-2 rounded-xl bg-[var(--blue-dark)] px-3 py-3 text-md font-medium text-white transition hover:bg-[var(--blue)]"
          >
            New Cleaning
          </Link>
        )}
      </div>

      {isAdmin ? (
        <div className="mb-4 flex items-center justify-between rounded-2xl bg-[var(--cream)] p-3">
          <button
            type="button"
            onClick={goToPreviousMonth}
            className="flex items-center gap-1 font-medium text-[var(--blue-dark)]"
          >
            <ChevronLeft size={18} />
            Previous
          </button>

          <span className="font-semibold text-[var(--charcoal)]">
            {selectedMonthLabel}
          </span>

          <button
            type="button"
            onClick={goToNextMonth}
            className="flex items-center gap-1 font-medium text-[var(--blue-dark)]"
          >
            Next
            <ChevronRight size={18} />
          </button>
        </div>
      ) : (
        <div className="mb-4 flex rounded-xl border border-[var(--border-soft)] bg-white p-1">
          <button
            type="button"
            onClick={() =>
              setHelperView("upcoming")
            }
            aria-pressed={
              helperView === "upcoming"
            }
            className={`w-1/2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              helperView === "upcoming"
                ? "bg-[var(--blue-dark)] text-white"
                : "text-[var(--blue-dark)]"
            }`}
          >
            Upcoming
          </button>

          <button
            type="button"
            onClick={() =>
              setHelperView("history")
            }
            aria-pressed={
              helperView === "history"
            }
            className={`w-1/2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              helperView === "history"
                ? "bg-[var(--blue-dark)] text-white"
                : "text-[var(--blue-dark)]"
            }`}
          >
            History
          </button>
        </div>
      )}

      {isAdmin && (
        <div className="mb-4 flex rounded-xl border border-[var(--border-soft)] bg-white p-1">
          <button
            type="button"
            onClick={() =>
              setViewMode("calendar")
            }
            aria-pressed={
              viewMode === "calendar"
            }
            className={`w-1/2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              viewMode === "calendar"
                ? "bg-[var(--blue-dark)] text-white"
                : "text-[var(--blue-dark)]"
            }`}
          >
            Calendar
          </button>

          <button
            type="button"
            onClick={() =>
              setViewMode("list")
            }
            aria-pressed={
              viewMode === "list"
            }
            className={`w-1/2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              viewMode === "list"
                ? "bg-[var(--blue-dark)] text-white"
                : "text-[var(--blue-dark)]"
            }`}
          >
            List
          </button>
        </div>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-[var(--blue-dark)]">
            {firstSummaryLabel}
          </p>

          <p className="mt-1 text-2xl font-bold text-[var(--charcoal)]">
            {totalAppointments}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-[var(--blue-dark)]">
            Estimated Hours
          </p>

          <p className="mt-1 text-2xl font-bold text-[var(--charcoal)]">
            {totalEstimatedHours}
          </p>
        </div>
      </div>

      {isAdmin && viewMode === "calendar" ? (
        <CleaningCalendar
          year={selectedMonth.year}
          month={selectedMonth.month}
          cleanings={monthCleanings}
          clients={clients}
          isAdmin
          onEdit={(firestoreId) =>
            navigate(
              `/cleanings/${firestoreId}/edit`
            )
          }
        />
      ) : (
        renderCleaningList()
      )}
    </div>
  );
}

export default Cleanings;