type SettlementInput = {
  collectedByMom: number;
  momReimbursement: number;
};

function toCents(amount: number): number {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new RangeError("Amount must be a nonnegative number.");
  }

  return Math.round(amount * 100);
}

export function calculateMomSettlement({
  collectedByMom,
  momReimbursement,
}: SettlementInput) {
  const collected = toCents(collectedByMom);
  const reimbursement = toCents(momReimbursement);

  return {
    transferToYou: Math.max(0, collected - reimbursement) / 100,
    keptByMom: Math.min(collected, reimbursement) / 100,
    remainingReimbursement:
      Math.max(0, reimbursement - collected) / 100,
  };
}
