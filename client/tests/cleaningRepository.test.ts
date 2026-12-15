import { describe, expect, it, vi } from "vitest";
import type { Cleaning } from "../src/types/cleaning";

vi.mock("../src/firebase", () => ({ db: {} }));
vi.mock("firebase/firestore", () => ({
  collection: vi.fn((_db: unknown, ...segments: string[]) => segments.join("/")),
}));

import {
  cleaningsCollection,
  clientsCollection,
  paymentsCollection,
  getCleaningData,
  getSavedCleaning,
} from "../src/services/cleaningRepository";

const cleaning: Cleaning = {
  firestoreId: "cleaning-1",
  clientId: "client-1",
  clientName: "Example Client",
  clientPhone: "(801) 555-1212",
  clientAddress: "123 Example St",
  clientGateCode: "4321",
  clientNotes: "Side door",
  date: "2026-12-16",
  startTime: "09:00",
  estimatedHours: 2.5,
  assignedHelpers: ["helper-1"],
  status: "Completed",
  notes: "Extra kitchen",
};

describe("cleaning Firestore record mapping", () => {
  it("keeps the established collections under the business", () => {
    expect(cleaningsCollection).toBe("businesses/mila-cleaning-tracker/cleanings");
    expect(clientsCollection).toBe("businesses/mila-cleaning-tracker/clients");
    expect(paymentsCollection).toBe("businesses/mila-cleaning-tracker/payments");
  });

  it("writes all cleaning fields without persisting the Firestore ID", () => {
    expect(getCleaningData(cleaning)).toEqual({
      clientId: "client-1",
      clientName: "Example Client",
      clientPhone: "(801) 555-1212",
      clientAddress: "123 Example St",
      clientGateCode: "4321",
      clientNotes: "Side door",
      date: "2026-12-16",
      startTime: "09:00",
      estimatedHours: 2.5,
      assignedHelpers: ["helper-1"],
      status: "Completed",
      notes: "Extra kitchen",
    });
    expect("firestoreId" in getCleaningData(cleaning)).toBe(false);
  });

  it("reads an existing record and keeps its ID", () => {
    expect(getSavedCleaning({
      id: "cleaning-1",
      data: () => getCleaningData(cleaning),
    })).toEqual(cleaning);
  });

  it("continues to default missing optional Firestore values", () => {
    expect(getSavedCleaning({ id: "old-1", data: () => ({ clientId: "client-1" }) }))
      .toMatchObject({
        firestoreId: "old-1",
        clientId: "client-1",
        clientName: "",
        assignedHelpers: [],
        estimatedHours: 0,
        status: "Scheduled",
        notes: "",
      });
  });
});
