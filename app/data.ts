import { useEffect, useState } from "react";
import { parseList } from "../logic/parseList";
import type { Paste, Row, Warning } from "../logic/types";
import { datasetFromUrl, kutipanFixture } from "./dev/worstcase";
import { SAMPLE_KUTIPAN, SAMPLE_PASTES, SAMPLE_TEXT } from "./sample";

// The list reader (parseList) is still a stub, so the app runs on local sample
// data. When the real reader merges, this flips to false by itself and the pastes
// come from the API.
export const SAMPLE_MODE = parseList(SAMPLE_TEXT).length === 0;

/* ---------------- accounts (live mode) ---------------- */

export type Me = { id: string; email: string; name: string; role: "admin" | "bendahari" };
const AUTH = "kutip:auth";

/* Every server call: sends the login cookie; a 401 anywhere sends the app back to Log in. */
export async function api(path: string, init: RequestInit = {}): Promise<Response> {
  const res = await fetch(path, {
    credentials: "same-origin",
    ...init,
    headers: { ...(init.body ? { "Content-Type": "application/json" } : {}), ...(init.headers ?? {}) },
  });
  if (res.status === 401 && !path.startsWith("/api/auth/login")) window.dispatchEvent(new Event(AUTH));
  return res;
}

async function errorText(res: Response, fallback: string) {
  try {
    const j = (await res.json()) as { error?: string };
    return j.error ?? fallback;
  } catch {
    return fallback;
  }
}

export async function getMe(): Promise<Me | null> {
  const res = await api("/api/auth/me");
  return res.ok ? ((await res.json()) as Me) : null;
}

export async function logIn(email: string, password: string): Promise<Me> {
  const res = await api("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
  if (!res.ok) throw new Error(await errorText(res, "Could not log in. Check your connection and try again."));
  return (await res.json()) as Me;
}

export async function logOut() {
  await api("/api/auth/logout", { method: "POST" }).catch(() => undefined);
  forgetLiveData();
  window.dispatchEvent(new Event(AUTH));
}

/* The signed-in account, or null. "loading" until the first check answers. Sample and dev
   datasets need no login. */
export function useMe() {
  const [me, setMe] = useState<Me | null | "loading">(SAMPLE_MODE || DATASET ? null : "loading");
  useEffect(() => {
    if (SAMPLE_MODE || DATASET) return;
    let alive = true;
    const check = () => getMe().then((m) => { if (alive) setMe(m); }).catch(() => { if (alive) setMe(null); });
    check();
    window.addEventListener(AUTH, check);
    return () => { alive = false; window.removeEventListener(AUTH, check); };
  }, []);
  return { me, setMe };
}

/* A kutipan is one collection: "Kutipan Dis RM50", "Jersi pasukan RM35". The bendahari can run
   many; each keeps its own pastes. The contract has no shape for this yet, so the list of
   kutipan is kept in this browser; in API mode the pastes are asked for per kutipan
   (GET /api/pastes?collection=<id>, POST with { text, collectionId }) once the server supports it. */
export type Kutipan = { id: string; club: string; title: string; perHead: number; createdAt: string };

type Store = { kutipan: Kutipan[]; pastes: Record<string, Paste[]>; active: string };

// dev only: ?data=worst|empty|one swaps in a stress-test dataset under its own key
const DATASET = datasetFromUrl();
// live data and sample data never share a key, so old sample data in a browser can't leak into the real app
const STORE_KEY = DATASET ? `kutip.kutipan.v1.${DATASET}` : SAMPLE_MODE ? "kutip.kutipan.v1" : "kutip.kutipan.live.v1";
const CHANGED = "kutip:pastes";

function seed(): Store {
  if (DATASET) return kutipanFixture(DATASET);
  // real use starts empty: the bendahari names their first kutipan
  if (!SAMPLE_MODE) return { kutipan: [], pastes: {}, active: "" };
  return {
    kutipan: SAMPLE_KUTIPAN.map(({ pastes: _p, ...k }) => k),
    pastes: Object.fromEntries(SAMPLE_KUTIPAN.map((k) => [k.id, SAMPLE_MODE ? k.pastes : []])),
    active: SAMPLE_KUTIPAN[0].id,
  };
}

function load(): Store {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const st = JSON.parse(raw) as Store;
      if (Array.isArray(st.kutipan) && st.pastes && (st.kutipan.length === 0 || st.active)) return st;
    }
  } catch {
    // fall through and reseed
  }
  const st = seed();
  localStorage.setItem(STORE_KEY, JSON.stringify(st));
  return st;
}

function save(st: Store) {
  localStorage.setItem(STORE_KEY, JSON.stringify(st));
  window.dispatchEvent(new Event(CHANGED));
}

