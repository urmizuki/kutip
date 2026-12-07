import type { Row } from "./types";

export type Summary = { names: number; paid: number; unpaid: number; total: number };

// people, not lines: a name pasted twice counts once
/* perHead: a ticked name with no amount on its line ("5. Ali ✅", the price only in the title)
   paid the kutipan's per-person amount. */
export function summary(rows: Row[], perHead = 0): Summary {
  const byName = new Map<string, Row>();
  for (const r of rows) if (!byName.has(r.name) || r.paid) byName.set(r.name, r);
  const people = [...byName.values()];
  const paid = people.filter((r) => r.paid);
  return {
    names: people.length,
    paid: paid.length,
    unpaid: people.length - paid.length,
    total: paid.reduce((sum, r) => sum + (r.amount ?? perHead), 0),
  };
}
