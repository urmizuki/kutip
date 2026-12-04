import { useEffect, useState } from "react";
import { parseList } from "../logic/parseList";
import type { Paste, Row, Warning } from "../logic/types";
import { SAMPLE_PASTES, SAMPLE_TEXT } from "./sample";

// The list reader (parseList) is still a stub, so the app runs on local sample
// data. When the real reader merges, this flips to false by itself and every
// screen starts using the API.
export const SAMPLE_MODE = parseList(SAMPLE_TEXT).length === 0;

// What the collection is called on screen. Sample until the bendahari sets their own.
export const COLLECTION = { club: "Koko club", title: "Kutipan Dis", perHead: 50 };

const STORE_KEY = "kutip.samplePastes.v2";
const CHANGED = "kutip:pastes";

export function readList(text: string): Row[] {
  if (SAMPLE_MODE) return SAMPLE_PASTES[SAMPLE_PASTES.length - 1].rows;
  return parseList(text);
}

export async function getPastes(): Promise<Paste[]> {
  if (SAMPLE_MODE) {
    const stored = localStorage.getItem(STORE_KEY);
    if (stored) {
      try {
        const pastes = JSON.parse(stored) as Paste[];
        if (Array.isArray(pastes) && pastes.length > 0) return pastes;
      } catch {
        // fall through and reseed
      }
    }
    const seed = SAMPLE_PASTES.slice(0, 2);
    localStorage.setItem(STORE_KEY, JSON.stringify(seed));
    return seed;
  }
  const res = await fetch("/api/pastes");
  if (!res.ok) throw new Error(apiError("load pastes", res.status));
  return (await res.json()) as Paste[];
}

export async function savePaste(text: string): Promise<Paste> {
  let paste: Paste;
  if (SAMPLE_MODE) {
    paste = { ...SAMPLE_PASTES[2], id: `sample-${Date.now()}`, pastedAt: new Date().toISOString() };
    localStorage.setItem(STORE_KEY, JSON.stringify([...(await getPastes()), paste]));
  } else {
    const res = await fetch("/api/pastes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) throw new Error(apiError("save the paste", res.status));
    paste = (await res.json()) as Paste;
  }
  window.dispatchEvent(new Event(CHANGED));
  return paste;
}

export function resetSample() {
  localStorage.removeItem(STORE_KEY);
  window.dispatchEvent(new Event(CHANGED));
}

/* Screens share one list of pastes; it reloads after a save or a sample reset. */
export function usePastes() {
  const [pastes, setPastes] = useState<Paste[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () =>
      getPastes()
        .then((p) => { if (alive) { setPastes(p); setError(null); } })
        .catch((e: unknown) => { if (alive) setError(e instanceof Error ? e.message : "Could not load the pastes."); });
    load();
    window.addEventListener(CHANGED, load);
    return () => { alive = false; window.removeEventListener(CHANGED, load); };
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
export function reminderText(rows: Row[]): string {
  const unpaid = unpaidNames(rows);
  const s = summary(rows);
  if (unpaid.length === 0) return `Semua dah bayar untuk ${COLLECTION.title}. Terima kasih semua!`;
  return [
    `${COLLECTION.title}: ${s.paid} daripada ${s.names} dah bayar. Terima kasih!`,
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

export function formatRM(n: number) {
  return `RM${n.toLocaleString("en-MY")}`;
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