export function readList(text: string): Row[] {
  if (SAMPLE_MODE) return SAMPLE_PASTES[SAMPLE_PASTES.length - 1].rows;
  return parseList(text);
}

/* Who read the list, so the screen can say so honestly. */
export type ReadBy = "ilmu" | "rules" | "sample";

/* The ILMU model reads the whole pasted list on the server (POST /api/read -> Row[]); the key never
   reaches the browser. If the server or ILMU can't answer, Kutip's own reader is the backup. */
export async function readListAI(text: string): Promise<{ rows: Row[]; by: ReadBy }> {
  if (SAMPLE_MODE) return { rows: SAMPLE_PASTES[SAMPLE_PASTES.length - 1].rows, by: "sample" };
  try {
    const res = await api("/api/read", { method: "POST", body: JSON.stringify({ text }), signal: AbortSignal.timeout(40000) });
    if (res.ok) {
      const rows = (await res.json()) as Row[];
      // the server says whether ILMU read it or its own backup reader did
      if (Array.isArray(rows)) return { rows, by: res.headers.get("X-Read-By") === "ilmu" ? "ilmu" : "rules" };
    }
  } catch {
    // fall through to the backup reader
  }
  return { rows: parseList(text), by: "rules" };
}

/* ---------------- kutipan ---------------- */

/* Stands in before the first kutipan exists; screens check list.length and ask for one. */
export const NO_KUTIPAN: Kutipan = { id: "", club: "", title: "", perHead: 0, createdAt: "" };

const live = () => !SAMPLE_MODE && !DATASET;
let liveKutipan: Kutipan[] | null = null; // live mode: this account's kutipan, null until loaded
const ACTIVE_KEY = "kutip.active.v1"; // which kutipan is on screen, per device

export function getKutipan() {
  if (live()) {
    const list = liveKutipan ?? [];
    const active = list.find((k) => k.id === localStorage.getItem(ACTIVE_KEY)) ?? list[0] ?? NO_KUTIPAN;
    return { list, active, loaded: liveKutipan !== null };
  }
  const st = load();
  const active = st.kutipan.find((k) => k.id === st.active) ?? st.kutipan[0] ?? NO_KUTIPAN;
  return { list: st.kutipan, active, loaded: true };
}

/* Live mode: load this account's kutipan from the server. */
export async function refreshKutipan() {
  if (!live()) return;
  const res = await api("/api/kutipan");
  if (!res.ok) return;
  liveKutipan = ((await res.json()) as Kutipan[]).map(({ id, club, title, perHead, createdAt }) => ({ id, club, title, perHead, createdAt }));
  window.dispatchEvent(new Event(CHANGED));
}

/* After logging out: nothing of the last account stays on screen. */
function forgetLiveData() {
  liveKutipan = null;
  for (const k of Object.keys(liveCache)) delete liveCache[k];
  window.dispatchEvent(new Event(CHANGED));
}

export function setActiveKutipan(id: string) {
  if (live()) {
    localStorage.setItem(ACTIVE_KEY, id);
    window.dispatchEvent(new Event(CHANGED));
    return;
  }
  const st = load();
  if (st.kutipan.some((k) => k.id === id)) save({ ...st, active: id });
}

export async function createKutipan(input: { title: string; perHead: number; club?: string }): Promise<Kutipan> {
  if (live()) {
    const res = await api("/api/kutipan", {
      method: "POST",
      body: JSON.stringify({ title: input.title, perHead: input.perHead, club: input.club?.trim() || getKutipan().list[0]?.club || "My club" }),
    });
    if (!res.ok) throw new Error(await errorText(res, "Could not create the kutipan."));
    const k = (await res.json()) as Kutipan;
    liveKutipan = [{ id: k.id, club: k.club, title: k.title, perHead: k.perHead, createdAt: k.createdAt }, ...(liveKutipan ?? [])];
    liveCache[k.id] = [];
    localStorage.setItem(ACTIVE_KEY, k.id);
    window.dispatchEvent(new Event(CHANGED));
    return k;
  }
  const st = load();
  const k: Kutipan = {
    id: `k-${Date.now()}`,
    club: (input.club?.trim() || st.kutipan[0]?.club || "My club").slice(0, 80),
    title: input.title.trim().slice(0, 80),
    perHead: input.perHead,
    createdAt: new Date().toISOString(),
  };
  save({ kutipan: [k, ...st.kutipan], pastes: { ...st.pastes, [k.id]: [] }, active: k.id });
  return k;
}

/* The kutipan list and the one on screen; updates after a switch, a new kutipan or a save. */
export function useKutipan() {
  const [state, setState] = useState(getKutipan);
  useEffect(() => {
    const on = () => setState(getKutipan());
    window.addEventListener(CHANGED, on);
    return () => window.removeEventListener(CHANGED, on);
  }, []);
  return state;
}

