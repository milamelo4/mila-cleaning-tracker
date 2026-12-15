import { useContext } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { ClientContext } from "../context/ClientContext";
import { MemberContext } from "../context/MemberContext";
import ClientProfileSection from "../components/clients/ClientProfileSection";
import ClientCleaningInfoSection from "../components/clients/ClientCleaningInfoSection";
import ClientAccessNotesSections from "../components/clients/ClientAccessNotesSections";

function ClientDetails() {
  const navigate = useNavigate();
  const { clientId } = useParams();

  const clientContext =
    useContext(ClientContext);
  const memberContext =
    useContext(MemberContext);

  if (!memberContext) {
    throw new Error(
      "MemberContext not found"
    );
  }

  if (!clientContext) {
    throw new Error(
      "ClientContext not found"
    );
  }

  const { role } = memberContext;
  const { clients, deleteClient } =
    clientContext;

  const client = clients.find(
    (savedClient) =>
      savedClient.firestoreId === clientId
  );

  const hourlyEstimate =
    client && client.estimatedHours > 0
      ? client.pricePerCleaning /
        client.estimatedHours
      : 0;

  const formattedStartDate =
    client?.startDate
      ? new Date(
          `${client.startDate}T00:00:00`
        ).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      : "No start date";

  if (!client) {
    return (
      <div className="rounded-3xl border border-[var(--border-soft)] bg-[var(--card)] p-6 shadow-sm">
        <p className="text-[var(--charcoal)]">
          Client not found.
        </p>

        <button
          onClick={() =>
            navigate("/clients")
          }
          className="mt-4 rounded-2xl bg-[var(--blue-dark)] px-4 py-2 font-medium text-white transition hover:bg-[var(--blue-hover)]"
        >
          Back to Clients
        </button>
      </div>
    );
  }

  const monthlyEstimate = (() => {
    const price =
      client.pricePerCleaning || 0;

    switch (client.frequency) {
      case "Weekly":
        return price * 4;
      case "Twice Weekly":
        return price * 8;
      case "Twice Monthly":
        return price * 2;
      case "Monthly":
        return price;
      default:
        return 0;
    }
  })();

  return (
    <div className="space-y-5">
      <button
        onClick={() =>
          navigate("/clients")
        }
        className="text-sm font-semibold text-[var(--blue-dark)] hover:underline"
      >
        ← Back to Clients
      </button>

      <ClientProfileSection client={client} />

      <ClientCleaningInfoSection
        client={client}
        monthlyEstimate={monthlyEstimate}
        hourlyEstimate={hourlyEstimate}
        formattedStartDate={formattedStartDate}
      />

      <ClientAccessNotesSections client={client} />

      {role === "admin" && (
        <div className="mt-6 flex gap-3">
          <button
            onClick={() =>
              navigate(
                `/clients/${client.firestoreId}/edit`
              )
            }
            className="w-full rounded-xl bg-[var(--blue-dark)] py-3 font-medium text-white transition hover:bg-[var(--blue)]"
          >
            Edit Client
          </button>

          <button
            onClick={async () => {
              const confirmed =
                window.confirm(
                  `Delete ${client.name}? This cannot be undone.`
                );

              if (
                !confirmed ||
                !client.firestoreId
              ) {
                return;
              }

              await deleteClient(
                client.firestoreId
              );
              navigate("/clients");
            }}
            className="w-full rounded-xl border border-red-700 py-3 font-medium text-red-700 transition hover:bg-red-100"
          >
            Delete Client
          </button>
        </div>
      )}
    </div>
  );
}

export default ClientDetails;
