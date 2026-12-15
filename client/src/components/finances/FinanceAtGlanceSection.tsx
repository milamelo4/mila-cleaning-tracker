import {
  AlertCircle,
  Banknote,
  Clock,
  DollarSign,
  ReceiptText,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { formatCurrency, formatHours } from "../../utils/financeDisplay";

type MetricCardProps = {
  label: string;
  value: string;
  note?: string;
  icon: LucideIcon;
  className?: string;
};

function MetricCard({
  label,
  value,
  note,
  icon: Icon,
  className = "",
}: MetricCardProps) {
  return (
    <div
      className={`rounded-2xl border border-[var(--border-soft)] bg-white p-4 shadow-sm ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--blue-dark)]">
            {label}
          </p>

          <p className="mt-2 text-xl font-bold text-[var(--charcoal)]">
            {value}
          </p>

          {note && (
            <p className="mt-1 text-xs text-[var(--muted)]">
              {note}
            </p>
          )}
        </div>

        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--cream)] text-[var(--blue-dark)]">
          <Icon size={16} />
        </div>
      </div>
    </div>
  );
}

type FinanceAtGlanceProps = {
  grossRevenue: number;
  helperPayouts: number;
  unpaidBalance: number;
  hoursWorked: number;
  netEarnings: number;
  cashReceived: number;
  averageHourly: number;
};

export default function FinanceAtGlanceSection({
  grossRevenue,
  helperPayouts,
  unpaidBalance,
  hoursWorked,
  netEarnings,
  cashReceived,
  averageHourly,
}: FinanceAtGlanceProps) {
  return (
    <>
      <section aria-labelledby="finance-glance-heading">
        <h2 id="finance-glance-heading" className="mb-4 text-xl font-bold text-[var(--charcoal)]">
          At a Glance
        </h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <MetricCard
            label="Gross Billed"
            value={formatCurrency(grossRevenue)}
            note="Before helper costs"
            icon={DollarSign}
          />
          <MetricCard
            label="Helper Costs"
            value={formatCurrency(helperPayouts)}
            note="Recorded payouts"
            icon={Banknote}
          />
          <MetricCard
            label="Still Unpaid"
            value={formatCurrency(unpaidBalance)}
            note="Invoices not marked paid"
            icon={AlertCircle}
          />
          <MetricCard
            label="Hours Worked"
            value={formatHours(hoursWorked)}
            note="Recorded work hours"
            icon={Clock}
          />
        </div>
      </section>

      {/* Less-used performance metrics are still accessible on demand. */}
      <details className="rounded-2xl border border-[var(--border-soft)] bg-white p-4 shadow-sm">
        <summary className="cursor-pointer text-sm font-semibold text-[var(--blue-dark)]">
          More financial details
        </summary>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <MetricCard
            label="Net Billed"
            value={formatCurrency(netEarnings)}
            note="Includes unpaid invoices in the billing period"
            icon={DollarSign}
          />
          <MetricCard
            label="Payments Marked Paid"
            value={formatCurrency(cashReceived)}
            note="By paid date; before helper costs"
            icon={ReceiptText}
          />
          <MetricCard
            label="Average Earned / Hour"
            value={`${formatCurrency(averageHourly)}/hr`}
            note="Net billed divided by recorded work hours"
            icon={TrendingUp}
          />
        </div>
      </details>
    </>
  );
}
