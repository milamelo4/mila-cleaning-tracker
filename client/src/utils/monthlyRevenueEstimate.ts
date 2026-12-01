import type { Client } from "../types/client";

type RevenueInput = Pick<
  Client,
  | "billingType"
  | "frequency"
  | "pricePerCleaning"
  | "monthlyRate"
  | "biweeklyRate"
>;

export function getAverageMonthlyGross(client: RevenueInput): number {
  if (client.billingType === "Fixed Monthly") {
    return Number.isFinite(client.monthlyRate) && client.monthlyRate > 0
      ? client.monthlyRate
      : 0;
  }

  if (client.billingType === "Biweekly") {
    return Number.isFinite(client.biweeklyRate) && client.biweeklyRate > 0
      ? (client.biweeklyRate * 26) / 12
      : 0;
  }

  const price = client.pricePerCleaning;

  if (!Number.isFinite(price) || price <= 0) {
    return 0;
  }

  switch (client.frequency) {
    case "Weekly":
      return (price * 52) / 12;
    case "Twice Weekly":
      return (price * 104) / 12;
    case "Twice Monthly":
      return price * 2;
    case "Monthly":
      return price;
    case "As Needed":
      return 0;
    default:
      return 0;
  }
}

/**
 * Annualized recurring revenue at the client's currently saved billing rate.
 * Biweekly monthly average is already based on 26 cycles/year, not 24.
 * This is not an amount received in any particular calendar year.
 * Payments and helper costs are not read or modified.
 */
export function getAnnualGrossEstimate(client: RevenueInput): number {
  const monthlyAverage = getAverageMonthlyGross(client);
  return Math.round((monthlyAverage * 12 + Number.EPSILON) * 100) / 100;
}
