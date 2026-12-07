import { useEffect, useState } from "react";
import type { Spend } from "../logic/types";
import { api, SAMPLE_MODE } from "./data";
import { datasetFromUrl, moneyFixture } from "./dev/worstcase";

/* Money in and out of the club, for the overview on Home (and for Awang's Money page to reuse).
   Spends use the Spend shape from CONTRACT.md. Money that isn't member fees (a sponsor, a
   donation, a school grant) has no shape in the contract yet, so it lives here as MoneyIn
   until the team adds it there and Aqeel adds an endpoint for it. Until then both are kept in
   this browser, seeded with sample data. */

export type MoneySource = "sponsor" | "donation" | "grant" | "other";

export type MoneyIn = {
  id: string;
  date: string; // YYYY-MM-DD
  source: MoneySource;
  from: string; // who gave it: "Kedai Runcit Pak Mat", "HEP UPM"
  amount: number;
  note?: string;
};

export const SOURCES: { id: MoneySource; label: string }[] = [
  { id: "sponsor", label: "Sponsor" },
  { id: "donation", label: "Donation" },
  { id: "grant", label: "School grant" },
  { id: "other", label: "Other" },
];

export const CATEGORIES: Record<string, string> = {
  food: "Food & drinks",
  transport: "Transport",
  equipment: "Equipment",
  print: "Printing",
  stay: "Stay",
  other: "Other",
};

const DATASET = datasetFromUrl(); // dev only: ?data=worst|empty|one
const KEY = DATASET ? `kutip.money.v2.${DATASET}` : SAMPLE_MODE ? "kutip.money.v2" : "kutip.money.live.v1";
const CHANGED = "kutip:money";

/* ---------------- sample data, dated around today so "this month" always has some ---------------- */

function iso(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
// a day in this month, never later than today
function thisMonth(day: number) {
  const t = new Date();
  return iso(new Date(t.getFullYear(), t.getMonth(), Math.min(day, t.getDate())));
}
function lastMonth(day: number) {
  const t = new Date();
  return iso(new Date(t.getFullYear(), t.getMonth() - 1, day));
}

function sample(): { spends: Spend[]; income: MoneyIn[] } {
  return {
    spends: [
      { id: "s1", date: lastMonth(8), shop: "Bas sewa ke Stadium UPM", total: 150, category: "transport", paidBy: "club", repaid: true },
      { id: "s2", date: lastMonth(14), shop: "Mydin Seri Kembangan", total: 64.2, category: "food", paidBy: "club", repaid: true },
      { id: "s3", date: lastMonth(22), shop: "Kedai Cetak Serdang (banner)", total: 45, category: "print", paidBy: "club", repaid: true },
      { id: "s8", date: lastMonth(19), shop: "Chalet Teluk Kemang (trip PD)", total: 1500, category: "stay", paidBy: "club", repaid: true },
      { id: "s9", date: lastMonth(26), shop: "Kedai Jersi Kajang (20 jersi)", total: 520, category: "equipment", paidBy: "club", repaid: true },
      { id: "s4", date: thisMonth(1), shop: "Al-Ikhsan (cones and bibs)", total: 120, category: "equipment", paidBy: "club", repaid: true },
      { id: "s5", date: thisMonth(2), shop: "Kedai Cetak Serdang", total: 12.5, category: "print", paidBy: "Siti Nurhaliza", repaid: true },
      { id: "s6", date: thisMonth(3), shop: "Grab to the stadium", total: 38, category: "transport", paidBy: "Aiman Sulaiman", repaid: false },
      { id: "s7", date: thisMonth(4), shop: "Mydin Seri Kembangan", total: 86.4, category: "food", paidBy: "club", repaid: true },
    ],
    income: [
      { id: "i1", date: lastMonth(5), source: "grant", from: "HEP UPM", amount: 300, note: "Club activity grant" },
      { id: "i2", date: thisMonth(2), source: "sponsor", from: "Kedai Runcit Pak Mat", amount: 200, note: "Drinks for the tournament" },
      { id: "i3", date: thisMonth(4), source: "donation", from: "Alumni (Encik Hafiz)", amount: 50 },
    ],
  };
}

/* ---------------- store ---------------- */

type Book = { spends: Spend[]; income: MoneyIn[] };

function read(): Book {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const b = JSON.parse(raw) as Book;
      if (Array.isArray(b.spends) && Array.isArray(b.income)) return b;
    }
  } catch {
    // fall through and reseed
  }
  // real use starts with no money in or out; only what the bendahari adds
  const b = DATASET ? moneyFixture(DATASET) : SAMPLE_MODE ? sample() : { spends: [], income: [] };
  localStorage.setItem(KEY, JSON.stringify(b));
  return b;
}

function write(b: Book) {
  localStorage.setItem(KEY, JSON.stringify(b));
  window.dispatchEvent(new Event(CHANGED));
}

/* Live mode: this account's spends and money in, from the server. */
let liveBook: Book | null = null;
const isLive = () => !SAMPLE_MODE && !DATASET;

export async function refreshMoney() {
  if (!isLive()) return;
  const [s, i] = await Promise.all([api("/api/spends"), api("/api/money-in")]);
  if (!s.ok || !i.ok) return;
  liveBook = { spends: (await s.json()) as Spend[], income: (await i.json()) as MoneyIn[] };
  window.dispatchEvent(new Event(CHANGED));
}

export function forgetMoney() {
  liveBook = null;
  window.dispatchEvent(new Event(CHANGED));
}

