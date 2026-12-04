import type { Budget } from "../logic/types";
import { store } from "./store";

// Budget per CONTRACT.md: collected = members (summed from paid rows in the
// latest paste) + sponsors; spent = shop receipts; owedBack = member-paid
// receipts not yet repaid; balance = collected - spent.
export function budget(): Budget {
  const latest = store.pastes.at(-1);
  const seen = new Set<string>();
  let fromMembers = 0;
  for (const row of latest?.rows ?? []) {
    if (!row.paid || seen.has(row.name)) continue;
    seen.add(row.name);
    fromMembers += row.amount ?? 0;
  }

  const spent = store.spends.reduce((sum, s) => sum + s.total, 0);
  const owedBack = store.spends
    .filter((s) => s.paidBy !== "club" && !s.repaid)
    .reduce((sum, s) => sum + s.total, 0);

  const collected = fromMembers + store.fromSponsors;
  return {
    target: store.target,
    fromMembers,
    fromSponsors: store.fromSponsors,
    spent,
    owedBack,
    balance: collected - spent,
  };
}
