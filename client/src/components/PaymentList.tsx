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

  const months = [
    {
      value: "01",
      label: "January",
    },
    {
      value: "02",
      label: "February",
    },
    {
      value: "03",
      label: "March",
    },
    {
      value: "04",
      label: "April",
    },
    {
      value: "05",
      label: "May",
    },
    {
      value: "06",
      label: "June",
    },
    {
      value: "07",
      label: "July",
    },
    {
      value: "08",
      label: "August",
    },
    {
      value: "09",
      label: "September",
    },
    {
      value: "10",
      label: "October",
    },
    {
      value: "11",
      label: "November",
    },
    {
      value: "12",
      label: "December",
    },
  ];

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
      <section>
        <div className="mb-4">
          <h2 className="text-xl font-bold text-[var(--charcoal)]">
            Payment History
          </h2>

          <p className="mt-1 text-sm text-[var(--muted)]">
            Choose a month to review its payments and summary.
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="paymentYear"
                className="mb-2 block text-sm font-medium text-[var(--charcoal)]"
              >
                Year
              </label>

              <select
                id="paymentYear"
                value={selectedYear}
                onChange={(event) => setSelectedYear(event.target.value)}
                className="w-full rounded-xl border border-[var(--border-soft)] bg-white px-4 py-3"
              >
                {availableYears.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="paymentMonth"
                className="mb-2 block text-sm font-medium text-[var(--charcoal)]"
              >
                Month
              </label>

              <select
                id="paymentMonth"
                value={selectedMonth}
                onChange={(event) => setSelectedMonth(event.target.value)}
                className="w-full rounded-xl border border-[var(--border-soft)] bg-white px-4 py-3"
              >
                {months.map((month) => (
                  <option key={month.value} value={month.value}>
                    {month.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="paymentClientSearch"
                className="mb-2 block text-sm font-medium text-[var(--charcoal)]"
              >
                Search client
              </label>

              <input
                id="paymentClientSearch"
                type="search"
                value={clientSearch}
                placeholder="Enter client name"
                onChange={(event) => setClientSearch(event.target.value)}
                className="w-full rounded-xl border border-[var(--border-soft)] bg-white px-4 py-3"
              />
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--cream)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xl font-bold text-[var(--charcoal)]">
              {formatMonthHeading(selectedYear, selectedMonth)}
            </h3>

            <p className="text-sm text-[var(--muted)]">
              {selectedMonthPayments.length}{" "}
              {selectedMonthPayments.length === 1 ? "payment" : "payments"}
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
