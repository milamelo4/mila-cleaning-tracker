import { useContext, useEffect, useState } from "react";
import { useAuthState } from "react-firebase-hooks/auth";
import {
  collection,
  doc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";

import { auth, db } from "../firebase";
import { MemberContext } from "../context/MemberContext";
import type { Payment } from "../types/payment";
import MomTransferCalculator, {
  type MomTransferDraft,
  type MomTransferRecord,
} from "./MomTransferCalculator";

type Props = {
  payments: readonly Payment[];
};

const transfersCollection = collection(
  db,
  "businesses",
  "mila-cleaning-tracker",
  "momTransfers",
);

const claimsCollection = collection(
  db,
  "businesses",
  "mila-cleaning-tracker",
  "momTransferClaims",
);

/**
 * Atomically reserves each invoice for exactly one transfer, even when
 * two browser sessions submit transfers for different periods at once.
 */
export async function persistMomTransfer(
  draft: MomTransferDraft,
  userId: string,
): Promise<void> {
  const paymentIds = [...new Set(draft.paymentIds)];
  if (paymentIds.length === 0 ||
      paymentIds.length > 20 ||
      paymentIds.length !== draft.paymentIds.length) {
    throw new Error("Select 1–20 distinct invoices for this transfer.");
  }

  const transferRef = doc(transfersCollection, draft.periodEnd);
  const claimRefs = paymentIds.map((id) => doc(claimsCollection, id));

  await runTransaction(db, async (transaction) => {
    // Firestore transactions read everything before writing.
    const [transfer, ...claims] = await Promise.all([
      transaction.get(transferRef),
      ...claimRefs.map((ref) => transaction.get(ref)),
    ]);

    if (transfer.exists()) {
      throw new Error("Transfer period already recorded.");
    }

    if (claims.some((claim) => claim.exists())) {
      throw new Error("An invoice is already included in another transfer.");
    }

    transaction.set(transferRef, {
      ...draft,
      paymentIds,
      recordedBy: userId,
      recordedAt: serverTimestamp(),
    });

    for (const claimRef of claimRefs) {
      transaction.set(claimRef, {
        periodEnd: draft.periodEnd,
        recordedBy: userId,
        recordedAt: serverTimestamp(),
      });
    }
  });
}

export default function MomTransferTracker({ payments }: Props) {
  const member = useContext(MemberContext);
  const [user] = useAuthState(auth);
  const isAdmin = member?.role === "admin" &&
    member.loadingRole === false && Boolean(user);

  const [transfers, setTransfers] = useState<MomTransferRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (!isAdmin) return;

    return onSnapshot(
      transfersCollection,
      (snapshot) => {
        setTransfers(snapshot.docs.map((entry) => {
          const data = entry.data();

          return {
            periodEnd: String(data.periodEnd),
            transferDate: String(data.transferDate),
            collectedCents: Number(data.collectedCents),
            momKeptCents: Number(data.momKeptCents),
            receivedCents: Number(data.receivedCents),
            paymentIds: Array.isArray(data.paymentIds)
              ? data.paymentIds.filter(
                  (id: unknown): id is string => typeof id === "string",
                )
              : [],
            recordedBy: String(data.recordedBy),
          };
        }));

        setLoading(false);
        setLoadError(false);
      },
      (error) => {
        console.error("Could not load Mom's transfers:", error);
        setLoadError(true);
        setLoading(false);
      },
    );
  }, [isAdmin]);

  async function recordTransfer(draft: MomTransferDraft) {
    if (!isAdmin || !user) {
      throw new Error("Only an administrator can record transfers.");
    }

    if (transfers.some((item) => item.periodEnd === draft.periodEnd)) {
      throw new Error("Transfer period already recorded.");
    }

    const recordedIds = new Set(
      transfers.flatMap((item) => item.paymentIds),
    );

    if (
      draft.paymentIds.length === 0 ||
      draft.paymentIds.some((id) => recordedIds.has(id))
    ) {
      throw new Error("These payments have already been recorded.");
    }

    await persistMomTransfer(draft, user.uid);
  }

  if (!isAdmin) return null;

  if (loading) {
    return <p className="text-sm text-[var(--muted)]">Loading transfer history...</p>;
  }

  if (loadError) {
    return (
      <p role="alert" className="text-sm text-red-700">
        Could not load transfer history. Recording is disabled.
      </p>
    );
  }

  return (
    <MomTransferCalculator
      payments={payments}
      transfers={transfers}
      onRecordTransfer={recordTransfer}
    />
  );
}
