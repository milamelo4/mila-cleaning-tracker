/**
 * @vitest-environment jsdom
 */
/// <reference types="node" />

import { afterAll, afterEach, beforeAll, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { useContext } from "react";
import { MemoryRouter } from "react-router-dom";
import BillingReviewAlerts from "../src/components/BillingReviewAlerts";
import MomTransferTracker from "../src/components/MomTransferTracker";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";

import { CleaningProvider } from "../src/context/CleaningProvider";
import { MemberProvider } from "../src/context/MemberProvider";
import { CleaningContext } from "../src/context/CleaningContext";
import { MemberContext } from "../src/context/MemberContext";
import type { Cleaning } from "../src/types/cleaning";
import type { Payment } from "../src/types/payment";

const projectId = "demo-mila-cleaning-tracker";
const businessPath = "businesses/mila-cleaning-tracker";
const adminId = "payment-integration-admin";

vi.mock("../src/firebase", async () => {
  const { initializeApp } = await import("firebase/app");
  const { getFirestore, connectFirestoreEmulator } =
    await import("firebase/firestore");

  const app = initializeApp(
    { projectId: "demo-mila-cleaning-tracker", apiKey: "demo-key" },
    "payment-integration-client",
  );

  const db = getFirestore(app);

  connectFirestoreEmulator(db, "127.0.0.1", 8080, {
    mockUserToken: {
      sub: "payment-integration-admin",
      user_id: "payment-integration-admin",
    },
  });

  return { auth: {}, db };
});

vi.mock("react-firebase-hooks/auth", () => ({
  useAuthState: () => [{ uid: "payment-integration-admin" }, false],
}));

const requireFromFunctions = createRequire(
  resolve(process.cwd(), "../functions/package.json"),
);

const { initializeApp, deleteApp } =
  requireFromFunctions("firebase-admin/app");
const { getFirestore } =
  requireFromFunctions("firebase-admin/firestore");

let adminApp: ReturnType<typeof initializeApp>;
let adminDb: ReturnType<typeof getFirestore>;

const createdPaths = new Set<string>();

function makeCleaning(
  clientId: string,
  date: string,
  assignedHelpers: string[],
  status: Cleaning["status"] = "Scheduled",
): Cleaning {
  return {
    firestoreId: `${clientId}-${date}`,
    clientId,
    clientName: "Integration Test Client",
    clientPhone: "",
    clientAddress: "",
    clientGateCode: "",
    clientNotes: "",
    date,
    startTime: "09:00",
    estimatedHours: 3,
    assignedHelpers,
    status,
    notes: "",
  };
}

async function seed(
  billingType: "Per Cleaning" | "Fixed Monthly",
  cleanings: (clientId: string) => Cleaning[],
) {
  const clientId = `payment-test-${randomUUID()}`;
  const visits = cleanings(clientId);
  const batch = adminDb.batch();

  const clientRef = adminDb.doc(`${businessPath}/clients/${clientId}`);

  batch.set(clientRef, {
    name: "Integration Test Client",
    billingType,
    pricePerCleaning: 200,
    monthlyRate: billingType === "Fixed Monthly" ? 800 : 0,
  });

  createdPaths.add(clientRef.path);

  for (const visit of visits) {
    const ref = adminDb.doc(
      `${businessPath}/cleanings/${visit.firestoreId}`,
    );
    const { firestoreId: _id, ...data } = visit;
    void _id;
    batch.set(ref, data);
    createdPaths.add(ref.path);
  }

  await batch.commit();

  return { clientId, visits };
}

async function completeCleaning(cleaning: Cleaning) {
  let updateCleaning:
    | ((value: Cleaning) => Promise<void>)
    | undefined;

  function CaptureContext() {
    const context = useContext(CleaningContext);
    updateCleaning = context?.updateCleaning;
    return null;
  }

  const view = render(
    <MemberContext.Provider
      value={{ role: "admin", loadingRole: false, helpers: [] }}
    >
      <CleaningProvider>
        <CaptureContext />
      </CleaningProvider>
    </MemberContext.Provider>,
  );

  try {
    if (!updateCleaning) {
      throw new Error("CleaningProvider did not expose updateCleaning.");
    }

    await act(async () => {
      await updateCleaning!({ ...cleaning, status: "Completed" });
    });
  } finally {
    view.unmount();
  }
}

beforeAll(async () => {
  // Fail safely if the dedicated local emulator is not running.
  const response = await fetch("http://127.0.0.1:4400/emulators");
  expect(response.ok).toBe(true);

  const services = await response.json();
  expect(services.firestore?.port).toBe(8080);

  process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
  process.env.GCLOUD_PROJECT = projectId;
  process.env.GOOGLE_CLOUD_PROJECT = projectId;

  adminApp = initializeApp({ projectId }, `payment-tests-${randomUUID()}`);
  adminDb = getFirestore(adminApp);

  const existingClients = await adminDb
    .collection(`${businessPath}/clients`)
    .limit(1)
    .get();

  expect(
    existingClients.empty,
    "Use a fresh emulator database for these tests.",
  ).toBe(true);

  const adminRef = adminDb.doc(`${businessPath}/members/${adminId}`);
  const helperA = adminDb.doc(`${businessPath}/members/helper-a`);
  const helperB = adminDb.doc(`${businessPath}/members/helper-b`);

  createdPaths.add(adminRef.path);
  createdPaths.add(helperA.path);
  createdPaths.add(helperB.path);

  const batch = adminDb.batch();
  batch.set(adminRef, { role: "admin" });
  batch.set(helperA, { role: "helper", payoutPercentage: 35 });
  batch.set(helperB, { role: "helper", payoutPercentage: 20 });
  await batch.commit();
});

afterEach(() => cleanup());

afterAll(async () => {
  if (!adminDb) return;

  const batch = adminDb.batch();

  for (const path of createdPaths) {
    batch.delete(adminDb.doc(path));
  }

  try {
    await batch.commit();
  } finally {
    await adminDb.terminate();
    await deleteApp(adminApp);
  }
});

test("per-cleaning payment saves the helper's 35% rate", async () => {
  const { clientId, visits } = await seed(
    "Per Cleaning",
    (id) => [makeCleaning(id, "2026-11-12", ["helper-a"])],
  );

  const paymentRef = adminDb.doc(
    `${businessPath}/payments/${visits[0].firestoreId}`,
  );
  createdPaths.add(paymentRef.path);

  await completeCleaning(visits[0]);

  const payment = (await paymentRef.get()).data();

  expect(payment).toBeDefined();
  expect(payment?.amountCharged).toBe(200);
  expect(payment?.helperPayout).toBe(70);
  expect(payment?.clientId).toBe(clientId);
  expect(payment?.paid).toBe(false);

  expect(
    (await adminDb.doc(
      `${businessPath}/cleanings/${visits[0].firestoreId}`,
    ).get()).data()?.status,
  ).toBe("Completed");

  // Completing again must not create a duplicate payment.
  await completeCleaning(visits[0]);

  const payments = await adminDb
    .collection(`${businessPath}/payments`)
    .where("clientId", "==", clientId)
    .get();

  expect(payments.size).toBe(1);
  expect((await paymentRef.get()).data()?.helperPayout).toBe(70);
});

test("monthly payment includes both helpers at their own rates", async () => {
  const { clientId, visits } = await seed(
    "Fixed Monthly",
    (id) => [
      makeCleaning(id, "2026-11-10", ["helper-b"], "Completed"),
      makeCleaning(id, "2026-11-24", ["helper-a"]),
    ],
  );

  const paymentRef = adminDb.doc(
    `${businessPath}/payments/monthly_${clientId}_2026-11`,
  );
  createdPaths.add(paymentRef.path);

  await completeCleaning(visits[1]);

  const payment = (await paymentRef.get()).data();

  expect(payment).toBeDefined();
  expect(payment?.amountCharged).toBe(800);
  expect(payment?.helperPayout).toBe(110);
  expect(payment?.actualHours).toBe(6);
  expect(payment?.paid).toBe(false);
});


test("helper percentage changes update without refreshing", async () => {
  function DisplayHelperRate() {
    const context = useContext(MemberContext);
    const rate = context?.helpers.find(
      (helper) => helper.uid === "helper-a",
    )?.payoutPercentage;

    return (
      <div data-testid="helper-rate">
        {rate === undefined ? "loading" : String(rate)}
      </div>
    );
  }

  const view = render(
    <MemberProvider>
      <DisplayHelperRate />
    </MemberProvider>,
  );

  const helperRef = adminDb.doc(
    `${businessPath}/members/helper-a`,
  );

  try {
    await waitFor(() => {
      expect(view.getByTestId("helper-rate").textContent).toBe("35");
    });

    await helperRef.update({ payoutPercentage: 42.5 });

    await waitFor(() => {
      expect(view.getByTestId("helper-rate").textContent).toBe("42.5");
    });
  } finally {
    view.unmount();
    await helperRef.update({ payoutPercentage: 35 });
  }
});

test("paid monthly invoice stays paid when another cleaning is completed", async () => {
  const { clientId, visits } = await seed(
    "Fixed Monthly",
    (id) => [
      makeCleaning(id, "2026-11-08", ["helper-a"]),
      makeCleaning(id, "2026-11-22", ["helper-b"]),
    ],
  );

  const paymentRef = adminDb.doc(
    `${businessPath}/payments/monthly_${clientId}_2026-11`,
  );
  createdPaths.add(paymentRef.path);

  await completeCleaning(visits[0]);

  expect((await paymentRef.get()).data()?.helperPayout).toBe(70);

  await paymentRef.update({
    paid: true,
    paidDate: "2026-11-15",
    amountCharged: 775,
    notes: "Manual paid amount",
  });

  await completeCleaning(visits[1]);

  const payment = (await paymentRef.get()).data();

  expect(payment?.paid).toBe(true);
  expect(payment?.paidDate).toBe("2026-11-15");
  expect(payment?.amountCharged).toBe(775);
  expect(payment?.notes).toBe("Manual paid amount");
  expect(payment?.helperPayout).toBe(110);
  expect(payment?.actualHours).toBe(6);

  const payments = await adminDb
    .collection(`${businessPath}/payments`)
    .where("clientId", "==", clientId)
    .get();

  expect(payments.size).toBe(1);

  const secondCleaning = await adminDb.doc(
    `${businessPath}/cleanings/${visits[1].firestoreId}`,
  ).get();

  expect(secondCleaning.data()?.status).toBe("Completed");
});

test("paid legacy payment is preserved during monthly consolidation", async () => {
  const { clientId, visits } = await seed(
    "Fixed Monthly",
    (id) => [
      makeCleaning(id, "2026-11-05", ["helper-a"], "Completed"),
      makeCleaning(id, "2026-11-26", ["helper-b"]),
    ],
  );

  const legacyRef = adminDb.doc(
    `${businessPath}/payments/legacy_${clientId}`,
  );

  const monthlyRef = adminDb.doc(
    `${businessPath}/payments/monthly_${clientId}_2026-11`,
  );

  createdPaths.add(legacyRef.path);
  createdPaths.add(monthlyRef.path);

  const legacyPayment = {
    cleaningId: visits[0].firestoreId,
    clientId,
    clientName: "Integration Test Client",
    cleaningDate: "2026-11-05",
    amountCharged: 200,
    actualHours: 3,
    helperPayout: 70,
    paid: true,
    paidDate: "2026-11-15",
    notes: "Historical paid record",
  };

  await legacyRef.set(legacyPayment);

  const reviewRef = adminDb.doc(
    `${businessPath}/billingReviews/monthly_${clientId}_2026-11`,
  );
  createdPaths.add(reviewRef.path);

  await completeCleaning(visits[1]);

  expect((await legacyRef.get()).data()).toEqual(legacyPayment);
  expect((await monthlyRef.get()).exists).toBe(false);

  const review = (await reviewRef.get()).data();
  expect(review?.status).toBe("Open");
  expect(review?.reason).toBe("LEGACY_MONTHLY_CONFLICT");
  expect(review?.clientId).toBe(clientId);

  const secondCleaning = await adminDb.doc(
    `${businessPath}/cleanings/${visits[1].firestoreId}`,
  ).get();

  expect(secondCleaning.data()?.status).toBe("Completed");

  const payments = await adminDb
    .collection(`${businessPath}/payments`)
    .where("clientId", "==", clientId)
    .get();
  expect(payments.size).toBe(1);
});

test("billing review alert appears and updates live", async () => {
  const clientId = `review-ui-${randomUUID()}`;
  const reviewRef = adminDb.doc(
    `${businessPath}/billingReviews/monthly_${clientId}_2026-11`,
  );
  createdPaths.add(reviewRef.path);

  const view = render(
    <MemoryRouter>
      <MemberContext.Provider
        value={{ role: "admin", loadingRole: false, helpers: [] }}
      >
        <BillingReviewAlerts />
      </MemberContext.Provider>
    </MemoryRouter>,
  );

  try {
    await reviewRef.set({
      clientId,
      clientName: "Review UI Client",
      billingMonth: "2026-11",
      status: "Open",
      reason: "LEGACY_MONTHLY_CONFLICT",
      updatedAt: new Date(),
    });

    await waitFor(() => {
      expect(view.getByText("Review UI Client")).toBeTruthy();
    });

    expect(view.getByText("Review payments")).toBeTruthy();

    const reviewRow = view.getByText("Review UI Client").closest("li");

    if (!reviewRow) {
      throw new Error("Billing review row not found.");
    }

    fireEvent.click(
      within(reviewRow).getByRole("button", { name: "Mark reviewed" }),
    );

    await waitFor(async () => {
      expect((await reviewRef.get()).data()?.status).toBe("Resolved");
    });

    await waitFor(() => {
      expect(view.queryByText("Review UI Client")).toBeNull();
    });

    const firstResolution = (await reviewRef.get()).data();
    expect(firstResolution?.resolvedBy).toBe(adminId);

    const firstHistory = await reviewRef.collection("events").get();
    expect(firstHistory.size).toBe(1);
    const firstEvent = firstHistory.docs[0];
    createdPaths.add(firstEvent.ref.path);
    expect(firstEvent.data().action).toBe("Resolved");
    expect(firstEvent.data().reason).toBe("LEGACY_MONTHLY_CONFLICT");
    expect(firstEvent.data().reviewedAt.toMillis()).toBe(
      firstResolution?.resolvedAt.toMillis(),
    );

    await reviewRef.set({
      clientId,
      clientName: "Review UI Client",
      billingMonth: "2026-11",
      status: "Open",
      reason: "MONTHLY_PAYOUT_EXCEEDS_CHARGE",
      updatedAt: new Date(),
    });

    await waitFor(() => {
      expect(view.getByText("Review UI Client")).toBeTruthy();
    });

    const secondRow = view.getByText("Review UI Client").closest("li");
    if (!secondRow) throw new Error("Reopened review row not found.");
    fireEvent.click(
      within(secondRow).getByRole("button", { name: "Mark reviewed" }),
    );

    await waitFor(async () => {
      expect((await reviewRef.get()).data()?.status).toBe("Resolved");
    });

    const allHistory = await reviewRef.collection("events").get();
    expect(allHistory.size).toBe(2);
    for (const event of allHistory.docs) {
      createdPaths.add(event.ref.path);
    }
    expect((await firstEvent.ref.get()).exists).toBe(true);
    expect(allHistory.docs.map((event) => event.data().reason).sort()).toEqual([
      "LEGACY_MONTHLY_CONFLICT",
      "MONTHLY_PAYOUT_EXCEEDS_CHARGE",
    ]);
  } finally {
    view.unmount();
  }
});

test("unpaid legacy monthly payment is safely consolidated", async () => {
  const { clientId, visits } = await seed(
    "Fixed Monthly",
    (id) => [
      makeCleaning(id, "2026-11-03", ["helper-a"], "Completed"),
      makeCleaning(id, "2026-11-17", ["helper-b"]),
    ],
  );

  const legacyRef = adminDb.doc(
    `${businessPath}/payments/legacy_${clientId}`,
  );
  const monthlyRef = adminDb.doc(
    `${businessPath}/payments/monthly_${clientId}_2026-11`,
  );
  const reviewRef = adminDb.doc(
    `${businessPath}/billingReviews/monthly_${clientId}_2026-11`,
  );

  createdPaths.add(legacyRef.path);
  createdPaths.add(monthlyRef.path);
  createdPaths.add(reviewRef.path);

  await legacyRef.set({
    cleaningId: visits[0].firestoreId,
    clientId,
    clientName: "Integration Test Client",
    cleaningDate: visits[0].date,
    amountCharged: 200,
    actualHours: 3,
    helperPayout: 70,
    paid: false,
    paidDate: "",
    notes: "",
  });

  await completeCleaning(visits[1]);

  expect((await legacyRef.get()).exists).toBe(false);
  expect((await reviewRef.get()).exists).toBe(false);

  const monthlyPayment = (await monthlyRef.get()).data();

  expect(monthlyPayment?.paid).toBe(false);
  expect(monthlyPayment?.amountCharged).toBe(800);
  expect(monthlyPayment?.helperPayout).toBe(110);
  expect(monthlyPayment?.actualHours).toBe(6);

  const payments = await adminDb
    .collection(`${businessPath}/payments`)
    .where("clientId", "==", clientId)
    .get();

  expect(payments.size).toBe(1);

  const completedCleaning = await adminDb.doc(
    `${businessPath}/cleanings/${visits[1].firestoreId}`,
  ).get();

  expect(completedCleaning.data()?.status).toBe("Completed");
});

test("helper costs above monthly rate flag review without blocking completion", async () => {
  const { clientId, visits } = await seed(
    "Fixed Monthly",
    (id) => [
      makeCleaning(id, "2026-11-04", ["helper-a"], "Completed"),
      makeCleaning(id, "2026-11-18", ["helper-b"]),
    ],
  );

  await adminDb.doc(
    `${businessPath}/clients/${clientId}`,
  ).update({ monthlyRate: 100 });

  const paymentRef = adminDb.doc(
    `${businessPath}/payments/monthly_${clientId}_2026-11`,
  );
  const reviewRef = adminDb.doc(
    `${businessPath}/billingReviews/monthly_${clientId}_2026-11`,
  );

  createdPaths.add(paymentRef.path);
  createdPaths.add(reviewRef.path);

  await completeCleaning(visits[1]);

  const savedCleaning = await adminDb.doc(
    `${businessPath}/cleanings/${visits[1].firestoreId}`,
  ).get();

  expect(savedCleaning.data()?.status).toBe("Completed");
  expect((await paymentRef.get()).exists).toBe(false);

  const review = (await reviewRef.get()).data();

  expect(review?.status).toBe("Open");
  expect(review?.reason).toBe("MONTHLY_PAYOUT_EXCEEDS_CHARGE");
  expect(review?.clientId).toBe(clientId);

  const payments = await adminDb
    .collection(`${businessPath}/payments`)
    .where("clientId", "==", clientId)
    .get();

  expect(payments.size).toBe(0);
});

test("mom transfer saves to Firebase without changing invoices", async () => {
  const uniqueId = randomUUID();
  const periodEnd = "2026-11-29";

  const invoices: Payment[] = [
    {
      firestoreId: "mom-holladay-" + uniqueId,
      clientId: "holladay-test-client",
      clientName: "Holladay Dermatology",
      billingType: "Per Cleaning",
      cleaningId: "",
      cleaningDate: "2026-11-15",
      amountCharged: 310,
      actualHours: 3,
      helperPayout: 0,
      paid: true,
      paidDate: "2026-11-15",
      notes: "Historical payment",
    },
    {
      firestoreId: "mom-zineide-" + uniqueId,
      clientId: "zineide-test-client",
      clientName: "Zineide Melo",
      billingType: "Per Cleaning",
      cleaningId: "",
      cleaningDate: "2026-11-29",
      amountCharged: 140,
      actualHours: 3,
      helperPayout: 0,
      paid: false,
      paidDate: "",
      notes: "Awaiting payment",
    },
  ];

  const transferRef = adminDb.doc(
    businessPath + "/momTransfers/" + periodEnd,
  );
  createdPaths.add(transferRef.path);

  const batch = adminDb.batch();
  const invoiceRefs = invoices.map((invoice) => {
    if (!invoice.firestoreId) {
      throw new Error("Test invoice ID missing.");
    }

    const ref = adminDb.doc(
      businessPath + "/payments/" + invoice.firestoreId,
    );

    const { firestoreId: unusedId, ...data } = invoice;
    void unusedId;

    batch.set(ref, data);
    createdPaths.add(ref.path);

    return ref;
  });

  await batch.commit();

  const before = await Promise.all(
    invoiceRefs.map(async (ref) => (await ref.get()).data()),
  );

  const view = render(
    <MemberContext.Provider
      value={{ role: "admin", loadingRole: false, helpers: [] }}
    >
      <MomTransferTracker payments={invoices} />
    </MemberContext.Provider>,
  );

  try {
    await waitFor(() => {
      expect(view.getByText("Mom's Transfer")).toBeTruthy();
    });

    fireEvent.click(
      view.getByLabelText(/Holladay Dermatology/),
    );
    fireEvent.click(
      view.getByLabelText(/Zineide Melo/),
    );

    fireEvent.change(
      view.getByLabelText("Transfer period end"),
      { target: { value: periodEnd } },
    );

    fireEvent.change(
      view.getByLabelText("Date money reached you"),
      { target: { value: periodEnd } },
    );

    fireEvent.click(
      view.getByLabelText(/I confirm I received/),
    );

    fireEvent.click(
      view.getByRole("button", {
        name: "Record received transfer",
      }),
    );

    await waitFor(async () => {
      const saved = await transferRef.get();
      expect(saved.exists).toBe(true);
      expect(saved.data()?.receivedCents).toBe(35000);
    }, { timeout: 8000 });

    const savedTransfer = (await transferRef.get()).data();

    expect(savedTransfer?.collectedCents).toBe(45000);
    expect(savedTransfer?.momKeptCents).toBe(10000);
    expect(savedTransfer?.receivedCents).toBe(35000);
    expect(savedTransfer?.recordedBy).toBe(adminId);
    expect(savedTransfer?.transferDate).toBe(periodEnd);
    expect(savedTransfer?.paymentIds.sort()).toEqual(
      invoices.map((invoice) => invoice.firestoreId).sort(),
    );

    await waitFor(() => {
      expect(view.getByText("Saved Transfer History")).toBeTruthy();
      expect(
        view.getByText("No available payments to select."),
      ).toBeTruthy();
    });

    const after = await Promise.all(
      invoiceRefs.map(async (ref) => (await ref.get()).data()),
    );

    expect(after).toEqual(before);

    // Prevent an invoice from being used for another transfer.
    const { persistMomTransfer } = await import(
      "../src/components/MomTransferTracker"
    );
    const otherPeriod = "2026-12-13";
    const otherTransferRef = adminDb.doc(
      businessPath + "/momTransfers/" + otherPeriod,
    );
    const claimRefs = invoices.map((invoice) => {
      const ref = adminDb.doc(
        businessPath + "/momTransferClaims/" + invoice.firestoreId,
      );
      createdPaths.add(ref.path);
      return ref;
    });

    await expect(
      persistMomTransfer({
        periodEnd: otherPeriod,
        transferDate: otherPeriod,
        collectedCents: 31000,
        momKeptCents: 10000,
        receivedCents: 21000,
        paymentIds: [invoices[0].firestoreId!],
      }, adminId),
    ).rejects.toThrow(/already included/);

    expect((await otherTransferRef.get()).exists).toBe(false);
    expect((await claimRefs[0].get()).exists).toBe(true);
    expect((await claimRefs[1].get()).exists).toBe(true);
  } finally {
    view.unmount();
  }
});
