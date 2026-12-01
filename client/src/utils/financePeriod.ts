export type FinancePeriod =
  | "this-month"
  | "last-month"
  | "this-year"
  | "last-year"
  | "custom-month";

const monthPrefix = (year: number, month: number) =>
  `${year}-${String(month).padStart(2, "0")}`;

/**
 * Matches a reporting date to a selected calendar period.
 * The caller chooses which date to report:
 *   paidDate for paid income, periodEnd/cleaningDate for billing.
 * No payment records or billing periods are changed.
 */
export function matchesFinancePeriod(
  date: string,
  period: FinancePeriod,
  today: Date,
  selectedYear: number,
  selectedMonth: number,
): boolean {
  if (!date) {
    return false;
  }

  if (period === "custom-month") {
    return Number.isInteger(selectedYear) &&
      Number.isInteger(selectedMonth) &&
      selectedMonth >= 1 &&
      selectedMonth <= 12 &&
      date.startsWith(monthPrefix(selectedYear, selectedMonth));
  }

  const currentYear = today.getFullYear();

  if (period === "this-month") {
    return date.startsWith(monthPrefix(currentYear, today.getMonth() + 1));
  }

  if (period === "last-month") {
    const previousMonth = new Date(currentYear, today.getMonth() - 1, 1);
    return date.startsWith(
      monthPrefix(previousMonth.getFullYear(), previousMonth.getMonth() + 1),
    );
  }

  if (period === "this-year") {
    return date.startsWith(`${currentYear}-`);
  }

  return date.startsWith(`${currentYear - 1}-`);
}
