import { Pool, type QueryResult, type QueryResultRow } from "pg";
import type { Paste, Spend } from "../logic/types";

// PostgreSQL on Railway when DATABASE_URL is set; in-memory arrays otherwise
// (local dev without Postgres still works, data just resets on restart).

let pool: Pool | null = null;

if (process.env.DATABASE_URL) {
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.PGSSL === "disable" ? undefined : { rejectUnauthorized: false },
    max: 5,
  });
}

export const usingDb = () => pool !== null;

export async function ready(): Promise<void> {
  if (!pool) return;
  // one retry: Railway databases can take a moment on cold start
  for (let i = 0; i < 2; i++) {
    try {
      await pool.query(SCHEMA);
      await pool.query(BUDGET_SCHEMA);
      return;
    } catch (err) {
      if (i === 1) throw err;
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
}

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS pastes (
    id          TEXT PRIMARY KEY,
    collection  TEXT NOT NULL DEFAULT 'default',
    pasted_at   TIMESTAMPTZ NOT NULL,
    rows        JSONB NOT NULL,
    warnings    JSONB NOT NULL
  );
  CREATE INDEX IF NOT EXISTS pastes_collection_idx ON pastes (collection, pasted_at);
  CREATE TABLE IF NOT EXISTS spends (
    id        TEXT PRIMARY KEY,
    date      DATE NOT NULL,
    shop      TEXT NOT NULL,
    total     NUMERIC(12,2) NOT NULL,
    category  TEXT NOT NULL,
    paid_by   TEXT NOT NULL,
    repaid    BOOLEAN NOT NULL DEFAULT FALSE
  );
`;

// target / fromSponsors live in one-row settings so the bendahari's numbers
// survive restarts too.
const BUDGET_SCHEMA = `
  CREATE TABLE IF NOT EXISTS budget_settings (
    id             INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    target         NUMERIC(12,2) NOT NULL DEFAULT 0,
    from_sponsors  NUMERIC(12,2) NOT NULL DEFAULT 0
  );
  INSERT INTO budget_settings (id) VALUES (1) ON CONFLICT DO NOTHING;
`;

async function q<T extends QueryResultRow>(text: string, params?: unknown[]): Promise<QueryResult<T>> {
  return pool!.query<T>(text, params as never[]);
}

/* ---------------- pastes ---------------- */

export async function getPastes(collection: string): Promise<Paste[]> {
  if (!pool) return mem.pastes.filter((p) => p.collection === collection).map(({ collection: _c, ...p }) => p);
  const { rows } = await q<{ id: string; pasted_at: Date; rows: unknown; warnings: unknown }>(
    "SELECT id, pasted_at, rows, warnings FROM pastes WHERE collection = $1 ORDER BY pasted_at",
    [collection],
  );
  return rows.map((r) => ({
    id: r.id,
    pastedAt: r.pasted_at.toISOString(),
    rows: r.rows as Paste["rows"],
    warnings: r.warnings as Paste["warnings"],
  }));
}

export async function addPaste(collection: string, paste: Paste): Promise<void> {
  if (!pool) {
    mem.pastes.push({ ...paste, collection });
    return;
  }
  await q(
    "INSERT INTO pastes (id, collection, pasted_at, rows, warnings) VALUES ($1, $2, $3, $4, $5)",
    [paste.id, collection, paste.pastedAt, JSON.stringify(paste.rows), JSON.stringify(paste.warnings)],
  );
}

/* ---------------- spends ---------------- */

function spendOut(r: { id: string; date: Date; shop: string; total: string; category: string; paid_by: string; repaid: boolean }): Spend {
  return { id: r.id, date: r.date.toISOString().slice(0, 10), shop: r.shop, total: Number(r.total), category: r.category, paidBy: r.paid_by, repaid: r.repaid };
}

export async function getSpends(): Promise<Spend[]> {
  if (!pool) return mem.spends;
  const { rows } = await q<Parameters<typeof spendOut>[0]>("SELECT * FROM spends ORDER BY date, created_seq");
  return rows.map(spendOut);
}

export async function addSpend(spend: Spend): Promise<void> {
  if (!pool) {
    mem.spends.push(spend);
    return;
  }
  await q(
    "INSERT INTO spends (id, date, shop, total, category, paid_by, repaid) VALUES ($1, $2, $3, $4, $5, $6, $7)",
    [spend.id, spend.date, spend.shop, spend.total, spend.category, spend.paidBy, spend.repaid],
  );
}

export async function setRepaid(id: string, repaid: boolean): Promise<Spend | null> {
  if (!pool) {
    const spend = mem.spends.find((s) => s.id === id);
    if (!spend) return null;
    spend.repaid = repaid;
    return spend;
  }
  const { rows } = await q<Parameters<typeof spendOut>[0]>(
    "UPDATE spends SET repaid = $2 WHERE id = $1 RETURNING *",
    [id, repaid],
  );
  return rows[0] ? spendOut(rows[0]) : null;
}

/* ---------------- budget settings ---------------- */

export async function getBudgetSettings(): Promise<{ target: number; fromSponsors: number }> {
  if (!pool) return mem.settings;
  const { rows } = await q<{ target: string; from_sponsors: string }>("SELECT target, from_sponsors FROM budget_settings WHERE id = 1");
  return rows[0] ? { target: Number(rows[0].target), fromSponsors: Number(rows[0].from_sponsors) } : { target: 0, fromSponsors: 0 };
}

export async function setBudgetSettings(target: number, fromSponsors: number): Promise<void> {
  if (!pool) {
    mem.settings = { target, fromSponsors };
    return;
  }
  await q("UPDATE budget_settings SET target = $1, from_sponsors = $2 WHERE id = 1", [target, fromSponsors]);
}

/* ---------------- in-memory fallback (no DATABASE_URL) ---------------- */

type MemPaste = Paste & { collection: string };

export const mem = {
  pastes: [] as MemPaste[],
  spends: [] as Spend[],
  settings: { target: 0, fromSponsors: 0 },
};
