import type { Payment } from "../types/payment";

export const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
};

export const formatPaymentDate = (date: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return "Date unavailable";
  }

  return new Date(`${date}T00:00:00`).toLocaleDateString();
};

export const formatPeriodDate = (date: string) => {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(new Date(`${date}T00:00:00`));
};

export const formatPeriodEndDate = (date: string) => {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00`));
};

export const formatMonthHeading = (year: string, month: string) => {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(new Date(`${year}-${month}-01T00:00:00`));
};

/*
 * Per-cleaning and legacy monthly
 * payments use cleaningDate.
 *
 * Biweekly payments use periodEnd
 * as their accounting/history date.
 */
export const getPaymentReferenceDate = (payment: Payment) => {
  if (payment.billingType === "Biweekly" && payment.periodEnd) {
    return payment.periodEnd;
  }

  return payment.cleaningDate;
};

export const getPaymentDateLabel = (payment: Payment) => {
  if (
    payment.billingType === "Biweekly" &&
    payment.periodStart &&
    payment.periodEnd
  ) {
    return `${formatPeriodDate(payment.periodStart)} – ${formatPeriodEndDate(
      payment.periodEnd,
    )}`;
  }

  return formatPaymentDate(payment.cleaningDate);
};

