import type { Client } from "../../types/client";
import { formatCurrency } from "../../utils/financeDisplay";

type AnnualRevenueEstimateProps = {
  annualEstimate: number;
  recurringAnnualClients: readonly { client: Client; estimate: number }[];
  unestimatedActiveClients: number;
};

/** Reference-rate projection; never a record of money received. */
export default function AnnualRevenueEstimateSection({
  annualEstimate,
  recurringAnnualClients,
  unestimatedActiveClients,
}: AnnualRevenueEstimateProps) {
  return (
      <details className="rounded-2xl border border-[var(--border-soft)] bg-white p-4 shadow-sm">
        <summary className="cursor-pointer text-sm font-semibold text-[var(--blue-dark)]">
          Annual Revenue Estimate (26 Biweekly Payments)
        </summary>
        <div className="mt-4 space-y-3">
          <p className="text-2xl font-bold tabular-nums text-[var(--charcoal)]">
            {formatCurrency(annualEstimate)}
            <span className="ml-2 text-sm font-normal text-[var(--muted)]">
              estimated per year
            </span>
          </p>
          <p className="text-sm leading-relaxed text-[var(--muted)]">
            Based on today's rates for active clients, not payments received.
            Every-14-day clients use 26 payments in a typical year, not
            two payments every month (24). This section does not change
            when you select a different month or year above.
          </p>
          <p className="text-xs leading-relaxed text-[var(--muted)]">
            Before helper costs and taxes. If a client's saved rate already
            represents your share, it is used as saved and not reduced again.
          </p>
          {recurringAnnualClients.length > 0 && (
            <div className="divide-y divide-[var(--border-soft)]">
              {recurringAnnualClients.map(({ client, estimate }) => (
                <div
                  key={client.firestoreId}
                  className="flex items-start justify-between gap-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[var(--charcoal)]">
                      {client.name}
                    </p>
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      {client.billingType === "Biweekly"
                        ? `${formatCurrency(client.biweeklyRate)} × 26 payments`
                        : client.billingType === "Fixed Monthly"
                          ? `${formatCurrency(client.monthlyRate)} × 12 months`
                          : `Per cleaning · ${client.frequency}`}
                    </p>
                  </div>
                  <span className="shrink-0 font-semibold tabular-nums text-[var(--charcoal)]">
                    {formatCurrency(estimate)}
                  </span>
                </div>
              ))}
            </div>
          )}
          {unestimatedActiveClients > 0 && (
            <p className="text-xs text-amber-800">
              {unestimatedActiveClients} active client(s) excluded because
              their schedule is As Needed or a recurring rate is missing.
            </p>
          )}
          <p className="text-xs text-[var(--muted)]">
            This is a recurring-rate estimate for a typical 12-month span.
            Actual calendar-year payment counts, cancellations, extra work
            and costs can change the result.
          </p>
        </div>
      </details>
  );
}
