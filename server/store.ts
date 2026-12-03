import type { Paste, Spend } from "../logic/types";

// TODO (Aqeel): replace this in-memory store with PostgreSQL on Railway.
// Data here is lost every time the server restarts.
export const store = {
  pastes: [] as Paste[],
  spends: [] as Spend[],
};
