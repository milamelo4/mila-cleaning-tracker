import { formatCurrency } from "../../utils/financeDisplay";

export default function MoneyReceivedSection({
  netPaidIncome,
}: {
  netPaidIncome: number;
}) {
  return (
      <section aria-labelledby="net-earned-heading" className="space-y-2">
        <div className="rounded-2xl bg-[var(--blue-dark)] px-5 py-4 text-white shadow-sm sm:px-6 sm:py-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 id="net-earned-heading" className="text-base font-semibold">
                Money Received (Recorded)
              </h2>
              <p className="mt-1 text-xs text-white/80">
                Payments you marked paid, minus helper costs
              </p>
            </div>
            <p className="text-3xl font-extrabold tracking-tight tabular-nums sm:text-4xl">
              {formatCurrency(netPaidIncome)}
            </p>
          </div>
        </div>
        <p className="px-1 text-xs text-[var(--muted)]">
          Uses the dates you saved as paid. Not checked against your bank deposits.
        </p>
      </section>
  );
}
