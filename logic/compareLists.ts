import type { Row, Warning } from "./types";

// TODO (Amsyar): compare the previous paste with the new one.
// Warn when: a name disappeared ("missing"), a ✅ was removed ("unticked"),
// an amount changed ("amount_changed"), a name appears twice ("duplicate"), a name is new ("new").

function key(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

function fmt(amount: number | null): string {
  return amount === null ? "-" : String(amount);
}

export function compareLists(oldRows: Row[], newRows: Row[]): Warning[] {
  const warnings: Warning[] = [];

  // Duplicates in the new paste (case-insensitive).
  const counts = new Map<string, number>();
  for (const row of newRows) counts.set(key(row.name), (counts.get(key(row.name)) ?? 0) + 1);
  for (const [k, count] of counts) {
    if (count > 1) {
      const first = newRows.find((r) => key(r.name) === k)!;
      warnings.push({ type: "duplicate", name: first.name });
    }
  }

  // Duplicates in the old paste should not fire again — compare against the
  // first occurrence of each name.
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
      warnings.push({ type: "unticked", name: row.name });
    }
    if (old.amount !== row.amount) {
      warnings.push({
        type: "amount_changed",
        name: row.name,
        before: fmt(old.amount),
        after: fmt(row.amount),
      });
    }
  }

  for (const [k, old] of oldByName) {
    if (!newByName.has(k)) {
      warnings.push({ type: "missing", name: old.name });
    }
  }

  return warnings;
}