/* Every kutipan with its latest paste, for the switcher and the club money totals. */
export function allKutipanPastes(): { kutipan: Kutipan; pastes: Paste[] }[] {
  if (live()) return (liveKutipan ?? []).map((k) => ({ kutipan: k, pastes: withKept(liveCache[k.id] ?? [], k.id) }));
  const st = load();
  return st.kutipan.map((k) => ({ kutipan: k, pastes: withKept(st.pastes[k.id] ?? [], k.id) }));
}

/* ---------------- payments kept when a re-paste loses them ---------------- */

/* A row that wasn't in the new paste as it was: its tick vanished or its line is gone. Kutip keeps the
   earlier payment, because in a chain list that is almost always someone pasting over another
   person's line, until the bendahari checks and counts them as belum. */
export type KeptRow = Row & { kept?: "tick" | "missing" };

const DECISIONS_KEY = "kutip.decisions.v1";
type Decisions = Record<string, Record<string, "belum">>; // kutipan id -> name -> decision

function readDecisions(): Decisions {
  try { return JSON.parse(localStorage.getItem(DECISIONS_KEY) ?? "{}") as Decisions; } catch { return {}; }
}

export function isBelum(kutipanId: string, name: string) {
  return readDecisions()[kutipanId]?.[name] === "belum";
}

/* The bendahari checked: this person really hasn't paid (or, undo, they had). */
export function setBelum(kutipanId: string, name: string, belum: boolean) {
  const all = readDecisions();
  const k = { ...(all[kutipanId] ?? {}) };
  if (belum) k[name] = "belum"; else delete k[name];
  localStorage.setItem(DECISIONS_KEY, JSON.stringify({ ...all, [kutipanId]: k }));
  window.dispatchEvent(new Event(CHANGED));
}

/* The rows that count for a paste, given the rows that counted before it. */
export function keepEarlier(before: KeptRow[] | null, rows: Row[], kutipanId: string): KeptRow[] {
  if (!before) return rows;
  const decided = readDecisions()[kutipanId] ?? {};
  const earlier = new Map<string, KeptRow>();
  for (const r of before) if (!earlier.has(r.name) || r.paid) earlier.set(r.name, r);
  const out: KeptRow[] = rows.map((r) => {
    const b = earlier.get(r.name);
    // the tick is gone but they had paid: keep the payment unless the bendahari said belum
    if (!r.paid && b?.paid && decided[r.name] !== "belum") return { ...r, paid: true, amount: b.amount, kept: "tick" };
    return r;
  });
  const now = new Set(rows.map((r) => r.name));
  for (const b of earlier.values()) {
    if (now.has(b.name)) continue;
    // the whole line is gone: keep the person on the list, as paid if they had paid
    const paid = b.paid && decided[b.name] !== "belum";
    out.push({ ...b, paid, amount: paid ? b.amount : null, kept: "missing" });
  }
  return out;
}

/* Every paste of a kutipan with its counting rows; the stored pastes stay exactly as pasted. */
export function withKept(pastes: Paste[], kutipanId: string): Paste[] {
  let before: KeptRow[] | null = null;
  return pastes.map((p) => {
    const rows = keepEarlier(before, p.rows, kutipanId);
    before = rows;
    return { ...p, rows };
  });
}

/* ---------------- pastes of the kutipan on screen ---------------- */

/* Live mode: each kutipan's pastes as last fetched from the server, so the card row, Club money
   and Activity can show every kutipan, not just the one on screen. */
const liveCache: Record<string, Paste[]> = {};

