import { formatCurrency } from "../../utils/financeDisplay";

type FinanceOutlookSectionProps = {
  netEarnings: number;
  remainingScheduledNet: number;
  expectedNet: number;
  hasRemainingScheduledCleanings: boolean;
};

export default function FinanceOutlookSection({
  netEarnings,
  remainingScheduledNet,
  expectedNet,
  hasRemainingScheduledCleanings,
}: FinanceOutlookSectionProps) {
  return (
      <section>
        <div className="mb-4">
          <h2 className="text-xl font-bold text-[var(--charcoal)]">
            Selected Period Outlook
          </h2>

          <p className="mt-1 text-sm text-[var(--muted)]">
            Net billed plus future scheduled estimates. Not money received.
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-5 shadow-sm">
          <div className="grid gap-5 sm:grid-cols-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                Net Billed So Far
              </p>

              <p className="mt-2 text-2xl font-bold text-[var(--charcoal)]">
                {formatCurrency(netEarnings)}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                Remaining Scheduled
              </p>

              <p className="mt-2 text-2xl font-bold text-[var(--charcoal)]">
                {formatCurrency(remainingScheduledNet)}
              </p>

              <p className="mt-1 text-xs text-[var(--muted)]">Estimated net</p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--blue-dark)]">
                Expected Net Billed
              </p>

              <p className="mt-2 text-2xl font-bold text-[var(--blue-dark)]">
                {formatCurrency(expectedNet)}
              </p>
            </div>
          </div>

          {hasRemainingScheduledCleanings && (
            <p className="mt-4 border-t border-[var(--border-soft)] pt-4 text-xs text-[var(--muted)]">
              Future helper payouts use configured percentages, with 50% as the default.
            </p>
          )}
        </div>
      </section>
  );
}
