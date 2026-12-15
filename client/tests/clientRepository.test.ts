import { describe, expect, it, vi } from "vitest";
import type { Client } from "../src/types/client";

vi.mock("../src/firebase", () => ({ db: {} }));
vi.mock("firebase/firestore", () => ({
  addDoc: vi.fn(),
  collection: vi.fn((_db: unknown, ...segments: string[]) => segments.join("/")),
  deleteDoc: vi.fn(),
  doc: vi.fn(),
  getDocs: vi.fn(),
  query: vi.fn(),
  updateDoc: vi.fn(),
  where: vi.fn(),
  writeBatch: vi.fn(),
}));

import {
  cleaningsCollection,
  clientsCollection,
  getClientData,
  getHelperSafeClientData,
  getSavedClient,
  normalizeClient,
} from "../src/services/clientRepository";

const client: Client = {
  id: 7,
  firestoreId: "client-7",
  name: "  Example Client  ",
  phone: "(801) 555-1212",
  address: "  123 Example St  ",
  gateCode: "  4321  ",
  billingType: "Biweekly",
  pricePerCleaning: 140,
  biweeklyRate: 280,
  biweeklyAnchorDate: "2026-12-01",
  monthlyRate: 0,
  startDate: "2026-01-01",
  estimatedHours: 3,
  frequency: "Twice Monthly",
  helperNeeded: true,
  assignedHelpers: ["helper-1"],
  notes: "  Bring supplies  ",
  pricingNotes: "  Includes helper  ",
  cleaningInstructions: "  Use side door  ",
  active: true,
};

describe("client Firestore record mapping", () => {
  it("keeps the established collections under the business", () => {
    expect(clientsCollection).toBe("businesses/mila-cleaning-tracker/clients");
    expect(cleaningsCollection).toBe("businesses/mila-cleaning-tracker/cleanings");
  });

  it("normalizes legacy optional values without changing valid billing data", () => {
    expect(
      normalizeClient({
        ...client,
        assignedHelpers: undefined as unknown as string[],
        notes: undefined as unknown as string,
        pricingNotes: undefined as unknown as string,
        cleaningInstructions: undefined as unknown as string,
      }),
    ).toMatchObject({
      billingType: "Biweekly",
      pricePerCleaning: 140,
      biweeklyRate: 280,
      biweeklyAnchorDate: "2026-12-01",
      monthlyRate: 0,
      assignedHelpers: [],
      notes: "",
      pricingNotes: "",
      cleaningInstructions: "",
    });
  });

  it("writes trimmed client data without persisting the Firestore ID", () => {
    expect(getClientData(client)).toEqual({
      id: 7,
      name: "Example Client",
      phone: "(801) 555-1212",
      address: "123 Example St",
      gateCode: "4321",
      billingType: "Biweekly",
      pricePerCleaning: 140,
      biweeklyRate: 280,
      biweeklyAnchorDate: "2026-12-01",
      monthlyRate: 0,
      startDate: "2026-01-01",
      estimatedHours: 3,
      frequency: "Twice Monthly",
      helperNeeded: true,
      assignedHelpers: ["helper-1"],
      notes: "Bring supplies",
      pricingNotes: "Includes helper",
      cleaningInstructions: "Use side door",
      active: true,
    });
    expect("firestoreId" in getClientData(client)).toBe(false);
  });

  it("keeps helper-visible cleaning fields limited to the established safe copy", () => {
    expect(getHelperSafeClientData(client)).toEqual({
      clientName: "Example Client",
      clientPhone: "(801) 555-1212",
      clientAddress: "123 Example St",
      clientGateCode: "4321",
      clientNotes: "Use side door",
    });
  });

  it("reads existing client records with the same defaults", () => {
    expect(
      getSavedClient({
        id: "client-7",
        data: () => ({
          id: 7,
          name: "Example Client",
          billingType: "Biweekly",
          biweeklyRate: 280,
        }),
      }),
    ).toMatchObject({
      firestoreId: "client-7",
      id: 7,
      name: "Example Client",
      billingType: "Biweekly",
      pricePerCleaning: 0,
      biweeklyRate: 280,
      biweeklyAnchorDate: "",
      monthlyRate: 0,
      frequency: "As Needed",
      helperNeeded: false,
      assignedHelpers: [],
      notes: "",
      pricingNotes: "",
      cleaningInstructions: "",
      active: true,
    });
  });
});
