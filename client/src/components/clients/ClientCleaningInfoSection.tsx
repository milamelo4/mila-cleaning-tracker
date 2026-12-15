import { Banknote, CalendarDays, Clock, TrendingUp } from "lucide-react";
import type { Client } from "../../types/client";

type ClientCleaningInfoSectionProps = {
  client: Client;
  monthlyEstimate: number;
  hourlyEstimate: number;
  formattedStartDate: string;
};

/** Read-only cleaning and reference-rate details. */
export default function ClientCleaningInfoSection({
  client,
  monthlyEstimate,
  hourlyEstimate,
  formattedStartDate,
}: ClientCleaningInfoSectionProps) {
  return (
      <section className="rounded-3xl border border-[var(--border-soft)] bg-[var(--card)] p-5 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wide text-[var(--blue-dark)]">
          Cleaning Info
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[var(--cream)] p-4">
            <Banknote
              size={20}
              className="text-[var(--blue)]"
            />

            <p className="mt-3 text-xs font-medium uppercase tracking-wide text-[var(--charcoal)]">
              Price per cleaning
            </p>

            <p className="mt-2 text-2xl font-bold text-[var(--charcoal)]">
              ${client.pricePerCleaning}
            </p>
          </div>

          <div className="rounded-2xl bg-[var(--cream)] p-4">
            <Banknote
              size={20}
              className="text-[var(--blue)]"
            />

            <p className="mt-3 text-xs font-medium uppercase tracking-wide text-[var(--charcoal)]">
              Monthly Est.
            </p>

            <p className="mt-1 text-2xl font-bold text-[var(--charcoal)]">
              $
              {monthlyEstimate.toFixed(
                2
              )}
            </p>
          </div>

          <div className="rounded-2xl bg-[var(--cream)] p-4">
            <CalendarDays
              size={20}
              className="text-[var(--blue)]"
            />

            <p className="mt-3 text-xs font-medium uppercase tracking-wide text-[var(--charcoal)]">
              Schedule
            </p>

            <p className="mt-1 font-semibold text-[var(--charcoal)]">
              {client.frequency}
            </p>
          </div>

          <div className="rounded-2xl bg-[var(--cream)] p-4">
            <Clock
              size={20}
              className="text-[var(--blue)]"
            />

            <p className="mt-3 text-xs font-medium uppercase tracking-wide text-[var(--charcoal)]">
              Hours
            </p>

            <p className="mt-1 font-semibold text-[var(--charcoal)]">
              {client.estimatedHours
                ? `${client.estimatedHours} hrs`
                : "No hours added"}
            </p>
          </div>

          <div className="rounded-2xl bg-[var(--cream)] p-4">
            <TrendingUp
              size={20}
              className="text-[var(--blue)]"
            />

            <p className="mt-3 text-xs font-medium uppercase tracking-wide text-[var(--charcoal)]">
              Hourly Est.
            </p>

            <p className="mt-1 font-semibold text-[var(--charcoal)]">
              {hourlyEstimate > 0
                ? `$${hourlyEstimate.toFixed(
                    2
                  )}/hr`
                : "No estimate"}
            </p>
          </div>

          <div className="rounded-2xl bg-[var(--cream)] p-4">
            <CalendarDays
              size={20}
              className="text-[var(--blue)]"
            />

            <p className="mt-3 text-xs font-medium uppercase tracking-wide text-[var(--charcoal)]">
              Started Working
            </p>

            <p className="mt-1 font-semibold text-[var(--charcoal)]">
              {formattedStartDate}
            </p>
          </div>
        </div>
      </section>
  );
}
