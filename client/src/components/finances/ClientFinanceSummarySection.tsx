import { formatCurrency, formatHours } from "../../utils/financeDisplay";

export type ClientFinanceSummary = {
  clientId: string;
  clientName: string;
  gross: number;
  helperPayout: number;
  net: number;
  hours: number;
};

type ClientFinanceSummarySectionProps = {
  clientSummaries: readonly ClientFinanceSummary[];
};

export default function ClientFinanceSummarySection({
  clientSummaries,
}: ClientFinanceSummarySectionProps) {
  return (
      <section>
        <div className="mb-4">
          <h2 className="text-xl font-bold text-[var(--charcoal)]">
            By Client
          </h2>

          <p className="mt-1 text-sm text-[var(--muted)]">
            See which clients are giving you the best return for your time.
          </p>
        </div>

        {clientSummaries.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-soft)] bg-white p-8 text-center">
            <p className="font-semibold text-[var(--charcoal)]">
              No payment records for this period.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {clientSummaries.map((summary) => {
              const hourlyRate =
                summary.hours > 0 ? summary.net / summary.hours : 0;

              return (
                <div
                  key={summary.clientId}
                  className="rounded-2xl border border-[var(--border-soft)] bg-white p-5 shadow-sm"
                >
                  <h3 className="font-bold text-[var(--charcoal)]">
                    {summary.clientName}
                  </h3>

                  <div className="mt-4 grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-[var(--muted)]">Gross</p>

                      <p className="mt-1 font-semibold text-[var(--charcoal)]">
                        {formatCurrency(summary.gross)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-[var(--muted)]">Net Billed</p>

                      <p className="mt-1 font-semibold text-[var(--charcoal)]">
                        {formatCurrency(summary.net)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-[var(--muted)]">Hours</p>

                      <p className="mt-1 font-semibold text-[var(--charcoal)]">
                        {formatHours(summary.hours)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-[var(--muted)]">Average</p>

                      <p className="mt-1 font-semibold text-[var(--charcoal)]">
                        {formatCurrency(hourlyRate)}/hr
                      </p>
                    </div>
                  </div>

                  {summary.helperPayout > 0 && (
                    <p className="mt-4 border-t border-[var(--border-soft)] pt-3 text-xs text-[var(--muted)]">
                      Helper payouts: {formatCurrency(summary.helperPayout)}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
  );
}
