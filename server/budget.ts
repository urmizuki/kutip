import type { Budget, Spend } from "../logic/types";
import { getBudgetSettings, getPastes, getSpends } from "./store";

// Budget per CONTRACT.md: collected = members (summed from paid rows in the
// latest paste of the collection) + sponsors; spent = shop receipts;
// owedBack = member-paid receipts not yet repaid; balance = collected - spent.
export async function budget(collection = "default"): Promise<Budget> {
  const [settings, pastes, spends] = await Promise.all([
    getBudgetSettings(),
    getPastes(collection),
    getSpends(),
  ]);

  const latest = pastes.at(-1);
  const seen = new Set<string>();
  let fromMembers = 0;
  for (const row of latest?.rows ?? []) {
    if (!row.paid || seen.has(row.name)) continue;
    seen.add(row.name);
    fromMembers += row.amount ?? 0;
  }

  const spent = spends.reduce((sum, s) => sum + s.total, 0);
  const owedBack = spends
    .filter((s) => s.paidBy !== "club" && !s.repaid)
    .reduce((sum, s) => sum + s.total, 0);

  const collected = fromMembers + settings.fromSponsors;
  return {
    target: settings.target,
    fromMembers,
    fromSponsors: settings.fromSponsors,
    spent,
    owedBack,
    balance: collected - spent,
  };
}

export type { Spend };
