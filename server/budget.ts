import type { Budget } from "../logic/types";
import { getMoneyIn, getPastes, getSpends, listKutipan } from "./store";

// Budget per CONTRACT.md, for one account (ownerId) or, for the admin, everyone (null):
// fromMembers = paid rows of each kutipan's latest paste (a name counts once);
// fromSponsors = sponsors, donations and grants; spent = shop receipts;
// owedBack = member-paid receipts not repaid yet; balance = collected - spent;
// target = every listed person paying their kutipan's amount.
export async function budget(ownerId: string | null): Promise<Budget> {
  const [kutipan, spends, moneyIn] = await Promise.all([listKutipan(ownerId), getSpends(ownerId), getMoneyIn(ownerId)]);

  let fromMembers = 0;
  let target = 0;
  for (const k of kutipan) {
    const latest = (await getPastes(k.id)).at(-1);
    const seen = new Set<string>();
    for (const row of latest?.rows ?? []) {
      if (seen.has(row.name)) continue;
      seen.add(row.name);
      target += k.perHead;
      if (row.paid) fromMembers += row.amount ?? k.perHead; // no amount on the line: the kutipan's price
    }
  }

  const fromSponsors = moneyIn.reduce((sum, m) => sum + m.amount, 0);
  const spent = spends.reduce((sum, s) => sum + s.total, 0);
  const owedBack = spends.filter((s) => s.paidBy !== "club" && !s.repaid).reduce((sum, s) => sum + s.total, 0);

  return { target, fromMembers, fromSponsors, spent, owedBack, balance: fromMembers + fromSponsors - spent };
}
