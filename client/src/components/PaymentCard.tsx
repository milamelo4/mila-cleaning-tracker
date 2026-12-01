import type { Payment } from "../types/payment";
import {
  calculateHourlyRate,
  calculateNetEarnings,
} from "../utils/paymentCalculations";
import {
  formatCurrency,
  getPaymentDateLabel,
  getPaymentReferenceDate,
} from "../utils/paymentDisplay";

type PaymentCardProps = {
  payment: Payment;
  isEditing: boolean;
  editedPayment: Payment | null;
  onChange: (payment: Payment) => void;
  onSave: () => void | Promise<void>;
  onCancel: () => void;
  onStartEditing: (payment: Payment) => void;
  onDelete: (id?: string) => void | Promise<void>;
};

function PaymentCard({
  payment,
  isEditing,
  editedPayment,
  onChange,
  onSave,
  onCancel,
  onStartEditing,
  onDelete,
}: PaymentCardProps) {
    const netEarnings = calculateNetEarnings(
      payment.amountCharged,
      payment.helperPayout,
    );

    const hourlyRate = calculateHourlyRate(
      payment.amountCharged,
      payment.helperPayout,
      payment.actualHours,
    );

    const inputKey =
      payment.firestoreId ??
      payment.cleaningId ??
      getPaymentReferenceDate(payment);

    const isBiweekly = payment.billingType === "Biweekly";

    return (
      <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-5 shadow-sm"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h4 className="font-bold text-[var(--charcoal)]">
              {payment.clientName}
            </h4>

            {isBiweekly && (
              <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-[var(--blue-dark)]">
                Biweekly
              </p>
            )}

            <p className="mt-1 text-sm text-[var(--muted)]">
              {getPaymentDateLabel(payment)}
            </p>

            {isBiweekly && payment.includedCleaningIds && (
              <p className="mt-1 text-xs text-[var(--muted)]">
                {payment.includedCleaningIds.length}{" "}
                {payment.includedCleaningIds.length === 1
                  ? "cleaning"
                  : "cleanings"}{" "}
                included
              </p>
            )}
          </div>

          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              payment.paid
                ? "bg-green-100 text-green-700"
                : "bg-amber-100 text-amber-700"
            }`}
          >
            {payment.paid ? "Paid" : "Unpaid"}
          </span>
        </div>

        {isEditing && editedPayment && (
          <div className="mt-4 rounded-xl border border-[var(--border-soft)] p-4">
            <label
              htmlFor={`payment-amount-${inputKey}`}
              className="block text-sm font-medium text-[var(--charcoal)]"
            >
              Amount charged
            </label>

            <input
              id={`payment-amount-${inputKey}`}
              type="number"
              min="0.01"
              max="50000"
              step="0.01"
              onWheel={(event) => event.currentTarget.blur()}
              value={editedPayment.amountCharged}
              onChange={(event) =>
                onChange({
                  ...editedPayment,

                  amountCharged: Number(event.target.value),
                })
              }
              className="mt-1 w-full rounded-lg border border-[var(--border-soft)] px-3 py-2"
            />

            <label
              htmlFor={`payment-hours-${inputKey}`}
              className="mt-4 block text-sm font-medium text-[var(--charcoal)]"
            >
              {editedPayment.billingType === "Biweekly"
                ? "Total hours in period"
                : "Actual hours"}
            </label>

            <input
              id={`payment-hours-${inputKey}`}
              type="number"
              min="0.25"
              max="744"
              step="0.25"
              onWheel={(event) => event.currentTarget.blur()}
              value={editedPayment.actualHours}
              onChange={(event) =>
                onChange({
                  ...editedPayment,

                  actualHours: Number(event.target.value),
                })
              }
              className="mt-1 w-full rounded-lg border border-[var(--border-soft)] px-3 py-2"
            />

            <label
              htmlFor={`payment-helper-${inputKey}`}
              className="mt-4 block text-sm font-medium text-[var(--charcoal)]"
            >
              Helper payout
            </label>

            <input
              id={`payment-helper-${inputKey}`}
              type="number"
              min="0"
              max={editedPayment.amountCharged}
              step="0.01"
              onWheel={(event) => event.currentTarget.blur()}
              value={editedPayment.helperPayout}
              onChange={(event) =>
                onChange({
                  ...editedPayment,

                  helperPayout: Number(event.target.value),
                })
              }
              className="mt-1 w-full rounded-lg border border-[var(--border-soft)] px-3 py-2"
            />

            <label className="mt-4 flex items-center gap-2 text-sm font-medium text-[var(--charcoal)]">
              <input
                type="checkbox"
                checked={editedPayment.paid}
                onChange={(event) =>
                  onChange({
                    ...editedPayment,

                    paid: event.target.checked,

                    paidDate: event.target.checked
                      ? editedPayment.paidDate ||
                        new Date().toISOString().split("T")[0]
                      : "",
                  })
                }
              />
              Paid
            </label>

            {editedPayment.paid && (
              <>
                <label
                  htmlFor={`payment-paid-date-${inputKey}`}
                  className="mt-4 block text-sm font-medium text-[var(--charcoal)]"
                >
                  Paid date
                </label>

                <input
                  id={`payment-paid-date-${inputKey}`}
                  type="date"
                  value={editedPayment.paidDate}
                  onChange={(event) =>
                    onChange({
                      ...editedPayment,

                      paidDate: event.target.value,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--border-soft)] px-3 py-2"
                />
              </>
            )}

            <label
              htmlFor={`payment-notes-${inputKey}`}
              className="mt-4 block text-sm font-medium text-[var(--charcoal)]"
            >
              Notes
            </label>

            <textarea
              id={`payment-notes-${inputKey}`}
              value={editedPayment.notes}
              onChange={(event) =>
                onChange({
                  ...editedPayment,

                  notes: event.target.value,
                })
              }
              rows={3}
              maxLength={1000}
              className="mt-1 w-full rounded-lg border border-[var(--border-soft)] px-3 py-2"
            />

            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onSave}
                className="rounded-lg bg-[var(--charcoal)] px-4 py-2 text-sm font-semibold text-white"
              >
                Save changes
              </button>

              <button
                type="button"
                onClick={onCancel}
                className="rounded-lg border border-[var(--border-soft)] px-4 py-2 text-sm font-semibold text-[var(--charcoal)]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div>
            <p className="text-[var(--muted)]">Charged</p>

            <p className="font-semibold">
              {formatCurrency(payment.amountCharged)}
            </p>
          </div>

          <div>
            <p className="text-[var(--muted)]">Helper</p>

            <p className="font-semibold">
              {formatCurrency(payment.helperPayout)}
            </p>
          </div>

          <div>
            <p className="text-[var(--muted)]">Net earnings</p>

            <p className="font-semibold">{formatCurrency(netEarnings)}</p>
          </div>

          <div>
            <p className="text-[var(--muted)]">
              {isBiweekly ? "Effective hourly rate" : "Hourly rate"}
            </p>

            <p className="font-semibold">
              {formatCurrency(hourlyRate)}
              /hr
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onStartEditing(payment)}
            className="rounded-lg border border-[var(--border-soft)] px-4 py-2 text-sm font-semibold text-[var(--charcoal)] hover:bg-gray-50"
          >
            Edit payment
          </button>

          {!isBiweekly && (
            <button
              type="button"
              onClick={() => onDelete(payment.firestoreId)}
              className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
            >
              Delete payment
            </button>
          )}
        </div>
      </div>
    );
}

export default PaymentCard;
