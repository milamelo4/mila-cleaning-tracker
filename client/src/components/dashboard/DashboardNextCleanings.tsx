import { ArrowRight, CalendarDays } from "lucide-react";
import { Link } from "react-router-dom";

import type { Cleaning } from "../../types/cleaning";
import type { Client } from "../../types/client";
import { addCleaningToCalendar } from "../../utils/calendar";

type DashboardNextCleaningsProps = {
  cleanings: Cleaning[];
  clients: Client[];
};

const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(`${date}T00:00:00`));

export default function DashboardNextCleanings({
  cleanings,
  clients,
}: DashboardNextCleaningsProps) {
  const getClientById = (clientId: string) =>
    clients.find((client) => client.firestoreId === clientId);

  return (
    <section>
      <div className="mb-4 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[var(--charcoal)]">
            Next Cleanings
          </h2>

          <p className="mt-1 text-sm text-[var(--muted)]">
            Your next five scheduled appointments.
          </p>
        </div>

        <Link
          to="/cleanings"
          className="flex shrink-0 items-center gap-1 text-sm font-semibold text-[var(--blue-dark)] hover:underline"
        >
          View all
          <ArrowRight size={16} />
        </Link>
      </div>

      {cleanings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-soft)] bg-white p-8 text-center">
          <p className="font-semibold text-[var(--charcoal)]">
            No upcoming cleanings are scheduled.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {cleanings.map((cleaning) => {
            const client = getClientById(cleaning.clientId);

            return (
              <div
                key={
                  cleaning.firestoreId ??
                  `${cleaning.clientId}-${cleaning.date}-${cleaning.startTime}`
                }
                className="rounded-2xl border border-[var(--border-soft)] bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-[var(--charcoal)]">
                      {client?.name ??
                        cleaning.clientName ??
                        "Client unavailable"}
                    </p>

                    <button
                      type="button"
                      onClick={() =>
                        addCleaningToCalendar({
                          clientName:
                            client?.name ?? cleaning.clientName ?? "Cleaning",
                          date: cleaning.date,
                          startTime: cleaning.startTime,
                          estimatedHours: cleaning.estimatedHours,
                          address: cleaning.clientAddress ?? "",
                          notes: cleaning.clientNotes ?? cleaning.notes ?? "",
                          eventId:
                            cleaning.firestoreId ??
                            `${cleaning.clientId}-${cleaning.date}-${cleaning.startTime}`,
                        })
                      }
                      className="mt-1 flex items-center gap-1 text-left text-sm font-medium text-[var(--blue-dark)] hover:underline"
                      aria-label={`Add ${
                        client?.name ?? cleaning.clientName ?? "cleaning"
                      } on ${formatDate(cleaning.date)} at ${
                        cleaning.startTime
                      } to calendar`}
                    >
                      <CalendarDays size={14} />
                      <span>
                        {formatDate(cleaning.date)} at {cleaning.startTime}
                      </span>
                    </button>
                  </div>

                  <span className="rounded-full bg-[var(--cream)] px-3 py-1 text-xs font-semibold text-[var(--blue-dark)]">
                    {cleaning.estimatedHours}{" "}
                    {cleaning.estimatedHours === 1 ? "hour" : "hours"}
                  </span>
                </div>

                <p className="mt-3 text-sm text-[var(--muted)]">
                  {cleaning.assignedHelpers.length > 0
                    ? `${cleaning.assignedHelpers.length} helper assigned`
                    : "No helper assigned"}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
