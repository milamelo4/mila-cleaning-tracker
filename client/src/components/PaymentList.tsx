import { useContext, useState } from "react";

import { PaymentContext } from "../context/PaymentContext";
import type { Payment } from "../types/payment";

import { calculateNetEarnings } from "../utils/paymentCalculations";
import {
  formatCurrency,
  formatMonthHeading,
  getPaymentReferenceDate,
} from "../utils/paymentDisplay";
import PaymentCard from "./PaymentCard";
import PaymentFilters from "./payments/PaymentFilters";
import PaymentMonthSummary from "./payments/PaymentMonthSummary";

function PaymentList() {
  const paymentContext = useContext(PaymentContext);

  const now = new Date();

  const currentYear = String(now.getFullYear());

  const currentMonth = String(now.getMonth() + 1).padStart(2, "0");

  const [editingPaymentId, setEditingPaymentId] = useState<string | null>(null);

  const [editedPayment, setEditedPayment] = useState<Payment | null>(null);

  const [selectedYear, setSelectedYear] = useState(currentYear);

  const [selectedMonth, setSelectedMonth] = useState(currentMonth);

  const [clientSearch, setClientSearch] = useState("");

  if (!paymentContext) {
    throw new Error("PaymentContext not found");
  }

  const { payments, updatePayment, deletePayment } = paymentContext;

  const availableYears = Array.from(
    new Set([
      currentYear,

      ...payments
        .map((payment) => getPaymentReferenceDate(payment).slice(0, 4))
        .filter((year) => /^\d{4}$/.test(year)),
    ]),
  ).sort((a, b) => Number(b) - Number(a));

  const handleStartEditing = (payment: Payment) => {
    setEditingPaymentId(payment.firestoreId ?? null);

    setEditedPayment({
      ...payment,
    });
  };

  const handleSaveEditing = async () => {
    if (!editedPayment) {
      return;
    }

    await updatePayment(editedPayment);

    setEditingPaymentId(null);

    setEditedPayment(null);
  };

  const handleCancelEditing = () => {
    setEditingPaymentId(null);

    setEditedPayment(null);
  };

  const handleDelete = async (firestoreId?: string) => {
    if (!firestoreId) {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this payment?",
    );

    if (!confirmed) {
      return;
    }

    await deletePayment(firestoreId);
  };

  const searchTerm = clientSearch.trim().toLowerCase();

  const matchesClientSearch = (payment: Payment) =>
    payment.clientName.toLowerCase().includes(searchTerm);

  const selectedMonthPayments = payments.filter((payment) => {
    const referenceDate = getPaymentReferenceDate(payment);

    const paymentYear = referenceDate.slice(0, 4);

    const paymentMonth = referenceDate.slice(5, 7);

    return (
      paymentYear === selectedYear &&
      paymentMonth === selectedMonth &&
      matchesClientSearch(payment)
    );
  });

  const monthTotals = selectedMonthPayments.reduce(
    (totals, payment) => {
      totals.charged += payment.amountCharged;

      totals.helper += payment.helperPayout;

      totals.net += calculateNetEarnings(
        payment.amountCharged,
        payment.helperPayout,
      );

      if (payment.paid) {
        totals.paid += payment.amountCharged;
      } else {
        totals.unpaid += payment.amountCharged;
      }

      return totals;
    },
    {
      charged: 0,
      helper: 0,
      net: 0,
      paid: 0,
      unpaid: 0,
    },
  );

  const outstandingPayments = payments
    .filter((payment) => !payment.paid && matchesClientSearch(payment))
    .sort((a, b) =>
      getPaymentReferenceDate(a).localeCompare(getPaymentReferenceDate(b)),
    );

  const paymentHistory = [...selectedMonthPayments].sort((a, b) => {
    const dateComparison = getPaymentReferenceDate(b).localeCompare(
      getPaymentReferenceDate(a),
    );

    if (dateComparison !== 0) {
      return dateComparison;
    }

    return a.clientName.localeCompare(b.clientName);
  });

  const outstandingTotal = outstandingPayments.reduce(
    (total, payment) => total + payment.amountCharged,
    0,
  );

  return (
    <div className="mt-6 space-y-8">
      <PaymentFilters
        selectedYear={selectedYear}
        selectedMonth={selectedMonth}
        clientSearch={clientSearch}
        availableYears={availableYears}
        onYearChange={setSelectedYear}
        onMonthChange={setSelectedMonth}
        onClientSearchChange={setClientSearch}
      />

      <PaymentMonthSummary
        selectedYear={selectedYear}
        selectedMonth={selectedMonth}
        paymentCount={selectedMonthPayments.length}
        totals={monthTotals}
      />

      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold text-[var(--charcoal)]">
              Outstanding Payments
            </h3>

            <p className="mt-1 text-sm text-[var(--muted)]">
              All unpaid payments, oldest first.
            </p>
          </div>

          {outstandingPayments.length > 0 && (
            <div className="text-right">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                Total owed
              </p>

              <p className="text-lg font-bold text-amber-700">
                {formatCurrency(outstandingTotal)}
              </p>
            </div>
          )}
        </div>

        {outstandingPayments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-soft)] bg-white p-6 text-center">
            <p className="font-semibold text-[var(--charcoal)]">
              No outstanding payments.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {outstandingPayments.map((payment) => (
              <PaymentCard
                key={payment.firestoreId ?? `${payment.clientId}-${getPaymentReferenceDate(payment)}`}
                payment={payment}
                isEditing={editingPaymentId === payment.firestoreId && editedPayment !== null}
                editedPayment={editedPayment}
                onChange={setEditedPayment}
                onSave={handleSaveEditing}
                onCancel={handleCancelEditing}
                onStartEditing={handleStartEditing}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold text-[var(--charcoal)]">
              Payment History
            </h3>

            <p className="mt-1 text-sm text-[var(--muted)]">
              Payments from {formatMonthHeading(selectedYear, selectedMonth)},
              newest first.
            </p>
          </div>

          <p className="text-sm text-[var(--muted)]">
            {paymentHistory.length}{" "}
            {paymentHistory.length === 1 ? "payment" : "payments"}
          </p>
        </div>

        {paymentHistory.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-soft)] bg-white p-6 text-center">
            <p className="font-semibold text-[var(--charcoal)]">
              No payments for this month.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {paymentHistory.map((payment) => (
              <PaymentCard
                key={payment.firestoreId ?? `${payment.clientId}-${getPaymentReferenceDate(payment)}`}
                payment={payment}
                isEditing={editingPaymentId === payment.firestoreId && editedPayment !== null}
                editedPayment={editedPayment}
                onChange={setEditedPayment}
                onSave={handleSaveEditing}
                onCancel={handleCancelEditing}
                onStartEditing={handleStartEditing}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default PaymentList;
