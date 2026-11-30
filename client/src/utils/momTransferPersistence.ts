import {
  collection,
  doc,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../firebase";
import type { MomTransferDraft } from "../components/MomTransferCalculator";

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
