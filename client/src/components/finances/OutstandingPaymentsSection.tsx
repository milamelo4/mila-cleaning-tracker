import { Link } from "react-router-dom";
import type { Payment } from "../../types/payment";
import {
  formatCurrency,
  getPaymentDateLabel,
  getPaymentReferenceDate,
} from "../../utils/financeDisplay";

type OutstandingPaymentsSectionProps = {
  unpaidPayments: readonly Payment[];
};

export default function OutstandingPaymentsSection({
  unpaidPayments,
}: OutstandingPaymentsSectionProps) {
  return (
      <section>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[var(--charcoal)]">
              Outstanding Payments
            </h2>

            <p className="mt-1 text-sm text-[var(--muted)]">
              Clients who still owe you money.
            </p>
          </div>

          <Link
            to="/payments"
            className="shrink-0 text-sm font-semibold text-[var(--blue-dark)] hover:underline"
          >
            View Payments
          </Link>
        </div>

        {unpaidPayments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-soft)] bg-white p-8 text-center">
            <p className="font-semibold text-[var(--charcoal)]">
              No unpaid payments for this period.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[var(--border-soft)] bg-white shadow-sm">
            {unpaidPayments.map((payment, index) => (
              <div
                key={
                  payment.firestoreId ??
                  `${payment.clientId}-${getPaymentReferenceDate(payment)}-${index}`
                }
                className={`flex items-center justify-between gap-4 p-4 ${
                  index !== unpaidPayments.length - 1
                    ? "border-b border-[var(--border-soft)]"
                    : ""
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[var(--charcoal)]">
                    {payment.clientName}
                  </p>

                  <p className="mt-1 text-sm text-[var(--muted)]">
                    {getPaymentDateLabel(payment)}
                  </p>
                </div>

                <p className="shrink-0 font-bold text-[var(--charcoal)]">
                  {formatCurrency(payment.amountCharged)}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
  );
}
