export function assertNoPaidLegacyPayments(
  payments: readonly { paid?: unknown }[],
): void {
  if (payments.some((payment) => payment.paid === true)) {
    throw new Error(
      "Paid older payments exist for this month. Review them before combining monthly records.",
    );
  }
}

export function getMonthlyInvoiceUpdate(
  existingPayment: { paid?: unknown },
  monthlyRate: number,
  actualHours: number,
  helperPayout: number,
) {
  return {
    ...(existingPayment.paid === true
      ? {}
      : { amountCharged: monthlyRate }),
    actualHours,
    helperPayout,
  };
}
