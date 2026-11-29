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
