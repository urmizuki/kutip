/* Dev-only datasets for stress-testing the screens (?data=worst | empty | one).
   Every value is something a real club could produce: long Malay names with bin/binti,
   a/l, Chinese surnames alone, a PIBG grant, a 312-member collection, sen amounts. */
import type { Paste, Row, Spend } from "../../logic/types";
import type { MoneyIn } from "../money";

export type Dataset = "worst" | "empty" | "one";

export function datasetFromUrl(): Dataset | null {
  if (!import.meta.env.DEV) return null;
  const d = new URLSearchParams(location.search).get("data");
  return d === "worst" || d === "empty" || d === "one" ? d : null;
}

const iso = (daysAgo: number) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d;
};
const ymd = (daysAgo: number) => {
  const d = iso(daysAgo);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const LONG_NAMES = [
  "Nur Aisyah Syafiqah binti Mohd Khairul Anuar",
  "S. Thevaraj a/l Subramaniam",
  "Lim",
  "Muhammad Amirul Hakimi bin Abdul Rahman",
  "Ng",
  "Wan Nur Izzati Insyirah binti Wan Ahmad Zulkarnain",
  "Jo",
  "Siti 🌸",
];

function rows(n: number, perHead: number, paid: number, amountOf?: (i: number) => number | null): Row[] {
  return Array.from({ length: n }, (_, i) => {
    const name = i < LONG_NAMES.length ? LONG_NAMES[i] : `Ahli ${i + 1}`;
    const p = i < paid;
    const amount = p ? (amountOf ? amountOf(i) : perHead) : null;
    return { name, paid: p, amount, raw: `${i + 1}. ${name}${p ? ` ✅ ${amount ?? ""}` : ""}` };
  });
}

type KStore = { kutipan: { id: string; club: string; title: string; perHead: number; createdAt: string }[]; pastes: Record<string, Paste[]>; active: string };

export function kutipanFixture(d: Dataset): KStore {
  if (d === "empty") {
    return { kutipan: [{ id: "e1", club: "Kelab", title: "Kutipan baru", perHead: 10, createdAt: iso(0).toISOString() }], pastes: { e1: [] }, active: "e1" };
  }
  if (d === "one") {
    const r = rows(1, 50, 1);
    return {
      kutipan: [{ id: "o1", club: "Kelab", title: "Yuran", perHead: 50, createdAt: iso(1).toISOString() }],
      pastes: { o1: [
        { id: "o1a", pastedAt: iso(1).toISOString(), rows: rows(1, 50, 0), warnings: [] },
        { id: "o1b", pastedAt: iso(0).toISOString(), rows: r, warnings: [{ type: "new", name: "Lim" }] },
      ] },
      active: "o1",
    };
  }
  // worst: a big collection with sen amounts, a very long title, many kutipan
  const big = rows(312, 50, 287, (i) => (i % 7 === 0 ? 50.5 : i === 3 ? 1250 : 50));
  const warn = LONG_NAMES.slice(0, 6).map((name, i) => ({
    type: (["missing", "unticked", "amount_changed", "duplicate", "new", "new"] as const)[i],
    name, before: i === 2 ? "RM50" : undefined, after: i === 2 ? "RM1,250.50" : undefined,
  }));
  const kutipan = [
    { id: "w1", club: "Kelab Kebudayaan dan Kesenian Fakulti Ekologi Manusia", title: "Kutipan Yuran Tahunan dan Sumbangan Majlis Makan Malam Kelab 2026/2027", perHead: 1250.5, createdAt: iso(3).toISOString() },
    { id: "w2", club: "Kelab", title: "Jo", perHead: 1, createdAt: iso(40).toISOString() },
    { id: "w3", club: "Kelab", title: "Trip 🏝️ Port Dickson (bas + chalet + makan)", perHead: 120, createdAt: iso(60).toISOString() },
    ...Array.from({ length: 9 }, (_, i) => ({ id: `w${i + 4}`, club: "Kelab", title: `Yuran bulan ${i + 1}`, perHead: 20, createdAt: iso(90 + i * 30).toISOString() })),
  ];
  return {
    kutipan,
    pastes: {
      w1: [
        { id: "w1a", pastedAt: iso(2).toISOString(), rows: big.map((r, i) => (i > 200 ? { ...r, paid: false, amount: null } : r)), warnings: [] },
        { id: "w1b", pastedAt: iso(0).toISOString(), rows: big, warnings: warn },
      ],
      w2: [{ id: "w2a", pastedAt: iso(40).toISOString(), rows: rows(2, 1, 2), warnings: [] }],
      w3: [{ id: "w3a", pastedAt: iso(55).toISOString(), rows: rows(40, 120, 40), warnings: [] }],
      ...Object.fromEntries(kutipan.slice(3).map((k) => [k.id, [] as Paste[]])),
    },
    active: "w1",
  };
}

export function moneyFixture(d: Dataset): { spends: Spend[]; income: MoneyIn[] } {
  if (d === "empty") return { spends: [], income: [] };
  if (d === "one") {
    return {
      spends: [{ id: "s1", date: ymd(0), shop: "Mydin", total: 0.01, category: "food", paidBy: "club", repaid: true }],
      income: [{ id: "i1", date: ymd(0), source: "donation", from: "Jo", amount: 1 }],
    };
  }
  const owers = LONG_NAMES.slice(0, 6);
  return {
    spends: [
      { id: "s1", date: ymd(0), shop: "Syarikat Percetakan & Pengiklanan Bintang Timur Sdn. Bhd. (No. Inv: INV-2026-0012345)", total: 12850.75, category: "print", paidBy: "club", repaid: true },
      ...owers.map((name, i): Spend => ({ id: `o${i}`, date: ymd(1), shop: "Grab", total: 18.4 + i, category: "transport", paidBy: name, repaid: false })),
      { id: "s2", date: ymd(1), shop: "Kedai", total: 0.5, category: "food", paidBy: "club", repaid: true },
      { id: "s3", date: ymd(2), shop: "Mydin", total: 99999.99, category: "sukan-dan-rekreasi-luar", paidBy: "club", repaid: true },
    ],
    income: [
      { id: "i1", date: ymd(0), source: "grant", from: "Persatuan Ibu Bapa dan Guru Sekolah Menengah Kebangsaan Seri Kembangan", amount: 125000, note: "Geran khas untuk pertandingan peringkat kebangsaan, termasuk pengangkutan dan penginapan" },
      { id: "i2", date: ymd(1), source: "sponsor", from: "Jo", amount: 0.5 },
    ],
  };
}
