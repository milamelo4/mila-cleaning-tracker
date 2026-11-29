export const calculateNetEarnings = (
  amountCharged: number,
  helperPayout: number,
) => {
  return Math.max(amountCharged - helperPayout, 0);
};

export const calculateHourlyRate = (
  amountCharged: number,
  helperPayout: number,
  actualHours: number,
) => {
  if (actualHours <= 0) {
    return 0;
  }

  const netEarnings = calculateNetEarnings(
    amountCharged,
    helperPayout,
  );

  return netEarnings / actualHours;
};

export const getDefaultHelperPayout = (
  amountCharged: number,
  hasHelper: boolean,
) => {
  return hasHelper ? amountCharged / 2 : 0;
};

export type HelperPayoutRate = {
  uid: string;
  payoutPercentage?: number;
};

export function calculateCleaningHelperPayout(
  referencePrice: number,
  assignedHelperIds: readonly string[],
  helpers: readonly HelperPayoutRate[],
): number {
  const uniqueHelperIds = new Set(assignedHelperIds);

  if (uniqueHelperIds.size === 0) {
    return 0;
  }

  if (!Number.isFinite(referencePrice) || referencePrice <= 0) {
    throw new RangeError(
      "A positive reference price is required for helper pay.",
    );
  }

  const ratesById = new Map(
    helpers.map((helper) => [helper.uid, helper]),
  );

  let payoutCents = 0;

  for (const helperId of uniqueHelperIds) {
    const helper = ratesById.get(helperId);

    if (!helper) {
      throw new Error(
        `No helper record found for assigned helper ${helperId}.`,
      );
    }

    const percentage = helper.payoutPercentage ?? 50;

    if (
      !Number.isFinite(percentage) ||
      percentage < 0 ||
      percentage > 100
    ) {
      throw new RangeError(
        "Helper payout percentage must be between 0 and 100.",
      );
    }

    payoutCents += Math.round(referencePrice * percentage);
  }

  return payoutCents / 100;
}
