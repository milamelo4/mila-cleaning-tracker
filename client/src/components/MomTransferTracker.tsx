import { useContext, useEffect, useState } from "react";
import { useAuthState } from "react-firebase-hooks/auth";
import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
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

    await setDoc(doc(transfersCollection, draft.periodEnd), {
      ...draft,
      recordedBy: user.uid,
      recordedAt: serverTimestamp(),
    });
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
