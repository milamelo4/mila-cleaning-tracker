import { reconcilePaidWork } from "../../utils/paidWorkReconciliation";
import { formatCurrency, formatDate } from "../../utils/financeDisplay";

type PaidWorkReconciliationSectionProps = {
  reconciliation: ReturnType<typeof reconcilePaidWork>;
};

/** Read-only explanation of payment timing and estimated work values. */
export default function PaidWorkReconciliationSection({
  reconciliation,
}: PaidWorkReconciliationSectionProps) {
  return (
      <section aria-labelledby="paid-work-reconciliation-heading">
        <details className="rounded-2xl border border-[var(--border-soft)] bg-white p-4 shadow-sm sm:p-5">
          <summary id="paid-work-reconciliation-heading" className="cursor-pointer text-sm font-semibold text-[var(--blue-dark)]">
            Why the two amounts differ (optional details)
          </summary>
          <p className="mt-4 font-bold tabular-nums text-[var(--blue-dark)]">
              {formatCurrency(reconciliation.difference)}
              <span className="ml-1 text-xs font-normal text-[var(--muted)]">difference</span>
            </p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Money Received uses payment dates. Work Done uses cleaning dates.
            A client may pay you in a different month than the one you worked.
            These amounts do not need to match.
          </p>
          <div className="mt-4 space-y-4 rounded-xl bg-[var(--cream)] p-4 text-sm">
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <span className="font-medium">Paid in this period for earlier work</span>
                <span className="shrink-0 font-semibold tabular-nums">
                  +{formatCurrency(reconciliation.earlierPaid)}
                </span>
              </div>
              {reconciliation.earlierPaidByClient.length > 0 && (
                <div className="ml-2 space-y-1 border-l border-[var(--border-soft)] pl-3">
                  {reconciliation.earlierPaidByClient.map((client) => (
                    <div
                      key={client.clientId}
                      className="flex items-start justify-between gap-3 text-[var(--charcoal)]"
                    >
                      <span className="min-w-0">{client.clientName}</span>
                      <span className="shrink-0 tabular-nums">
                        +{formatCurrency(client.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <span className="font-medium">Work in this period not paid in this period</span>
                <span className="shrink-0 font-semibold tabular-nums">
                  -{formatCurrency(reconciliation.notPaidWork)}
                </span>
              </div>
              {reconciliation.notPaidWorkByClient.length > 0 && (
                <div className="ml-2 space-y-1 border-l border-[var(--border-soft)] pl-3">
                  {reconciliation.notPaidWorkByClient.map((client) => (
                    <div
                      key={client.clientId}
                      className="flex items-start justify-between gap-3 text-[var(--charcoal)]"
                    >
                      <span className="min-w-0">{client.clientName}</span>
                      <span className="shrink-0 tabular-nums">
                        -{formatCurrency(client.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {(reconciliation.remaining !== 0 ||
              reconciliation.unknownPaid !== 0 ||
              reconciliation.mixedPaid !== 0 ||
              reconciliation.laterPaid !== 0 ||
              reconciliation.withoutInvoiceCount > 0 ||
              reconciliation.ambiguousWorkCount > 0) && (
              <div className="flex items-start justify-between gap-3 border-t border-[var(--border-soft)] pt-3">
                <span>Other differences / records needing review</span>
                <span className="shrink-0 font-semibold tabular-nums">
                  {formatCurrency(reconciliation.remaining)}
                </span>
              </div>
            )}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-[var(--muted)]">
            The amounts above explain timing using linked cleaning records where possible.
            Work values can be estimates, and changes to pricing or missing invoice
            links can leave differences. This is not a bank reconciliation.
          </p>
          {(reconciliation.unknownPaid > 0 ||
            reconciliation.mixedPaid > 0 ||
            reconciliation.laterPaid > 0 ||
            reconciliation.withoutInvoiceCount > 0 ||
            reconciliation.ambiguousWorkCount > 0) && (
            <p className="mt-2 text-sm text-amber-800" role="status">
              Some amounts cannot be fully matched to cleaning dates.
              Open the payment breakdown below to see which records need review.
            </p>
          )}
          <details className="mt-4 border-t border-[var(--border-soft)] pt-3">
            <summary className="cursor-pointer text-sm font-semibold text-[var(--blue-dark)]">
              See payments and the work they cover
            </summary>
            {reconciliation.rows.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--muted)]">
                No payments marked paid in this period.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-[var(--border-soft)]">
                {reconciliation.rows.map((row) => (
                  <div key={row.id} className="flex items-start justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-[var(--charcoal)]">
                        {row.clientName}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--muted)]">
                        Paid {formatDate(row.paidDate)} · {
                          row.timing === "earlier"
                            ? "Earlier work"
                            : row.timing === "current"
                              ? "Work in selected period"
                              : row.timing === "mixed"
                                ? "Work spans periods"
                                : row.timing === "later"
                                  ? "Later work"
                                  : "Work dates need review"
                        }
                      </p>
                      <p className="mt-1 text-xs text-[var(--muted)]">
                        {row.workDates.length > 0
                          ? "Cleanings: " + row.workDates.map(formatDate).join(", ")
                          : row.periodStart && row.periodEnd
                            ? "Billing period: " + formatDate(row.periodStart) +
                              " – " + formatDate(row.periodEnd)
                            : "No verified cleaning dates"}
                      </p>
                      {row.mixedAllocation && (
                        <p className="mt-1 text-xs text-[var(--muted)]">
                          Allocated by cleaning rate: {formatCurrency(row.mixedAllocation.earlier)}
                          {" earlier + "}{formatCurrency(row.mixedAllocation.current)}
                          {" in period"}
                          {row.mixedAllocation.later > 0 &&
                            ` + ${formatCurrency(row.mixedAllocation.later)} later`}
                          {". Estimates based on configured reference prices."}
                        </p>
                      )}
                      {row.source === "billing-period" && (
                        <p className="mt-1 text-xs text-amber-800">
                          Based on invoice period only; cleaning dates not linked
                        </p>
                      )}
                    </div>
                    <p className="shrink-0 font-semibold tabular-nums text-[var(--charcoal)]">
                      {formatCurrency(row.net)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </details>
        </details>
      </section>
  );
}
