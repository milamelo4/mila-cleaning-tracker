import { calculateWorkedEarnings } from "../../utils/workedEarnings";
import { formatCurrency, formatDate } from "../../utils/financeDisplay";

type WorkedValueSectionProps = {
  workedReport: ReturnType<typeof calculateWorkedEarnings>;
};

/** Read-only estimated work value, separate from recorded money received. */
export default function WorkedValueSection({ workedReport }: WorkedValueSectionProps) {
  return (
      <section aria-labelledby="worked-earnings-heading">
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="worked-earnings-heading" className="text-lg font-bold text-[var(--charcoal)]">
                Work Done (Estimated Value)
              </h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {workedReport.completedCount} completed cleanings in this period
              </p>
            </div>
            <p className="text-2xl font-bold tabular-nums text-[var(--blue-dark)]">
              {formatCurrency(workedReport.totalNet)}
            </p>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-[var(--muted)]">
            An estimate based on the cleanings you completed, minus helper costs.
            For clients who pay every two weeks, it uses the saved price per visit.
            This is not money received or a confirmed amount owed. Past rate changes may affect it.
          </p>
          {workedReport.unconfirmedCount > 0 && (
            <p role="status" className="mt-3 text-sm font-medium text-amber-800">
              {workedReport.unconfirmedCount} past cleaning(s) are still
              marked Scheduled and are not included. Mark them Completed
              after verifying the work.
            </p>
          )}
          {workedReport.incompleteCount > 0 && (
            <p role="status" className="mt-3 text-sm font-medium text-amber-800">
              {workedReport.incompleteCount} cleaning(s) need review because
              some prices or helper rates are missing. The total is incomplete.
            </p>
          )}
          {workedReport.completedCount > 0 && (
            <details className="mt-4 border-t border-[var(--border-soft)] pt-3">
              <summary className="cursor-pointer text-sm font-semibold text-[var(--blue-dark)]">
                View cleanings and amounts
              </summary>
              <p className="mt-3 text-xs leading-relaxed text-[var(--muted)]">
                Estimated = calculated using the configured cleaning price and
                helper rates. Recorded invoice = calculated using an existing
                invoice, whether paid or unpaid.
              </p>
              <div className="mt-3 divide-y divide-[var(--border-soft)]">
                {workedReport.entries.map((entry) => (
                  <div key={entry.id} className="flex items-start justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <p className="font-medium text-[var(--charcoal)]">
                        {entry.clientName}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--muted)]">
                        {formatDate(entry.date)}
                        {entry.source === "invoice" ? " · Recorded invoice" : " · Estimated"}
                      </p>
                      {entry.issue && (
                        <p className="mt-1 text-xs text-amber-800">
                          {entry.issue}
                        </p>
                      )}
                    </div>
                    <p className="shrink-0 font-semibold tabular-nums text-[var(--charcoal)]">
                      {entry.net === null ? "Needs review" : formatCurrency(entry.net)}
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 border-t border-[var(--border-soft)] pt-3 text-xs text-[var(--muted)]">
                <span>Work value: {formatCurrency(workedReport.totalGross)}</span>
                <span>Helper costs: {formatCurrency(workedReport.totalHelperCost)}</span>
              </div>
            </details>
          )}
        </div>
      </section>
  );
}
