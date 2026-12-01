import type { Client } from "./client";

export type ClientFormState = Omit<
  Client,
  "id" | "helperNeeded" | "active" | "firestoreId"
>;

