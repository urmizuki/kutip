import { Pool, type QueryResult, type QueryResultRow } from "pg";
import type { Paste, Spend } from "../logic/types";

// PostgreSQL on Railway when DATABASE_URL is set; in-memory arrays otherwise
// (local dev without Postgres still works, data just resets on restart).
// Everything a bendahari saves belongs to their account (owner_id); the admin can read all of it.

let pool: Pool | null = null;

if (process.env.DATABASE_URL) {
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.PGSSL === "disable" ? undefined : { rejectUnauthorized: false },
    max: 5,
  });
}

export const usingDb = () => pool !== null;

export type Role = "admin" | "bendahari";
export type User = { id: string; email: string; name: string; role: Role; createdAt: string };
export type Kutipan = { id: string; ownerId: string; club: string; title: string; perHead: number; createdAt: string };
export type MoneyIn = { id: string; date: string; source: string; from: string; amount: number; note?: string };

export async function ready(): Promise<void> {
  if (!pool) return;
  // one retry: Railway databases can take a moment on cold start
  for (let i = 0; i < 2; i++) {
    try {
      await pool.query(SCHEMA);
      return;
    } catch (err) {
      if (i === 1) throw err;
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
}

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id             TEXT PRIMARY KEY,
    email          TEXT NOT NULL UNIQUE,
    name           TEXT NOT NULL,
    password_hash  TEXT NOT NULL,
    role           TEXT NOT NULL CHECK (role IN ('admin', 'bendahari')),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash  TEXT PRIMARY KEY,
    user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at  TIMESTAMPTZ NOT NULL
  );
  CREATE TABLE IF NOT EXISTS kutipan (
    id          TEXT PRIMARY KEY,
    owner_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    club        TEXT NOT NULL,
    title       TEXT NOT NULL,
    per_head    NUMERIC(12,2) NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
  );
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
  ALTER TABLE spends ADD COLUMN IF NOT EXISTS owner_id TEXT;
  ALTER TABLE spends ADD COLUMN IF NOT EXISTS created_seq BIGSERIAL;
  ALTER TABLE spends ADD COLUMN IF NOT EXISTS receipt_id TEXT;
  CREATE TABLE IF NOT EXISTS money_in (
    id          TEXT PRIMARY KEY,
    owner_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date        DATE NOT NULL,
    source      TEXT NOT NULL,
    from_name   TEXT NOT NULL,
    amount      NUMERIC(12,2) NOT NULL,
    note        TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS receipts (
    id          TEXT PRIMARY KEY,
    owner_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    image       TEXT NOT NULL,        -- data URL the browser sent ("data:image/jpeg;base64,...")
    shop        TEXT NOT NULL,
    date        DATE NOT NULL,
    total       NUMERIC(12,2) NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
  );
`;

async function q<T extends QueryResultRow>(text: string, params?: unknown[]): Promise<QueryResult<T>> {
  return pool!.query<T>(text, params as never[]);
}

const iso = (d: Date | string) => (d instanceof Date ? d.toISOString() : new Date(d).toISOString());
const ymd = (d: Date | string) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10));

/* ---------------- users ---------------- */

type UserRow = { id: string; email: string; name: string; role: Role; created_at: Date; password_hash: string };
const userOut = (r: UserRow): User => ({ id: r.id, email: r.email, name: r.name, role: r.role, createdAt: iso(r.created_at) });

export async function findUserByEmail(email: string): Promise<(User & { passwordHash: string }) | null> {
  const e = email.trim().toLowerCase();
  if (!pool) {
    const u = mem.users.find((x) => x.email === e);
    return u ? { ...u } : null;
  }
  const { rows } = await q<UserRow>("SELECT * FROM users WHERE email = $1", [e]);
  return rows[0] ? { ...userOut(rows[0]), passwordHash: rows[0].password_hash } : null;
}

export async function findUserById(id: string): Promise<(User & { passwordHash: string }) | null> {
  if (!pool) {
    const u = mem.users.find((x) => x.id === id);
    return u ? { ...u } : null;
  }
  const { rows } = await q<UserRow>("SELECT * FROM users WHERE id = $1", [id]);
  return rows[0] ? { ...userOut(rows[0]), passwordHash: rows[0].password_hash } : null;
}

export async function createUser(u: { id: string; email: string; name: string; role: Role; passwordHash: string }): Promise<User> {
  const user = { id: u.id, email: u.email.trim().toLowerCase(), name: u.name.trim(), role: u.role, createdAt: new Date().toISOString() };
  if (!pool) {
    mem.users.push({ ...user, passwordHash: u.passwordHash });
    return user;
  }
  await q("INSERT INTO users (id, email, name, password_hash, role) VALUES ($1, $2, $3, $4, $5)", [user.id, user.email, user.name, u.passwordHash, user.role]);
  return user;
}

export async function setPassword(userId: string, passwordHash: string): Promise<void> {
  if (!pool) {
    const u = mem.users.find((x) => x.id === userId);
    if (u) u.passwordHash = passwordHash;
    return;
  }
  await q("UPDATE users SET password_hash = $2 WHERE id = $1", [userId, passwordHash]);
}

export async function listUsers(): Promise<User[]> {
  if (!pool) return mem.users.map(({ passwordHash: _p, ...u }) => u);
  const { rows } = await q<UserRow>("SELECT * FROM users ORDER BY created_at");
  return rows.map(userOut);
}

/* ---------------- sessions ---------------- */

export async function createSession(tokenHash: string, userId: string, days: number): Promise<void> {
  const expires = new Date(Date.now() + days * 86400_000);
  if (!pool) {
    mem.sessions.set(tokenHash, { userId, expires });
    return;
  }
  await q("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)", [tokenHash, userId, expires]);
}

export async function getSessionUser(tokenHash: string): Promise<User | null> {
  if (!pool) {
    const s = mem.sessions.get(tokenHash);
    if (!s || s.expires < new Date()) return null;
    const u = mem.users.find((x) => x.id === s.userId);
    return u ? { id: u.id, email: u.email, name: u.name, role: u.role, createdAt: u.createdAt } : null;
  }
  const { rows } = await q<UserRow>(
    "SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > now()",
    [tokenHash],
  );
  return rows[0] ? userOut(rows[0]) : null;
}

export async function deleteSession(tokenHash: string): Promise<void> {
  if (!pool) {
    mem.sessions.delete(tokenHash);
    return;
  }
  await q("DELETE FROM sessions WHERE token_hash = $1", [tokenHash]);
}

/* ---------------- kutipan ---------------- */

type KutipanRow = { id: string; owner_id: string; club: string; title: string; per_head: string; created_at: Date };
const kutipanOut = (r: KutipanRow): Kutipan => ({ id: r.id, ownerId: r.owner_id, club: r.club, title: r.title, perHead: Number(r.per_head), createdAt: iso(r.created_at) });

/* ownerId null = every account's (admin only) */
export async function listKutipan(ownerId: string | null): Promise<Kutipan[]> {
  if (!pool) return mem.kutipan.filter((k) => ownerId === null || k.ownerId === ownerId).slice().reverse();
  const { rows } = ownerId === null
    ? await q<KutipanRow>("SELECT * FROM kutipan ORDER BY created_at DESC")
    : await q<KutipanRow>("SELECT * FROM kutipan WHERE owner_id = $1 ORDER BY created_at DESC", [ownerId]);
  return rows.map(kutipanOut);
}

export async function getKutipan(id: string): Promise<Kutipan | null> {
  if (!pool) return mem.kutipan.find((k) => k.id === id) ?? null;
  const { rows } = await q<KutipanRow>("SELECT * FROM kutipan WHERE id = $1", [id]);
  return rows[0] ? kutipanOut(rows[0]) : null;
}

export async function addKutipan(k: Kutipan): Promise<void> {
  if (!pool) {
    mem.kutipan.push(k);
    return;
  }
  await q("INSERT INTO kutipan (id, owner_id, club, title, per_head, created_at) VALUES ($1, $2, $3, $4, $5, $6)", [k.id, k.ownerId, k.club, k.title, k.perHead, k.createdAt]);
}

/* ---------------- pastes ---------------- */

export async function getPastes(collection: string): Promise<Paste[]> {
  if (!pool) return mem.pastes.filter((p) => p.collection === collection).map(({ collection: _c, ...p }) => p);
  const { rows } = await q<{ id: string; pasted_at: Date; rows: unknown; warnings: unknown }>(
    "SELECT id, pasted_at, rows, warnings FROM pastes WHERE collection = $1 ORDER BY pasted_at",
    [collection],
  );
  return rows.map((r) => ({ id: r.id, pastedAt: iso(r.pasted_at), rows: r.rows as Paste["rows"], warnings: r.warnings as Paste["warnings"] }));
}

export async function addPaste(collection: string, paste: Paste): Promise<void> {
  if (!pool) {
    mem.pastes.push({ ...paste, collection });
    return;
  }
  await q("INSERT INTO pastes (id, collection, pasted_at, rows, warnings) VALUES ($1, $2, $3, $4, $5)", [
    paste.id, collection, paste.pastedAt, JSON.stringify(paste.rows), JSON.stringify(paste.warnings),
  ]);
}

/* ---------------- spends ---------------- */

type SpendRow = { id: string; date: Date; shop: string; total: string; category: string; paid_by: string; repaid: boolean; owner_id: string | null; receipt_id: string | null };
const spendOut = (r: SpendRow): Spend => ({ id: r.id, date: ymd(r.date), shop: r.shop, total: Number(r.total), category: r.category, paidBy: r.paid_by, repaid: r.repaid, ...(r.receipt_id ? { receiptId: r.receipt_id } : {}) });

export async function getSpends(ownerId: string | null): Promise<Spend[]> {
  if (!pool) return mem.spends.filter((s) => ownerId === null || s.ownerId === ownerId).map(({ ownerId: _o, ...s }) => s);
  const { rows } = ownerId === null
    ? await q<SpendRow>("SELECT * FROM spends ORDER BY date, created_seq")
    : await q<SpendRow>("SELECT * FROM spends WHERE owner_id = $1 ORDER BY date, created_seq", [ownerId]);
  return rows.map(spendOut);
}

export async function addSpend(spend: Spend, ownerId: string): Promise<void> {
  if (!pool) {
    mem.spends.push({ ...spend, ownerId });
    return;
  }
  await q("INSERT INTO spends (id, date, shop, total, category, paid_by, repaid, owner_id, receipt_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)", [
    spend.id, spend.date, spend.shop, spend.total, spend.category, spend.paidBy, spend.repaid, ownerId, spend.receiptId ?? null,
  ]);
}

/* ownerId null = admin, may change any */
export async function setRepaid(id: string, repaid: boolean, ownerId: string | null): Promise<Spend | null> {
  if (!pool) {
    const spend = mem.spends.find((s) => s.id === id && (ownerId === null || s.ownerId === ownerId));
    if (!spend) return null;
    spend.repaid = repaid;
    const { ownerId: _o, ...out } = spend;
    return out;
  }
  const { rows } = ownerId === null
    ? await q<SpendRow>("UPDATE spends SET repaid = $2 WHERE id = $1 RETURNING *", [id, repaid])
    : await q<SpendRow>("UPDATE spends SET repaid = $2 WHERE id = $1 AND owner_id = $3 RETURNING *", [id, repaid, ownerId]);
  return rows[0] ? spendOut(rows[0]) : null;
}

/* ---------------- receipts (shop receipt photos) ---------------- */

export type Receipt = { id: string; shop: string; date: string; total: number };
type ReceiptRow = { id: string; shop: string; date: Date; total: string; image: string };

const receiptOut = (r: ReceiptRow): Receipt => ({ id: r.id, shop: r.shop, date: ymd(r.date), total: Number(r.total) });

export async function addReceipt(receipt: Receipt, image: string, ownerId: string): Promise<void> {
  if (!pool) {
    mem.receipts.push({ ...receipt, image, ownerId });
    return;
  }
  await q("INSERT INTO receipts (id, owner_id, image, shop, date, total) VALUES ($1, $2, $3, $4, $5, $6)", [
    receipt.id, ownerId, image, receipt.shop, receipt.date, receipt.total,
  ]);
}

/* The saved photo, only for the account that read it (or the admin). */
export async function getReceipt(id: string, ownerId: string | null): Promise<{ receipt: Receipt; image: string } | null> {
  if (!pool) {
    const r = mem.receipts.find((x) => x.id === id && (ownerId === null || x.ownerId === ownerId));
    if (!r) return null;
    const { image, ownerId: _o, ...receipt } = r;
    return { receipt, image };
  }
  const { rows } = ownerId === null
    ? await q<ReceiptRow>("SELECT id, shop, date, total, image FROM receipts WHERE id = $1", [id])
    : await q<ReceiptRow>("SELECT id, shop, date, total, image FROM receipts WHERE id = $1 AND owner_id = $2", [id, ownerId]);
  if (!rows[0]) return null;
  return { receipt: receiptOut(rows[0]), image: rows[0].image };
}

/* The spend's receipt id, so GET /api/spends/:id/receipt can look it up with
   the spend's owner check; ownerId null = admin. */
export async function findSpend(id: string, ownerId: string | null): Promise<Spend | null> {
  const spends = await getSpends(ownerId);
  return spends.find((s) => s.id === id) ?? null;
}

/* ---------------- money in (sponsors, donations, grants) ---------------- */

type MoneyInRow = { id: string; date: Date; source: string; from_name: string; amount: string; note: string | null };
const moneyInOut = (r: MoneyInRow): MoneyIn => ({ id: r.id, date: ymd(r.date), source: r.source, from: r.from_name, amount: Number(r.amount), ...(r.note ? { note: r.note } : {}) });

export async function getMoneyIn(ownerId: string | null): Promise<MoneyIn[]> {
  if (!pool) return mem.moneyIn.filter((m) => ownerId === null || m.ownerId === ownerId).map(({ ownerId: _o, ...m }) => m);
  const { rows } = ownerId === null
    ? await q<MoneyInRow>("SELECT * FROM money_in ORDER BY date, created_at")
    : await q<MoneyInRow>("SELECT * FROM money_in WHERE owner_id = $1 ORDER BY date, created_at", [ownerId]);
  return rows.map(moneyInOut);
}

export async function addMoneyIn(item: MoneyIn, ownerId: string): Promise<void> {
  if (!pool) {
    mem.moneyIn.push({ ...item, ownerId });
    return;
  }
  await q("INSERT INTO money_in (id, owner_id, date, source, from_name, amount, note) VALUES ($1, $2, $3, $4, $5, $6, $7)", [
    item.id, ownerId, item.date, item.source, item.from, item.amount, item.note ?? null,
  ]);
}

/* ---------------- in-memory fallback (no DATABASE_URL) ---------------- */

type MemPaste = Paste & { collection: string };

export const mem = {
  users: [] as (User & { passwordHash: string })[],
  sessions: new Map<string, { userId: string; expires: Date }>(),
  kutipan: [] as Kutipan[],
  pastes: [] as MemPaste[],
  spends: [] as (Spend & { ownerId: string })[],
  moneyIn: [] as (MoneyIn & { ownerId: string })[],
  receipts: [] as (Receipt & { image: string; ownerId: string })[],
};
