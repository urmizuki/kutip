import type { Row, Warning } from "./types";

// Compare the previous paste with the new one (deterministic, no AI).
// Warn when: a name disappeared ("missing"), a ✅ was removed ("unticked"),
// an amount changed ("amount_changed"), a name appears twice ("duplicate"),
// a name is new ("new"). Paying up (unpaid -> paid) is good news, no warning.

function key(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

function fmt(amount: number | null): string {
  return amount === null ? "-" : `RM${amount}`;
}

export function compareLists(oldRows: Row[], newRows: Row[]): Warning[] {
  const warnings: Warning[] = [];

  // Duplicates in the new paste, reported with 1-based line numbers.
  const lastIndex = new Map<string, number>();
  newRows.forEach((row, i) => lastIndex.set(key(row.name), i + 1));
  const firstIndex = new Map<string, number>();
  for (let i = 0; i < newRows.length; i++) {
    const k = key(newRows[i].name);
    if (!firstIndex.has(k)) firstIndex.set(k, i + 1);
  }
  const seenDup = new Set<string>();
  for (const row of newRows) {
    const k = key(row.name);
    if (firstIndex.get(k) !== lastIndex.get(k) && !seenDup.has(k)) {
      seenDup.add(k);
      warnings.push({
        type: "duplicate",
        name: row.name,
        after: `lines ${firstIndex.get(k)} and ${lastIndex.get(k)}`,
      });
    }
  }

  // First occurrence of each name wins for comparison.
  const oldByName = new Map<string, Row>();
  for (const row of oldRows) {
    if (!oldByName.has(key(row.name))) oldByName.set(key(row.name), row);
  }
  const newByName = new Map<string, Row>();
  for (const row of newRows) {
    if (!newByName.has(key(row.name))) newByName.set(key(row.name), row);
  }

  for (const row of newRows) {
    const k = key(row.name);
    if (newByName.get(k) !== row) continue; // only compare the first occurrence

    const old = oldByName.get(k);
    if (!old) {
      warnings.push({ type: "new", name: row.name });
      continue;
    }
    if (old.paid && !row.paid) {
      // Tick removed: the unticked warning already says what happened, so no
      // amount_changed on top — show the old amount in `before` instead.
      warnings.push({
        type: "unticked",
        name: row.name,
        before: `✅ ${fmt(old.amount)}`,
        after: "no tick",
      });
    }
    // Newly paid (belum -> dah bayar): good news, no warnings at all —
    // including the amount going from null to a number as part of paying.
    if (old.paid && row.paid && old.amount !== row.amount) {
      warnings.push({
        type: "amount_changed",
        name: row.name,
        before: fmt(old.amount),
        after: fmt(row.amount),
      });
    }
    // old unpaid -> new paid: member settled up, no warning.
  }

  for (const [k, old] of oldByName) {
    if (!newByName.has(k)) {
      warnings.push({ type: "missing", name: old.name });
    }
  }

  return warnings;
}
