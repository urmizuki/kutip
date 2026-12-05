import type { Paste, Row, Warning } from "../logic/types";

/* Sample data for the bendahari app, used until the list reader is merged (see data.ts).
   One story across three pastes of a RM50 koko club collection:
   - Paste 1 (Wed evening): 30 members, 7 have paid.
   - Paste 2 (Thu afternoon): 5 more paid, Nabila is on the list twice, Amirul ticked
     without an amount, and two new members joined.
   - Paste 3 (Thu night, the one "Read list" shows): Harith's line was pasted over,
     Puteri's tick is gone, Arjun's amount says 30, Amirul added his amount, Ng Kai Sern
     paid, and Hafiz joined. */

const ROSTER = [
  "Siti Nurhaliza", "Ahmad Faiz", "Nurul Aisyah", "Tan Wei Ling", "Arjun Menon",
  "Lim Jia Hao", "Nabila Kamarudin", "Farah Irdina", "Aiman Sulaiman", "Chloe Wong",
  "Rajesh Kumar", "Amirul Hakim", "Puteri Balqis", "Ng Kai Sern", "Siti Khadijah",
  "Danial Imran", "Priya Ramasamy", "Afiq Rosli", "Nur Alia", "Gan Wei Jie",
  "Harith Danial", "Lee Mei Xuan", "Nurain Izzati", "Chong Kah Weng", "Siti Aminah",
  "Arif Hamzah", "Tan Mei Fern", "Kavyaa Devi", "Zharif Adnan", "Nur Syafiqah",
];

type Entry = { name: string; paid: boolean; amount: number | null; how?: string };

// the ways members mark themselves paid in a chain list
const MARKS = ["✅", "dah bayar", "✅", "dh", "✅", "settle", "✅ (transfer)"];

function line(n: number, e: Entry): string {
  if (!e.paid) return `${n}. ${e.name}`;
  const mark = e.how ?? MARKS[ROSTER.indexOf(e.name) % MARKS.length] ?? "✅";
  return `${n}. ${e.name} ${mark}${e.amount === null ? "" : ` ${e.amount}`}`;
}

function toRows(entries: Entry[]): Row[] {
  return entries.map((e, i) => ({
    name: e.name,
    paid: e.paid,
    amount: e.paid ? e.amount : null,
    raw: line(i + 1, e),
  }));
}

const paidIn = (names: string[]) => (name: string): Entry =>
  names.includes(name) ? { name, paid: true, amount: 50 } : { name, paid: false, amount: null };

const P1_PAID = ROSTER.slice(0, 7);
const P2_PAID = [...P1_PAID, "Farah Irdina", "Aiman Sulaiman", "Chloe Wong", "Rajesh Kumar", "Puteri Balqis"];

const P1: Entry[] = ROSTER.map(paidIn(P1_PAID));

const P2: Entry[] = [
  ...ROSTER.map(paidIn(P2_PAID)).map((e) => (e.name === "Amirul Hakim" ? { ...e, paid: true, amount: null } : e)),
  { name: "Lingeshwaran Muniandy", paid: false, amount: null },
  { name: "Adibah Johari", paid: false, amount: null },
];
// someone pasted Nabila's line twice: lines 7 and 8
P2.splice(7, 0, { name: "Nabila Kamarudin", paid: true, amount: 50, how: "✅" });

const P3: Entry[] = P2
  .filter((e) => e.name !== "Harith Danial")
  .map((e) => {
    if (e.name === "Puteri Balqis") return { ...e, paid: false, amount: null };
    if (e.name === "Arjun Menon") return { ...e, amount: 30 };
    if (e.name === "Amirul Hakim") return { ...e, amount: 50 };
    if (e.name === "Ng Kai Sern") return { ...e, paid: true, amount: 50, how: "✅ 🙏" };
    return e;
  });
P3.push({ name: "Hafiz Osman", paid: false, amount: null });

const W2: Warning[] = [
  { type: "duplicate", name: "Nabila Kamarudin", after: "lines 7 and 8" },
  { type: "amount_changed", name: "Amirul Hakim", before: "RM50", after: "no amount" },
  { type: "new", name: "Lingeshwaran Muniandy" },
  { type: "new", name: "Adibah Johari" },
];

const W3: Warning[] = [
  { type: "missing", name: "Harith Danial", before: "22. Harith Danial" },
  { type: "unticked", name: "Puteri Balqis", before: "✅ RM50", after: "no tick" },
  { type: "amount_changed", name: "Arjun Menon", before: "RM50", after: "RM30" },
  { type: "duplicate", name: "Nabila Kamarudin", after: "lines 7 and 8" },
  { type: "new", name: "Hafiz Osman" },
];

export const SAMPLE_PASTES: Paste[] = [
  { id: "sample-1", pastedAt: "2026-12-03T18:40:00+08:00", rows: toRows(P1), warnings: [] },
  { id: "sample-2", pastedAt: "2026-12-04T15:12:00+08:00", rows: toRows(P2), warnings: W2 },
  { id: "sample-3", pastedAt: "2026-12-04T21:04:00+08:00", rows: toRows(P3), warnings: W3 },
];

// The chain list as it arrives in WhatsApp; it matches paste 3 line for line.
export const SAMPLE_TEXT = [
  "KUTIPAN KOKO DIS — RM50 SEORANG",
  "Bayar ke akaun bendahari, lepas tu tick nama sendiri & paste semula. Terima kasih 🙏",
  "",
  ...SAMPLE_PASTES[2].rows.map((r) => r.raw),
].join("\n");

/* Two older kutipan of the same club, so the switcher has something to show:
   a jersey order still collecting, and a trip where everyone has paid. */
function simple(names: string[], perHead: number, paid: number): Row[] {
  return names.map((name, i) => {
    const p = i < paid;
    return { name, paid: p, amount: p ? perHead : null, raw: p ? `${i + 1}. ${name} ✅ ${perHead}` : `${i + 1}. ${name}` };
  });
}

export type SampleKutipan = { id: string; club: string; title: string; perHead: number; createdAt: string; pastes: Paste[] };

export const SAMPLE_KUTIPAN: SampleKutipan[] = [
  { id: "k-dis", club: "Koko club", title: "Kutipan Dis", perHead: 50, createdAt: "2026-12-03T09:00:00+08:00", pastes: SAMPLE_PASTES.slice(0, 2) },
  {
    id: "k-jersi", club: "Koko club", title: "Jersi pasukan", perHead: 35, createdAt: "2026-11-18T10:00:00+08:00",
    pastes: [{ id: "jersi-1", pastedAt: "2026-11-25T20:15:00+08:00", rows: simple(ROSTER.slice(0, 20), 35, 16), warnings: [] }],
  },
  {
    id: "k-pd", club: "Koko club", title: "Trip Port Dickson", perHead: 120, createdAt: "2026-11-01T09:00:00+08:00",
    pastes: [{ id: "pd-1", pastedAt: "2026-11-20T21:30:00+08:00", rows: simple(ROSTER.slice(4, 22), 120, 18), warnings: [] }],
  },
];
