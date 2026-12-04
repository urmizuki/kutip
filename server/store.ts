import type { Paste, Spend } from "../logic/types";

// TODO (Aqeel): replace this in-memory store with PostgreSQL on Railway.
// Data here is lost every time the server restarts.
export const store = {
  pastes: [] as Paste[],
  spends: [] as Spend[],
  // What the bendahari sets on the money page. Budget totals are computed
  // from these plus the pastes and spends (see budget.ts).
  target: 0,
  fromSponsors: 0,
};
