import { useContext, useEffect, useState, type ReactNode } from "react";

import { useAuthState } from "react-firebase-hooks/auth";

import { auth } from "../firebase";
import {
  addClientRecord,
  deleteClientRecord,
  loadClients,
  syncExistingCleaningClientData,
  updateClientRecord,
} from "../services/clientRepository";
import type { Client } from "../types/client";
import { ClientContext } from "./ClientContext";
import { MemberContext } from "./MemberContext";

type ClientProviderProps = {
  children: ReactNode;
};

export function ClientProvider({ children }: ClientProviderProps) {
  const [clients, setClients] = useState<Client[]>([]);

  const [loadingClients, setLoadingClients] = useState(true);

  const [user] = useAuthState(auth);

  const memberContext = useContext(MemberContext);

  if (!memberContext) {
    throw new Error("MemberContext not found");
  }

  const { role, loadingRole } = memberContext;

  useEffect(() => {
    const loadSavedClients = async () => {
      if (loadingRole) {
        return;
      }

      if (!user || role !== "admin") {
        setClients([]);
        setLoadingClients(false);
        return;
      }

      setLoadingClients(true);

      try {
        const savedClients = await loadClients();

        setClients(savedClients);

        try {
          await syncExistingCleaningClientData(savedClients);
        } catch (error) {
          console.error("Failed to sync helper-safe cleaning details:", error);
        }
      } catch (error) {
        console.error("Failed to load clients:", error);

        setClients([]);
      } finally {
        setLoadingClients(false);
      }
    };

    void loadSavedClients();
  }, [user, role, loadingRole]);

  const addClient = async (client: Client) => {
    if (!user) {
      throw new Error("You must be logged in to add a client.");
    }

    if (role !== "admin") {
      throw new Error("Only an admin can add clients.");
    }

    if (!Number.isInteger(client.id)) {
      throw new Error("Client ID must be an integer.");
    }

    const savedClient = await addClientRecord(client);

    setClients((previousClients) => [...previousClients, savedClient]);
  };

  const updateClient = async (client: Client) => {
    if (!user) {
      throw new Error("You must be logged in to update a client.");
    }

    if (role !== "admin") {
      throw new Error("Only an admin can update clients.");
    }

    if (!client.firestoreId) {
      throw new Error("Client Firestore ID is missing.");
    }

    if (!Number.isInteger(client.id)) {
      throw new Error("Client ID must be an integer.");
    }

    const updatedClient = await updateClientRecord(client);

    setClients((previousClients) =>
      previousClients.map((savedClient) =>
        savedClient.firestoreId === client.firestoreId
          ? updatedClient
          : savedClient,
      ),
    );
  };

  const deleteClient = async (firestoreId: string) => {
    if (!user) {
      throw new Error("You must be logged in to delete a client.");
    }

    if (role !== "admin") {
      throw new Error("Only an admin can delete clients.");
    }

    await deleteClientRecord(firestoreId);

    setClients((previousClients) =>
      previousClients.filter((client) => client.firestoreId !== firestoreId),
    );
  };

  return (
    <ClientContext.Provider
      value={{
        clients,
        loadingClients,
        addClient,
        updateClient,
        deleteClient,
      }}
    >
      {children}
    </ClientContext.Provider>
  );
}