/* Fetch the pastes of every kutipan not fetched yet (once, when the app opens or a kutipan is added). */
export function usePrefetchAll() {
  const { list } = useKutipan();
  const ids = list.map((k) => k.id).join(",");
  useEffect(() => {
    if (SAMPLE_MODE || DATASET) return;
    const missing = list.filter((k) => !(k.id in liveCache));
    if (!missing.length) return;
    Promise.all(missing.map((k) => getPastes(k.id).catch(() => { liveCache[k.id] = []; return []; })))
      .then(() => window.dispatchEvent(new Event(CHANGED)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids]);
}

export async function getPastes(id = getKutipan().active.id): Promise<Paste[]> {
  if (!id) return [];
  if (SAMPLE_MODE) return load().pastes[id] ?? [];
  const res = await api(`/api/pastes?collection=${encodeURIComponent(id)}`);
  if (!res.ok) throw new Error(apiError("load pastes", res.status));
  const pastes = (await res.json()) as Paste[];
  liveCache[id] = pastes;
  return pastes;
}

export async function savePaste(text: string, rows?: Row[]): Promise<Paste> {
  const id = getKutipan().active.id;
  let paste: Paste;
  if (SAMPLE_MODE) {
    const st = load();
    const before = st.pastes[id] ?? [];
    // sample mode reads every list as paste 3; its warnings only make sense after an earlier paste
    paste = { ...SAMPLE_PASTES[2], id: `sample-${Date.now()}`, pastedAt: new Date().toISOString(), warnings: before.length ? SAMPLE_PASTES[2].warnings : [] };
    save({ ...st, pastes: { ...st.pastes, [id]: [...before, paste] } });
    return paste;
  }
  const res = await api("/api/pastes", {
    method: "POST",
    body: JSON.stringify({ text, collectionId: id }),
  });
  if (!res.ok) throw new Error(apiError("save the paste", res.status));
  paste = (await res.json()) as Paste;
  liveCache[id] = [...(liveCache[id] ?? []), paste];
  window.dispatchEvent(new Event(CHANGED));
  return paste;
}

export function resetSample() {
  localStorage.removeItem(STORE_KEY);
  localStorage.removeItem(DECISIONS_KEY);
  window.dispatchEvent(new Event(CHANGED));
}

/* Screens share the pastes of the kutipan on screen; they reload after a save, a switch or a reset. */
export function usePastes() {
  const [pastes, setPastes] = useState<Paste[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    const refresh = () =>
      getPastes()
        .then((p) => { if (alive) { setPastes(withKept(p, getKutipan().active.id)); setError(null); } })
        .catch((e: unknown) => { if (alive) setError(e instanceof Error ? e.message : "Could not load the pastes."); });
    refresh();
    window.addEventListener(CHANGED, refresh);
    return () => { alive = false; window.removeEventListener(CHANGED, refresh); };
  }, []);
  return { pastes, error };
}

function apiError(action: string, status: number) {
  return `Could not ${action} (server answered ${status}). Check your connection and try again.`;
}

/* ---------------- numbers and words ---------------- */

export type Summary = { names: number; paid: number; unpaid: number; total: number };

// people, not lines: a name pasted twice counts once
export function summary(rows: Row[]): Summary {
  const byName = new Map<string, Row>();
  for (const r of rows) if (!byName.has(r.name) || r.paid) byName.set(r.name, r);
  const people = [...byName.values()];
  const paid = people.filter((r) => r.paid);
  return {
    names: people.length,
    paid: paid.length,
    unpaid: people.length - paid.length,
    total: paid.reduce((sum, r) => sum + (r.amount ?? 0), 0),
  };
}

export function unpaidNames(rows: Row[]): string[] {
  return [...new Set(rows.filter((r) => !r.paid).map((r) => r.name))];
}

/* One WhatsApp message naming only the members who haven't paid yet. */
export function reminderText(rows: Row[], title = getKutipan().active.title): string {
  const unpaid = unpaidNames(rows);
  const s = summary(rows);
  if (unpaid.length === 0) return `Semua dah bayar untuk ${title}. Terima kasih semua!`;
  return [
    `${title}: ${s.paid} daripada ${s.names} dah bayar. Terima kasih!`,
    "",
    "Yang belum, boleh bayar bila senang ya:",
    ...unpaid.map((n, i) => `${i + 1}. ${n}`),
  ].join("\n");
}

/* A polite one-person message for a warning, or null when none is needed. */
export function warningMessage(w: Warning): string | null {
  switch (w.type) {
    case "missing": return `Hi ${w.name}, nama awak hilang dari list kutipan. Boleh tambah semula? Terima kasih!`;
    case "unticked": return `Hi ${w.name}, ✅ awak dah tiada dalam list terbaru. Dah bayar ke belum?`;
    case "amount_changed": return `Hi ${w.name}, jumlah awak dalam list berubah dari ${w.before ?? "?"} ke ${w.after ?? "?"}. Boleh sahkan?`;
    case "duplicate": return `Hi ${w.name}, nama awak ada dua kali dalam list. Boleh buang satu?`;
    default: return null;
  }
}

export async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/* RM50, RM1,250.50: thousands separated, sen always two digits when there are sen */
export function formatRM(n: number) {
  const whole = Number.isInteger(Math.round(n * 100) / 100);
  const sign = n < 0 && Math.abs(n) >= 0.005 ? "−" : ""; // −RM86.40, not RM-86.40
  return `${sign}RM${Math.abs(n).toLocaleString("en-MY", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })}`;
}

export function formatTime(iso: string) {
  const date = new Date(iso);
  const today = new Date();
  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

  const time = date.toLocaleTimeString("en-MY", { hour: "2-digit", minute: "2-digit", hour12: false });
  if (sameDay(date, today)) return `Today, ${time}`;

  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (sameDay(date, yesterday)) return `Yesterday, ${time}`;

  return `${date.toLocaleDateString("en-MY", { weekday: "short", day: "numeric", month: "short" })}, ${time}`;
}
