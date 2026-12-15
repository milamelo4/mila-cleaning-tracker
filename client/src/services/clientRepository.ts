import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";

import { db } from "../firebase";
import type { Client } from "../types/client";

export const clientsCollection = collection(
  db,
  "businesses",
  "mila-cleaning-tracker",
  "clients",
);

export const cleaningsCollection = collection(
  db,
  "businesses",
  "mila-cleaning-tracker",
  "cleanings",
);

export const normalizeClient = (client: Client): Client => ({
  ...client,

  billingType:
    client.billingType === "Biweekly"
      ? "Biweekly"
      : client.billingType === "Fixed Monthly"
        ? "Fixed Monthly"
        : "Per Cleaning",

  pricePerCleaning:
    typeof client.pricePerCleaning === "number" ? client.pricePerCleaning : 0,

  biweeklyRate:
    typeof client.biweeklyRate === "number" ? client.biweeklyRate : 0,

  biweeklyAnchorDate:
    typeof client.biweeklyAnchorDate === "string"
      ? client.biweeklyAnchorDate
      : "",

  monthlyRate: typeof client.monthlyRate === "number" ? client.monthlyRate : 0,

  assignedHelpers: client.assignedHelpers ?? [],

  notes: client.notes ?? "",

  pricingNotes: client.pricingNotes ?? "",

  cleaningInstructions: client.cleaningInstructions ?? "",
});

export const getClientData = (
  client: Client,
): Omit<Client, "firestoreId"> => {
  return {
    id: client.id,
    name: client.name.trim(),
    phone: client.phone,
    address: client.address.trim(),
    gateCode: client.gateCode.trim(),

    billingType: client.billingType,

    pricePerCleaning: Number(client.pricePerCleaning),

    biweeklyRate: Number(client.biweeklyRate),

    biweeklyAnchorDate: client.biweeklyAnchorDate,

    monthlyRate: Number(client.monthlyRate),

    startDate: client.startDate,

    estimatedHours: Number(client.estimatedHours),

    frequency: client.frequency,

    helperNeeded: Boolean(client.helperNeeded),

    assignedHelpers: client.assignedHelpers ?? [],

    notes: client.notes.trim(),

    pricingNotes: client.pricingNotes.trim(),

    cleaningInstructions: client.cleaningInstructions.trim(),

    active: Boolean(client.active),
  };
};

export const getHelperSafeClientData = (client: Client) => ({
  clientName: client.name.trim(),
  clientPhone: client.phone,
  clientAddress: client.address.trim(),
  clientGateCode: client.gateCode.trim(),
  clientNotes: client.cleaningInstructions.trim(),
});

export const getSavedClient = (clientDocument: {
  id: string;
  data: () => Record<string, unknown>;
}): Client => {
  const data = clientDocument.data() as Partial<Omit<Client, "firestoreId">>;

  return normalizeClient({
    id: data.id ?? 0,

    name: data.name ?? "",

    phone: data.phone ?? "",

    address: data.address ?? "",

    gateCode: data.gateCode ?? "",

    billingType:
      data.billingType === "Biweekly"
        ? "Biweekly"
        : data.billingType === "Fixed Monthly"
          ? "Fixed Monthly"
          : "Per Cleaning",

    pricePerCleaning: data.pricePerCleaning ?? 0,

    biweeklyRate: data.biweeklyRate ?? 0,

    biweeklyAnchorDate: data.biweeklyAnchorDate ?? "",

    monthlyRate: data.monthlyRate ?? 0,

    startDate: data.startDate ?? "",

    estimatedHours: data.estimatedHours ?? 0,

    frequency: data.frequency ?? "As Needed",

    helperNeeded: data.helperNeeded ?? false,

    assignedHelpers: data.assignedHelpers ?? [],

    notes: data.notes ?? "",

    pricingNotes: data.pricingNotes ?? "",

    cleaningInstructions: data.cleaningInstructions ?? "",

    active: data.active ?? true,

    firestoreId: clientDocument.id,
  });
};

export const loadClients = async (): Promise<Client[]> => {
  const snapshot = await getDocs(clientsCollection);

  return snapshot.docs.map((clientDocument) =>
    getSavedClient({
      id: clientDocument.id,
      data: () => clientDocument.data(),
    }),
  );
};

export const syncExistingCleaningClientData = async (clients: Client[]) => {
  const clientsByFirestoreId = new Map(
    clients
      .filter((client) => Boolean(client.firestoreId))
      .map((client) => [client.firestoreId as string, client]),
  );

  const cleaningSnapshot = await getDocs(cleaningsCollection);

  const cleaningsToUpdate = cleaningSnapshot.docs.filter((cleaningDocument) => {
    const data = cleaningDocument.data();

    const clientId = typeof data.clientId === "string" ? data.clientId : "";

    const client = clientsByFirestoreId.get(clientId);

    if (!client) {
      return false;
    }

    const safeData = getHelperSafeClientData(client);

    return (
      data.clientName !== safeData.clientName ||
      data.clientPhone !== safeData.clientPhone ||
      data.clientAddress !== safeData.clientAddress ||
      data.clientGateCode !== safeData.clientGateCode ||
      data.clientNotes !== safeData.clientNotes
    );
  });

  const batchSize = 450;

  for (let index = 0; index < cleaningsToUpdate.length; index += batchSize) {
    const batch = writeBatch(db);

    cleaningsToUpdate
      .slice(index, index + batchSize)
      .forEach((cleaningDocument) => {
        const data = cleaningDocument.data();

        const clientId = typeof data.clientId === "string" ? data.clientId : "";

        const client = clientsByFirestoreId.get(clientId);

        if (!client) {
          return;
        }

        batch.update(cleaningDocument.ref, getHelperSafeClientData(client));
      });

    await batch.commit();
  }
};

export const addClientRecord = async (client: Client): Promise<Client> => {
  const normalizedClient = normalizeClient(client);

  const clientData = getClientData(normalizedClient);

  const docRef = await addDoc(clientsCollection, clientData);

  return {
    ...clientData,
    firestoreId: docRef.id,
  };
};

export const updateClientRecord = async (client: Client): Promise<Client> => {
  if (!client.firestoreId) {
    throw new Error("Client Firestore ID is missing.");
  }

  const clientDocument = doc(clientsCollection, client.firestoreId);

  const normalizedClient = normalizeClient(client);

  const clientData = getClientData(normalizedClient);

  await updateDoc(clientDocument, clientData);

  const updatedClient: Client = {
    ...clientData,
    firestoreId: client.firestoreId,
  };

  const relatedCleaningsQuery = query(
    cleaningsCollection,
    where("clientId", "==", client.firestoreId),
  );

  const relatedCleanings = await getDocs(relatedCleaningsQuery);

  const safeClientData = getHelperSafeClientData(updatedClient);

  const batchSize = 450;

  for (
    let index = 0;
    index < relatedCleanings.docs.length;
    index += batchSize
  ) {
    const batch = writeBatch(db);

    relatedCleanings.docs
      .slice(index, index + batchSize)
      .forEach((cleaningDocument) => {
        batch.update(cleaningDocument.ref, safeClientData);
      });

    await batch.commit();
  }

  return updatedClient;
};

export const deleteClientRecord = async (firestoreId: string) => {
  const clientDocument = doc(clientsCollection, firestoreId);

  await deleteDoc(clientDocument);
};
