import { useContext, useEffect, useState, type ReactNode } from "react";

import {
  deleteDoc,
  doc,
  onSnapshot,
  query,
  where,
  writeBatch,
} from "firebase/firestore";

import { useAuthState } from "react-firebase-hooks/auth";

import { auth, db } from "../firebase";
import type { Cleaning } from "../types/cleaning";
import {
  cleaningsCollection,
  getCleaningData,
  getSavedCleaning,
} from "../services/cleaningRepository";
import { updateCleaningWithBilling } from "../services/completedCleaningBilling";
import { CleaningContext } from "./CleaningContext";
import { MemberContext } from "./MemberContext";

type CleaningProviderProps = {
  children: ReactNode;
};

type CleaningSnapshotState = {
  scopeKey: string | null;
  cleanings: Cleaning[];
};

export function CleaningProvider({ children }: CleaningProviderProps) {
  const [cleaningSnapshot, setCleaningSnapshot] =
    useState<CleaningSnapshotState>({
      scopeKey: null,
      cleanings: [],
    });

  const [user] = useAuthState(auth);

  const memberContext = useContext(MemberContext);

  if (!memberContext) {
    throw new Error("MemberContext not found");
  }

  const { role, loadingRole } = memberContext;

  const userId = user?.uid ?? null;

  const activeScopeKey =
    !loadingRole && userId && role ? `${userId}:${role}` : null;

  useEffect(() => {
    if (!activeScopeKey || !userId || !role) {
      return;
    }

    const cleaningsQuery =
      role === "admin"
        ? cleaningsCollection
        : query(
            cleaningsCollection,
            where("assignedHelpers", "array-contains", userId),
          );

    const unsubscribe = onSnapshot(
      cleaningsQuery,

      (snapshot) => {
        const savedCleanings = snapshot.docs.map((cleaningDoc) =>
          getSavedCleaning(cleaningDoc),
        );

        setCleaningSnapshot({
          scopeKey: activeScopeKey,

          cleanings: savedCleanings,
        });
      },

      (error) => {
        console.error("Failed to listen for cleaning updates:", error);

        setCleaningSnapshot({
          scopeKey: activeScopeKey,

          cleanings: [],
        });
      },
    );

    return unsubscribe;
  }, [activeScopeKey, role, userId]);

  const cleanings =
    cleaningSnapshot.scopeKey === activeScopeKey
      ? cleaningSnapshot.cleanings
      : [];

  const addCleanings = async (newCleanings: Cleaning[]) => {
    if (!user) {
      throw new Error("You must be logged in to add cleanings.");
    }

    if (role !== "admin") {
      throw new Error("Only an admin can add cleanings.");
    }

    if (newCleanings.length === 0) {
      return;
    }

    const batch = writeBatch(db);

    newCleanings.forEach((cleaning) => {
      const cleaningDoc = doc(cleaningsCollection);

      batch.set(cleaningDoc, getCleaningData(cleaning));
    });

    await batch.commit();
  };

  const addCleaning = async (cleaning: Cleaning) => {
    await addCleanings([cleaning]);
  };

  const updateCleaning = async (cleaning: Cleaning) => {
    if (!user) {
      throw new Error("You must be logged in to update a cleaning.");
    }

    if (role !== "admin") {
      throw new Error("Only an admin can update cleanings.");
    }

    await updateCleaningWithBilling(cleaning);
  };

  const deleteCleaning = async (firestoreId: string) => {
    if (!user) {
      throw new Error("You must be logged in to delete a cleaning.");
    }

    if (role !== "admin") {
      throw new Error("Only an admin can delete cleanings.");
    }

    const cleaningDoc = doc(cleaningsCollection, firestoreId);

    await deleteDoc(cleaningDoc);
  };

  return (
    <CleaningContext.Provider
      value={{
        cleanings,
        addCleaning,
        addCleanings,
        updateCleaning,
        deleteCleaning,
      }}
    >
      {children}
    </CleaningContext.Provider>
  );
}

