import { parseList } from "../logic/parseList";
import type { Paste, Row } from "../logic/types";
import { SAMPLE_PASTES, SAMPLE_TEXT } from "./sample";

// The list reader (parseList) is still a stub, so the app runs on local sample
// data. When the real reader merges, this flips to false by itself and every
// screen starts using the API.
export const SAMPLE_MODE = parseList(SAMPLE_TEXT).length === 0;

const STORE_KEY = "kutip.samplePastes";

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
    localStorage.setItem(STORE_KEY, JSON.stringify(SAMPLE_PASTES.slice(0, 2)));
    return SAMPLE_PASTES.slice(0, 2);
  }
  const res = await fetch("/api/pastes");
  if (!res.ok) throw new Error(apiError("load pastes", res.status));
  return (await res.json()) as Paste[];
}

export async function savePaste(text: string): Promise<Paste> {
  if (SAMPLE_MODE) {
    const fresh: Paste = {
      ...SAMPLE_PASTES[2],
      id: `sample-${Date.now()}`,
      pastedAt: new Date().toISOString(),
    };
    localStorage.setItem(STORE_KEY, JSON.stringify([...await getPastes(), fresh]));
    return fresh;
  }
  const res = await fetch("/api/pastes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) throw new Error(apiError("save the paste", res.status));
  return (await res.json()) as Paste;
}

export function resetSample() {
  localStorage.removeItem(STORE_KEY);
}

function apiError(action: string, status: number) {
  return `Could not ${action} (server answered ${status}). Check your connection and try again.`;
}

export type Summary = { names: number; paid: number; unpaid: number; total: number };

export function summary(rows: Row[]): Summary {
  const paid = rows.filter((r) => r.paid);
  return {
    names: rows.length,
    paid: paid.length,
    unpaid: rows.length - paid.length,
    total: paid.reduce((sum, r) => sum + (r.amount ?? 0), 0),
  };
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