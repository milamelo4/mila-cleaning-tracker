import { doc, getDocFromServer } from "firebase/firestore";
import { db } from "../firebase";
import type { HelperPayoutRate } from "../utils/paymentCalculations";

export async function loadHelperRates(
  assignedHelperIds: readonly string[],
): Promise<HelperPayoutRate[]> {
  const uniqueIds = [...new Set(assignedHelperIds)];

  return Promise.all(
    uniqueIds.map(async (uid) => {
      if (typeof uid !== "string" || !uid.trim()) {
        throw new Error("Invalid helper assignment.");
      }

      const snapshot = await getDocFromServer(
        doc(db, "businesses", "mila-cleaning-tracker", "members", uid),
      );

      if (!snapshot.exists() || snapshot.data().role !== "helper") {
        throw new Error(`Assigned helper ${uid} was not found.`);
      }

      const rate: unknown = snapshot.data().payoutPercentage;

      if (
        rate !== undefined &&
        (
          typeof rate !== "number" ||
          !Number.isFinite(rate) ||
          rate < 0 ||
          rate > 100
        )
      ) {
        throw new Error(`Invalid payout rate for helper ${uid}.`);
      }

      return {
        uid,
        payoutPercentage: rate as number | undefined,
      };
    }),
  );
}
