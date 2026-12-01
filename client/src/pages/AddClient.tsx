import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";

import { ClientContext } from "../context/ClientContext";
import type { ClientFormState } from "../types/clientForm";
import AddClientFields from "../components/clients/AddClientFields";

const emptyClient: ClientFormState = {
  name: "",
  phone: "",
  address: "",
  gateCode: "",

  billingType: "Per Cleaning",

  pricePerCleaning: 0,

  biweeklyRate: 0,
  biweeklyAnchorDate: "",

  monthlyRate: 0,

  startDate: "",
  estimatedHours: 0,
  frequency: "Weekly",

  notes: "",
  pricingNotes: "",
  cleaningInstructions: "",

  assignedHelpers: [],
};

function AddClient() {
  const [client, setClient] = useState<ClientFormState>(emptyClient);

  const clientContext = useContext(ClientContext);

  const navigate = useNavigate();

  if (!clientContext) {
    throw new Error("ClientContext not found");
  }

  const { addClient } = clientContext;

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value } = e.target;

    let formattedValue: string | number = value;

    if (name === "phone") {
      const numbers = value.replace(/\D/g, "").slice(0, 10);

      if (numbers.length <= 3) {
        formattedValue = numbers;
      } else if (numbers.length <= 6) {
        formattedValue = `(${numbers.slice(0, 3)}) ${numbers.slice(3)}`;
      } else {
        formattedValue = `(${numbers.slice(0, 3)}) ${numbers.slice(
          3,
          6,
        )}-${numbers.slice(6)}`;
      }
    }

    if (
      name === "pricePerCleaning" ||
      name === "biweeklyRate" ||
      name === "monthlyRate" ||
      name === "estimatedHours"
    ) {
      formattedValue = Number(value);
    }

    setClient((previousClient) => ({
      ...previousClient,
      [name]: formattedValue,
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const name = client.name.trim();

    const address = client.address.trim();

    const gateCode = client.gateCode.trim();

    const notes = client.notes.trim();

    const pricingNotes = client.pricingNotes.trim();

    const cleaningInstructions = client.cleaningInstructions.trim();

    const phoneDigits = client.phone.replace(/\D/g, "");

    const validFrequencies = [
      "Weekly",
      "Twice Weekly",
      "Twice Monthly",
      "Monthly",
      "As Needed",
    ];

    if (name.length < 2 || name.length > 100) {
      alert("Client name must be between 2 and 100 characters.");

      return;
    }

    if (phoneDigits.length !== 10) {
      alert("Please enter a valid 10-digit phone number.");

      return;
    }

    if (address.length < 5 || address.length > 200) {
      alert("Please enter a valid address.");

      return;
    }

    if (gateCode.length > 50) {
      alert("Gate or garage code must be 50 characters or fewer.");

      return;
    }

    if (
      client.billingType !== "Per Cleaning" &&
      client.billingType !== "Biweekly" &&
      client.billingType !== "Fixed Monthly"
    ) {
      alert("Please select a valid billing type.");

      return;
    }

    if (
      client.billingType === "Per Cleaning" ||
      client.billingType === "Biweekly"
    ) {
      if (
        !Number.isFinite(client.pricePerCleaning) ||
        client.pricePerCleaning < 0.01 ||
        client.pricePerCleaning > 10000
      ) {
        alert("Price per cleaning must be between $0.01 and $10,000.");

        return;
      }
    }

    if (client.billingType === "Biweekly") {
      if (
        !Number.isFinite(client.biweeklyRate) ||
        client.biweeklyRate < 0.01 ||
        client.biweeklyRate > 50000
      ) {
        alert("Biweekly rate must be between $0.01 and $50,000.");

        return;
      }

      if (!/^\d{4}-\d{2}-\d{2}$/.test(client.biweeklyAnchorDate)) {
        alert("Please enter a valid biweekly anchor date.");

        return;
      }
    }

    if (client.billingType === "Fixed Monthly") {
      if (
        !Number.isFinite(client.monthlyRate) ||
        client.monthlyRate < 0.01 ||
        client.monthlyRate > 50000
      ) {
        alert("Monthly rate must be between $0.01 and $50,000.");

        return;
      }
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(client.startDate)) {
      alert("Please enter a valid start date.");

      return;
    }

    if (
      !Number.isFinite(client.estimatedHours) ||
      client.estimatedHours < 0.5 ||
      client.estimatedHours > 24
    ) {
      alert("Estimated hours must be between 0.5 and 24.");

      return;
    }

    if (!validFrequencies.includes(client.frequency)) {
      alert("Please select a valid frequency.");

      return;
    }

    if (notes.length > 1000) {
      alert("Admin notes must be 1,000 characters or fewer.");

      return;
    }

    if (pricingNotes.length > 1000) {
      alert("Pricing notes must be 1,000 characters or fewer.");

      return;
    }

    if (cleaningInstructions.length > 1000) {
      alert("Cleaning instructions must be 1,000 characters or fewer.");

      return;
    }

    await addClient({
      id: Date.now(),

      ...client,

      name,
      address,
      gateCode,
      notes,
      pricingNotes,
      cleaningInstructions,

      pricePerCleaning:
        client.billingType === "Per Cleaning" ||
        client.billingType === "Biweekly"
          ? client.pricePerCleaning
          : 0,

      biweeklyRate: client.billingType === "Biweekly" ? client.biweeklyRate : 0,

      biweeklyAnchorDate:
        client.billingType === "Biweekly" ? client.biweeklyAnchorDate : "",

      monthlyRate:
        client.billingType === "Fixed Monthly" ? client.monthlyRate : 0,

      helperNeeded: false,

      assignedHelpers: client.assignedHelpers,

      active: true,
    });

    setClient(emptyClient);

    navigate("/clients");
  };

  return (
    <div>
      <div className="mx-auto w-full max-w-2xl">
        <button
          onClick={() => navigate("/clients")}
          className="mb-4 text-sm font-semibold text-[var(--blue-dark)] hover:underline"
        >
          ← Back to Clients
        </button>
      </div>

      <div className="mb-6">
        <h1 className="text-3xl font-bold text-[var(--charcoal)]">
          Add Client
        </h1>

        <p className="mt-1 text-[var(--blue-dark)]">
          Create a new cleaning client.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="max-w-2xl rounded-lg border border-[var(--border-soft)] bg-[var(--card)] p-6 shadow"
      >
        <AddClientFields client={client} onChange={handleChange} />

        <button
          type="submit"
          className="w-full rounded-md bg-[var(--blue-dark)] px-4 py-3 font-medium text-white transition hover:bg-[var(--blue)]"
        >
          Save Client
        </button>
      </form>
    </div>
  );
}

export default AddClient;
