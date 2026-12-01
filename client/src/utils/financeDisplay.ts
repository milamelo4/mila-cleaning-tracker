import type { Payment } from "../types/payment";

export const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);

export const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00`));

export const formatHours = (hours: number) =>
  `${Number(hours.toFixed(2))} hrs`;

export const getPaymentReferenceDate = (payment: Payment) => {
  if (
    payment.billingType === "Biweekly" &&
    payment.periodEnd
  ) {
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
    return `Biweekly period ${formatDate(
      payment.periodStart
    )}  -  ${formatDate(payment.periodEnd)}`;
  }

  if (payment.cleaningDate) {
    return `Cleaning on ${formatDate(
      payment.cleaningDate
    )}`;
  }

  return "Payment date unavailable";
};

