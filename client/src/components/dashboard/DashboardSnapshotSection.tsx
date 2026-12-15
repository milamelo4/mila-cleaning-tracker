import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Users,
  type LucideIcon,
} from "lucide-react";

type MetricCardProps = {
  label: string;
  value: string;
  note?: string;
  icon: LucideIcon;
};

type DashboardSnapshotSectionProps = {
  activeClients: number;
  appointments: number;
  completed: number;
  upcoming: number;
};

function MetricCard({ label, value, note, icon: Icon }: MetricCardProps) {
  return (
    <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--blue-dark)]">
            {label}
          </p>

          <p className="mt-2 text-xl font-bold text-[var(--charcoal)]">
            {value}
          </p>

          {note && <p className="mt-1 text-xs text-[var(--muted)]">{note}</p>}
        </div>

        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--cream)] text-[var(--blue-dark)]">
          <Icon size={16} />
        </div>
      </div>
    </div>
  );
}

export default function DashboardSnapshotSection({
  activeClients,
  appointments,
  completed,
  upcoming,
}: DashboardSnapshotSectionProps) {
  return (
    <section>
      <div className="mb-4">
        <h2 className="text-xl font-bold text-[var(--charcoal)]">
          Business Snapshot
        </h2>

        <p className="mt-1 text-sm text-[var(--muted)]">
          A quick look at your clients and schedule.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard
          label="Active Clients"
          value={String(activeClients)}
          icon={Users}
        />

        <MetricCard
          label="Appointments"
          value={String(appointments)}
          note="This month"
          icon={CalendarDays}
        />

        <MetricCard
          label="Completed"
          value={String(completed)}
          note="This month"
          icon={CheckCircle2}
        />

        <MetricCard
          label="Upcoming"
          value={String(upcoming)}
          note="Scheduled"
          icon={Clock}
        />
      </div>
    </section>
  );
}
