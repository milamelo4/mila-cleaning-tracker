import { collection } from "firebase/firestore";
import { db } from "../firebase";
import type { Cleaning } from "../types/cleaning";

/** Centralized cleaning document paths and mapping. */
export const cleaningsCollection = collection(
  db,
  "businesses",
  "mila-cleaning-tracker",
  "cleanings",
);

export const clientsCollection = collection(
  db,
  "businesses",
  "mila-cleaning-tracker",
  "clients",
);

export const paymentsCollection = collection(
  db,
  "businesses",
  "mila-cleaning-tracker",
  "payments",
);

export const getCleaningData = (cleaning: Cleaning): Omit<Cleaning, "firestoreId"> => {
  return {
    clientId: cleaning.clientId,
    clientName: cleaning.clientName,
    clientPhone: cleaning.clientPhone,
    clientAddress: cleaning.clientAddress,
    clientGateCode: cleaning.clientGateCode,
    clientNotes: cleaning.clientNotes,

    date: cleaning.date,
    startTime: cleaning.startTime,

    estimatedHours: cleaning.estimatedHours,

    assignedHelpers: cleaning.assignedHelpers,

    status: cleaning.status,
    notes: cleaning.notes,
  };
};

export const getSavedCleaning = (cleaningDoc: {
  id: string;
  data: () => Record<string, unknown>;
}): Cleaning => {
  const data = cleaningDoc.data() as Partial<Omit<Cleaning, "firestoreId">>;

  return {
    clientId: data.clientId ?? "",

    clientName: data.clientName ?? "",

    clientPhone: data.clientPhone ?? "",

    clientAddress: data.clientAddress ?? "",

    clientGateCode: data.clientGateCode ?? "",

    clientNotes: data.clientNotes ?? "",

    date: data.date ?? "",

    startTime: data.startTime ?? "",

    estimatedHours: data.estimatedHours ?? 0,

    assignedHelpers: data.assignedHelpers ?? [],

    status: data.status ?? "Scheduled",

    notes: data.notes ?? "",

    firestoreId: cleaningDoc.id,
  };
};
