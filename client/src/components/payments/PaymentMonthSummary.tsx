import { formatCurrency, formatMonthHeading } from "../../utils/paymentDisplay";

export type PaymentMonthTotals = {
  charged: number;
  helper: number;
  net: number;
  paid: number;
  unpaid: number;
};

type PaymentMonthSummaryProps = {
  selectedYear: string;
  selectedMonth: string;
  paymentCount: number;
  totals: PaymentMonthTotals;
};

export default function PaymentMonthSummary({
  selectedYear,
  selectedMonth,
  paymentCount,
  totals: monthTotals,
}: PaymentMonthSummaryProps) {
  return (
      <section>
        <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--cream)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xl font-bold text-[var(--charcoal)]">
              {formatMonthHeading(selectedYear, selectedMonth)}
            </h3>

            <p className="text-sm text-[var(--muted)]">
              {paymentCount}{" "}
              {paymentCount === 1 ? "payment" : "payments"}
            </p>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <div className="rounded-xl bg-white p-3">
              <p className="text-xs text-[var(--muted)]">Total charged</p>

              <p className="mt-1 font-bold text-[var(--charcoal)]">
                {formatCurrency(monthTotals.charged)}
              </p>
            </div>

            <div className="rounded-xl bg-white p-3">
              <p className="text-xs text-[var(--muted)]">Helper payouts</p>

              <p className="mt-1 font-bold text-[var(--charcoal)]">
                {formatCurrency(monthTotals.helper)}
              </p>
            </div>

            <div className="rounded-xl bg-white p-3">
              <p className="text-xs text-[var(--muted)]">Net earnings</p>

              <p className="mt-1 font-bold text-[var(--charcoal)]">
                {formatCurrency(monthTotals.net)}
              </p>
            </div>

            <div className="rounded-xl bg-white p-3">
              <p className="text-xs text-[var(--muted)]">Paid</p>

              <p className="mt-1 font-bold text-green-700">
                {formatCurrency(monthTotals.paid)}
              </p>
            </div>

            <div className="rounded-xl bg-white p-3">
              <p className="text-xs text-[var(--muted)]">Unpaid</p>

              <p className="mt-1 font-bold text-amber-700">
                {formatCurrency(monthTotals.unpaid)}
              </p>
            </div>
          </div>
        </div>
      </section>
  );
}