export async function addMoneyIn(entry: Omit<MoneyIn, "id">): Promise<MoneyIn> {
  if (isLive()) {
    const res = await api("/api/money-in", { method: "POST", body: JSON.stringify(entry) });
    if (!res.ok) throw new Error("Could not save it. Check your connection and try again.");
    const item = (await res.json()) as MoneyIn;
    liveBook = { spends: liveBook?.spends ?? [], income: [...(liveBook?.income ?? []), item] };
    window.dispatchEvent(new Event(CHANGED));
    return item;
  }
  const item = { ...entry, from: entry.from.slice(0, 100), note: entry.note?.slice(0, 140), id: `in-${Date.now()}` };
  const b = read();
  write({ ...b, income: [...b.income, item] });
  return item;
}

/* A shop receipt the club (or a member) paid. repaid starts false; a club spend needs no paying back. */
export async function addSpend(entry: Omit<Spend, "id" | "repaid">): Promise<Spend> {
  if (isLive()) {
    const res = await api("/api/spends", { method: "POST", body: JSON.stringify(entry) });
    if (!res.ok) throw new Error(await errorOf(res, "Could not save it. Check your connection and try again."));
    const item = (await res.json()) as Spend;
    liveBook = { spends: [...(liveBook?.spends ?? []), item], income: liveBook?.income ?? [] };
    window.dispatchEvent(new Event(CHANGED));
    return item;
  }
  const item: Spend = { ...entry, shop: entry.shop.slice(0, 120), id: `sp-${Date.now()}`, repaid: false };
  const b = read();
  write({ ...b, spends: [...b.spends, item] });
  return item;
}

/* A member who paid for something got their money back (or the tap is undone). */
export async function setSpendRepaid(id: string, repaid: boolean): Promise<void> {
  if (isLive()) {
    const res = await api(`/api/spends/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ repaid }) });
    if (!res.ok) throw new Error(await errorOf(res, "Could not save it. Check your connection and try again."));
    if (liveBook) liveBook = { ...liveBook, spends: liveBook.spends.map((s) => (s.id === id ? { ...s, repaid } : s)) };
    window.dispatchEvent(new Event(CHANGED));
    return;
  }
  const b = read();
  write({ ...b, spends: b.spends.map((s) => (s.id === id ? { ...s, repaid } : s)) });
}

/* Receipt photos are read by ILMU on the server, so they only work when logged in. */
export const canReadReceipts = () => isLive();

export type ReadReceipt = { receiptId: string; shop: string; date: string; total: number };

/* Sends the photo (a data URL) to ILMU vision. null = it couldn't read the shop or total. */
export async function readReceipt(image: string): Promise<ReadReceipt | null> {
  const res = await api("/api/receipt", { method: "POST", body: JSON.stringify({ image }) });
  if (res.status === 422) return null;
  if (!res.ok) throw new Error(await errorOf(res, "Could not send the photo. Check your connection and try again."));
  return (await res.json()) as ReadReceipt;
}

/* The saved photo of a spend, as a data URL. */
export async function receiptImage(spendId: string): Promise<string> {
  const res = await api(`/api/spends/${encodeURIComponent(spendId)}/receipt`);
  if (!res.ok) throw new Error(await errorOf(res, "Could not load the receipt photo."));
  return ((await res.json()) as { image: string }).image;
}

async function errorOf(res: Response, fallback: string) {
  try {
    return ((await res.json()) as { error?: string }).error ?? fallback;
  } catch {
    return fallback;
  }
}

export function resetMoney() {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(CHANGED));
}

const EMPTY: Book = { spends: [], income: [] };
const current = (): Book => (isLive() ? liveBook ?? EMPTY : read());

export function useMoney(): Book {
  const [book, setBook] = useState<Book>(current);
  useEffect(() => {
    if (isLive() && !liveBook) void refreshMoney();
    const load = () => setBook(current());
    window.addEventListener(CHANGED, load);
    return () => window.removeEventListener(CHANGED, load);
  }, []);
  return book;
}

/* ---------------- numbers ---------------- */

export type Period = "month" | "all";

export function inPeriod(date: string, period: Period) {
  if (period === "all") return true;
  const t = new Date();
  return date.startsWith(`${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}`);
}

export function monthName(offset = 0) {
  const t = new Date();
  return new Date(t.getFullYear(), t.getMonth() + offset, 1).toLocaleDateString("en-MY", { month: "long" });
}

export type MoneySummary = {
  members: number; // fees from the current collection
  other: number; // sponsors, donations, grants
  moneyIn: number;
  spent: number;
  left: number;
  owedBack: number; // spends a member paid for and hasn't been paid back
  byCategory: { id: string; label: string; total: number }[];
};

export function moneySummary(book: Book, members: number, period: Period): MoneySummary {
  const spends = book.spends.filter((s) => inPeriod(s.date, period));
  const income = book.income.filter((i) => inPeriod(i.date, period));
  const other = round(income.reduce((s, i) => s + i.amount, 0));
  const spent = round(spends.reduce((s, x) => s + x.total, 0));
  const totals = new Map<string, number>();
  for (const s of spends) {
    const id = s.category in CATEGORIES ? s.category : "other"; // unknown categories group under Other
    totals.set(id, (totals.get(id) ?? 0) + s.total);
  }
  return {
    members,
    other,
    moneyIn: round(members + other),
    spent,
    left: round(members + other - spent),
    owedBack: round(book.spends.filter((s) => s.paidBy !== "club" && !s.repaid).reduce((t, s) => t + s.total, 0)),
    byCategory: [...totals]
      .map(([id, total]) => ({ id, label: CATEGORIES[id], total: round(total) }))
      .sort((a, b) => b.total - a.total),
  };
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}

/* one money format for the whole app */
export { formatRM as formatMoney } from "./data";
