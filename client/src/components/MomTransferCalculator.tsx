import { useState } from "react";
import type { Payment } from "../types/payment";
import { calculateMomSettlement } from "../utils/momSettlement";

export type MomTransferDraft = {
  periodEnd: string;
  transferDate: string;
  collectedCents: number;
  momKeptCents: number;
  receivedCents: number;
  paymentIds: string[];
};

export type MomTransferRecord = MomTransferDraft & {
  recordedBy: string;
};

type Props = {
  payments: readonly Payment[];
  transfers?: readonly MomTransferRecord[];
  onRecordTransfer?: (draft: MomTransferDraft) => Promise<void>;
};

const money = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);

export default function MomTransferCalculator({
  payments,
  transfers = [],
  onRecordTransfer,
}: Props) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [reimbursementInput, setReimbursementInput] = useState("100");
  const [periodEnd, setPeriodEnd] = useState("");
  const [transferDate, setTransferDate] = useState(() => {
    const now = new Date();
    return [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("-");
  });
  const [confirmed, setConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const recordedPaymentIds = new Set(
    transfers.flatMap((transfer) => transfer.paymentIds),
  );

  // Offer the most recent unrecorded biweekly period first.
  // When payments load asynchronously, the default updates automatically.
  const periodEnds = [...new Set(
    payments
      .filter(
        (payment) =>
          payment.billingType === "Biweekly" &&
          /^\d{4}-\d{2}-\d{2}$/.test(payment.periodEnd ?? ""),
      )
      .map((payment) => payment.periodEnd as string),
  )].sort((a, b) => b.localeCompare(a));

  const suggestedPeriodEnd =
    periodEnds.find((end) =>
      payments.some(
        (payment) =>
          payment.periodEnd === end &&
          Boolean(payment.firestoreId) &&
          !recordedPaymentIds.has(payment.firestoreId ?? ""),
      ),
    ) ?? periodEnds[0] ?? "";

  const activePeriodEnd = periodEnd || suggestedPeriodEnd;

  const availablePayments = payments
    .filter(
      (payment) =>
        payment.billingType === "Biweekly" &&
        payment.periodEnd === activePeriodEnd &&
        Boolean(payment.firestoreId) &&
        !recordedPaymentIds.has(payment.firestoreId ?? "") &&
        Number.isFinite(payment.amountCharged) &&
        payment.amountCharged > 0,
    )
    .sort((a, b) => a.clientName.localeCompare(b.clientName));

  const selected = availablePayments.filter((payment) =>
    selectedIds.includes(payment.firestoreId ?? ""),
  );

  const collected = Math.round(
    selected.reduce((sum, payment) => sum + payment.amountCharged, 0) * 100,
  ) / 100;

  const reimbursement = Number(reimbursementInput);
  const validReimbursement =
    reimbursementInput.trim() !== "" &&
    Number.isFinite(reimbursement) &&
    reimbursement >= 0 &&
    /^\d+(?:\.\d{1,2})?$/.test(reimbursementInput.trim());

  const settlement = validReimbursement
    ? calculateMomSettlement({
        collectedByMom: collected,
        momReimbursement: reimbursement,
      })
    : null;

  function togglePayment(id: string, checked: boolean) {
    setSelectedIds((previous) =>
      checked
        ? [...new Set([...previous, id])]
        : previous.filter((item) => item !== id),
    );
  }

  const validDate = (value: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value;

  const alreadyRecorded = transfers.some(
    (transfer) => transfer.periodEnd === activePeriodEnd,
  );

  const canRecord =
    Boolean(onRecordTransfer) &&
    selected.length > 0 &&
    settlement !== null &&
    confirmed &&
    validDate(activePeriodEnd) &&
    validDate(transferDate) &&
    !alreadyRecorded &&
    !saving;

  async function recordTransfer() {
    if (!canRecord || !settlement || !onRecordTransfer) return;

    setSaving(true);
    setSaveError("");

    try {
      await onRecordTransfer({
        periodEnd: activePeriodEnd,
        transferDate,
        collectedCents: Math.round(collected * 100),
        momKeptCents: Math.round(settlement.keptByMom * 100),
        receivedCents: Math.round(settlement.transferToYou * 100),
        paymentIds: selected.map(
          (payment) => payment.firestoreId as string,
        ),
      });

      setSelectedIds([]);
      setConfirmed(false);
      setPeriodEnd("");
    } catch (error) {
      console.error("Could not record Mom's transfer:", error);
      setSaveError("Could not save the transfer. Check for duplicates and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section
      aria-label="Mom transfer calculator"
      className="rounded-2xl border border-[var(--border-soft)] bg-white p-5 shadow-sm"
    >
      <h2 className="text-xl font-bold text-[var(--charcoal)]">
        Mom's Transfer
      </h2>

      <p className="mt-2 text-sm text-[var(--muted)]">
        Only invoices for one two-week billing period are shown.
        Check the clients your mom collected. This is not extra income.
      </p>

      <label
        htmlFor="mom-transfer-period"
        className="mt-4 block text-sm font-semibold"
      >
        Two-week period ending
      </label>
      <select
        id="mom-transfer-period"
        value={activePeriodEnd}
        onChange={(event) => {
          setPeriodEnd(event.target.value);
          setSelectedIds([]);
          setConfirmed(false);
          setSaveError("");
        }}
        className="mt-2 w-full max-w-xs rounded-xl border border-[var(--border-soft)] bg-white p-3"
      >
        {periodEnds.length === 0 ? (
          <option value="">No biweekly payments available</option>
        ) : (
          periodEnds.map((end) => (
            <option key={end} value={end}>{end}</option>
          ))
        )}
      </select>

      <div className="mt-4 space-y-2">
        {availablePayments.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">
            No available payments to select.
          </p>
        ) : (
          availablePayments.map((payment) => (
            <label
              key={payment.firestoreId}
              className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--border-soft)] p-3"
            >
              <span className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(payment.firestoreId ?? "")}
                  onChange={(event) =>
                    togglePayment(
                      payment.firestoreId ?? "",
                      event.target.checked,
                    )
                  }
                />
                <span className="text-sm">
                  {payment.clientName}
                  <span className="ml-2 text-xs text-[var(--muted)]">
                    ({payment.paid ? "Paid" : "Unpaid"})
                  </span>
                  {payment.periodEnd
                    ? ` — ${payment.periodEnd}`
                    : payment.cleaningDate
                      ? ` — ${payment.cleaningDate}`
                      : ""}
                </span>
              </span>

              <strong className="text-sm">
                {money(payment.amountCharged)}
              </strong>
            </label>
          ))
        )}
      </div>

      <label
        htmlFor="mom-reimbursement"
        className="mt-5 block text-sm font-semibold"
      >
        Amount Mom keeps ($)
      </label>

      <input
        id="mom-reimbursement"
        type="number"
        min="0"
        step="0.01"
        value={reimbursementInput}
        onChange={(event) => setReimbursementInput(event.target.value)}
        className="mt-2 w-full max-w-48 rounded-xl border border-[var(--border-soft)] p-3"
      />

      {!validReimbursement && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          Enter a valid amount of $0 or more.
        </p>
      )}

      {settlement && (
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div>
            <p className="text-sm text-[var(--muted)]">
              Mom collects
            </p>
            <p className="text-xl font-bold">{money(collected)}</p>
          </div>

          <div>
            <p className="text-sm text-[var(--muted)]">
              Mom keeps
            </p>
            <p className="text-xl font-bold">
              {money(settlement.keptByMom)}
            </p>
          </div>

          <div>
            <p className="text-sm text-[var(--blue-dark)]">
              Expected transfer to you
            </p>
            <p className="text-2xl font-bold text-[var(--blue-dark)]">
              {money(settlement.transferToYou)}
            </p>
          </div>
        </div>
      )}

      {settlement && settlement.remainingReimbursement > 0 && (
        <p className="mt-3 text-sm text-[var(--muted)]">
          Reimbursement still remaining:
          {" "}{money(settlement.remainingReimbursement)}
        </p>
      )}

      {onRecordTransfer && (
        <div className="mt-5 space-y-4 border-t border-[var(--border-soft)] pt-4">
          <p className="text-sm font-semibold">
            Record a transfer only after you actually receive the money.
          </p>

          <label className="block text-sm">
            Date money reached you
            <input
              type="date"
              value={transferDate}
              onChange={(event) => setTransferDate(event.target.value)}
              className="mt-1 block rounded-lg border p-2"
            />
          </label>

          {alreadyRecorded && (
            <p role="alert" className="text-sm text-red-700">
              A transfer is already saved for this period.
            </p>
          )}

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(event) => setConfirmed(event.target.checked)}
            />
            I confirm I received the calculated transfer amount.
          </label>

          <button
            type="button"
            disabled={!canRecord}
            onClick={() => { void recordTransfer(); }}
            className="rounded-xl bg-[var(--blue-dark)] px-4 py-3 font-semibold text-white disabled:opacity-40"
          >
            {saving ? "Saving..." : "Record received transfer"}
          </button>

          {saveError && (
            <p role="alert" className="text-sm text-red-700">
              {saveError}
            </p>
          )}
        </div>
      )}

      {transfers.length > 0 && (
        <div className="mt-6 border-t border-[var(--border-soft)] pt-4">
          <h3 className="font-bold">Saved Transfer History</h3>
          <ul className="mt-3 space-y-2">
            {[...transfers]
              .sort((a, b) => b.periodEnd.localeCompare(a.periodEnd))
              .map((transfer) => (
                <li key={transfer.periodEnd} className="rounded-lg border p-3 text-sm">
                  <strong>{transfer.periodEnd}</strong>
                  <p>Received: {money(transfer.receivedCents / 100)}</p>
                  <p>Mom kept: {money(transfer.momKeptCents / 100)}</p>
                  <p>Transfer date: {transfer.transferDate}</p>
                </li>
              ))}
          </ul>
        </div>
      )}

      <p className="mt-4 text-xs text-[var(--muted)]">
        Transfer records are separate from business earnings.
        Recording a transfer does not change invoice status or totals.
      </p>
    </section>
  );
}
