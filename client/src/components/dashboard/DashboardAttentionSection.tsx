import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

type DashboardAttentionSectionProps = {
  unpaidCount: number;
  unpaidBalance: number;
};

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);

export default function DashboardAttentionSection({
  unpaidCount,
  unpaidBalance,
}: DashboardAttentionSectionProps) {
  if (unpaidCount === 0) {
    return null;
  }

  return (
    <section>
      <div className="mb-4">
        <h2 className="text-xl font-bold text-[var(--charcoal)]">
          Needs Attention
        </h2>
      </div>

      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-amber-800">
              Unpaid Client Balance
            </p>

            <p className="mt-2 text-3xl font-bold text-amber-900">
              {formatCurrency(unpaidBalance)}
            </p>

            <p className="mt-1 text-sm text-amber-800">
              {unpaidCount}{" "}
              {unpaidCount === 1 ? "payment is" : "payments are"} still unpaid.
            </p>
          </div>

          <Link
            to="/payments"
            className="flex items-center gap-2 rounded-xl border border-amber-300 bg-white px-4 py-2 text-sm font-semibold text-amber-900"
          >
            Review payments
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}
