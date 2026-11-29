import { useEffect, useState, type ReactNode } from "react";
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";
import { useAuthState } from "react-firebase-hooks/auth";

import { auth, db } from "../firebase";
import {
  MemberContext,
  type Member,
  type MemberRole,
} from "./MemberContext";

type MemberProviderProps = {
  children: ReactNode;
};

type MemberState = {
  userId: string | null;
  role: MemberRole | null;
  helpers: Member[];
};

const membersCollection = collection(
  db,
  "businesses",
  "mila-cleaning-tracker",
  "members",
);

const isMemberRole = (
  value: unknown,
): value is MemberRole =>
  value === "admin" || value === "helper";

export function MemberProvider({
  children,
}: MemberProviderProps) {
  const [user, loadingUser] = useAuthState(auth);

  const [memberState, setMemberState] = useState<MemberState>({
    userId: null,
    role: null,
    helpers: [],
  });

  const userId = user?.uid ?? null;

  useEffect(() => {
    let cancelled = false;
    let unsubscribeHelpers: (() => void) | undefined;

    if (loadingUser || !userId) {
      return;
    }

    const updateAccess = (
      role: MemberRole | null,
      helpers: Member[] = [],
    ) => {
      if (!cancelled) {
        setMemberState({
          userId,
          role,
          helpers,
        });
      }
    };

    const loadMemberAccess = async () => {
      try {
        const memberDocument = doc(
          membersCollection,
          userId,
        );

        const memberSnapshot = await getDoc(memberDocument);

        if (cancelled) {
          return;
        }

        if (!memberSnapshot.exists()) {
          updateAccess(null);
          return;
        }

        const currentRole = memberSnapshot.data().role;

        if (!isMemberRole(currentRole)) {
          updateAccess(null);
          return;
        }

        if (currentRole !== "admin") {
          updateAccess(currentRole);
          return;
        }

        const helpersQuery = query(
          membersCollection,
          where("role", "==", "helper"),
        );

        unsubscribeHelpers = onSnapshot(
          helpersQuery,
          (snapshot) => {
            const helpers: Member[] = snapshot.docs.map(
              (helperDocument) => {
                const data = helperDocument.data();
                const rate = data.payoutPercentage;

                return {
                  uid: helperDocument.id,
                  email:
                    typeof data.email === "string"
                      ? data.email
                      : "",
                  role: "helper",
                  payoutPercentage:
                    typeof rate === "number" &&
                    Number.isFinite(rate) &&
                    rate >= 0 &&
                    rate <= 100
                      ? rate
                      : 50,
                };
              },
            );

            updateAccess("admin", helpers);
          },
          (error) => {
            console.error(
              "Failed to listen for helper updates:",
              error,
            );

            updateAccess(null);
          },
        );
      } catch (error) {
        if (cancelled) {
          return;
        }

        console.error(
          "Failed to load member access:",
          error,
        );

        updateAccess(null);
      }
    };

    void loadMemberAccess();

    return () => {
      cancelled = true;
      unsubscribeHelpers?.();
    };
  }, [userId, loadingUser]);

  const stateBelongsToCurrentUser =
    userId !== null &&
    memberState.userId === userId;

  const role = stateBelongsToCurrentUser
    ? memberState.role
    : null;

  const helpers = stateBelongsToCurrentUser
    ? memberState.helpers
    : [];

  const loadingRole =
    loadingUser ||
    (userId !== null && !stateBelongsToCurrentUser);

  return (
    <MemberContext.Provider
      value={{
        role,
        loadingRole,
        helpers,
      }}
    >
      {children}
    </MemberContext.Provider>
  );
}
