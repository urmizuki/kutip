import type { Paste, Row } from "../logic/types";

// One member per line: [number, name, paid, amount]
type Line = [number, string, boolean, number | null];

function rows(lines: Line[]): Row[] {
  return lines.map(([n, name, paid, amount]) => ({
    name,
    paid,
    amount,
    raw: `${n}. ${name}${paid ? " \u2705" : " belum"}${amount === null ? "" : ` ${amount}`}`,
  }));
}

/* Paste 1: day 1. The list goes round, ten members have paid. */
const DAY_1: Line[] = [
  [1, "Siti Nurhaliza binti Omar", true, 50],
  [2, "Ahmad Faiz bin Roslan", true, 50],
  [3, "Nurul Aisyah binti Hamid", true, 50],
  [4, "Tan Wei Ling", true, 50],
  [5, "Arjun Menon", true, 50],
  [6, "Lim Jia Hao", true, 50],
  [7, "Nabila binti Kamarudin", true, 50],
  [8, "Farah Irdina binti Zulkifli", false, 50],
  [9, "Muhammad Aiman bin Sulaiman", false, 50],
  [10, "Chloe Wong Xin Yi", false, 50],
  [11, "Rajesh Kumar", false, 50],
  [12, "Amirul Hakim bin Tarmizi", false, 50],
  [13, "Puteri Balqis binti Aziz", false, 50],
  [14, "Ng Kai Sern", false, 50],
  [15, "Siti Khadijah binti Ismail", false, 50],
  [16, "Danial Imran bin Yusof", false, 50],
  [17, "Priya D/O Ramasamy", false, 50],
  [18, "Wan Muhammad Afiq bin Wan Rosli", false, 50],
  [19, "Nur Alia binti Shahrul", false, 50],
  [20, "Gan Wei Jie", false, 50],
  [21, "Harith Danial bin Anuar", false, 50],
  [22, "Lee Mei Xuan", false, 50],
  [23, "Nurain Izzati binti Lokman", false, 50],
  [24, "Chong Kah Weng", false, 50],
  [25, "Siti Aminah binti Rahim", false, 50],
  [26, "Arif Danial bin Hamzah", false, 50],
  [27, "Tan Mei Fern", false, 50],
  [28, "Kavyaa Devi a/p Selvam", false, 50],
  [29, "Muhammad Zharif bin Adnan", false, 50],
  [30, "Nur Syafiqah binti Kamarozaman", false, 50],
];

/* Paste 2: day 2, list posted again with edits. Five more paid, and members
   being members: one line misses the amount, one has the name twice, one is
   messy, and two brand-new names appear at the bottom. */
const DAY_2: Line[] = [
  [1, "Siti Nurhaliza binti Omar", true, 50],
  [2, "Ahmad Faiz bin Roslan", true, 50],
  [3, "Nurul Aisyah binti Hamid", true, 50],
  [4, "Tan Wei Ling", true, 50],
  [5, "Arjun Menon", true, 50],
  [6, "Lim Jia Hao", true, 50],
  [7, "Nabila binti Kamarudin", true, 50],
  [8, "Nabila binti Kamarudin", true, 50],
  [9, "Farah Irdina binti Zulkifli", true, 50],
  [10, "Muhammad Aiman bin Sulaiman", true, 50],
  [11, "Chloe Wong Xin Yi", true, 50],
  [12, "Rajesh Kumar", true, 50],
  [13, "Amirul Hakim bin Tarmizi", false, null],
  [14, "Puteri Balqis binti Aziz", true, 50],
  [15, "Ng Kai Sern", false, 50],
  [16, "Siti Khadijah binti Ismail", false, 50],
  [17, "Danial Imran bin Yusof", false, 50],
  [18, "Priya D/O Ramasamy", false, 50],
  [19, "Wan Muhammad Afiq bin Wan Rosli", false, 50],
  [20, "Nur Alia binti Shahrul", false, 50],
  [21, "Gan Wei Jie", false, 50],
  [22, "Harith Danial bin Anuar", false, 50],
  [23, "Lee Mei Xuan", false, 50],
  [24, "Nurain Izzati binti Lokman", false, 50],
  [25, "Chong Kah Weng", false, 50],
  [26, "Siti Aminah binti Rahim", false, 50],
  [27, "Arif Danial bin Hamzah", false, 50],
  [28, "Tan Mei Fern", false, 50],
  [29, "Kavyaa Devi a/p Selvam", false, 50],
  [30, "Muhammad Zharif bin Adnan", false, 50],
  [31, "Nur Syafiqah binti Kamarozaman", false, 50],
  [32, "Harith Danial bin Anuar", false, 50],
  [33, "Lingeshwaran a/l Muniandy", false, 50],
  [34, "Adibah binti Johari", false, 50],
];

/* Paste 3: day 2, later. P2 and P3 share the day so "Today" formats are easy
   to see; the real pastedAt comes from data.ts when it is saved. */
const PASTE_3: Line[] = [
  [1, "Siti Nurhaliza binti Omar", true, 50],
  [2, "Ahmad Faiz bin Roslan", true, 50],
  [3, "Nurul Aisyah binti Hamid", true, 50],
  [4, "Tan Wei Ling", true, 50],
  [5, "Arjun Menon", true, 50],
  [6, "Lim Jia Hao", true, 50],
  [7, "Nabila binti Kamarudin", true, 50],
  [8, "Nabila binti Kamarudin", true, 50],
  [9, "Farah Irdina binti Zulkifli", true, 50],
  [10, "Muhammad Aiman bin Sulaiman", true, 50],
  [11, "Chloe Wong Xin Yi", true, 50],
  [12, "Rajesh Kumar", true, 50],
  [13, "Amirul Hakim bin Tarmizi", true, 50],
  [14, "Puteri Balqis binti Aziz", true, 30],
  [15, "Ng Kai Sern", false, 50],
  [16, "Siti Khadijah binti Ismail", false, 50],
  [17, "Danial Imran bin Yusof", false, 50],
  [18, "Priya D/O Ramasamy", false, 50],
  [19, "Wan Muhammad Afiq bin Wan Rosli", false, 50],
  [20, "Nur Alia binti Shahrul", false, 50],
  [21, "Gan Wei Jie", false, 50],
  [22, "Harith Danial bin Anuar", false, 50],
  [23, "Lee Mei Xuan", false, 50],
  [24, "Nurain Izzati binti Lokman", false, 50],
  [25, "Chong Kah Weng", false, 50],
  [26, "Siti Aminah binti Rahim", false, 50],
  [27, "Arif Danial bin Hamzah", false, 50],
  [28, "Tan Mei Fern", false, 50],
  [29, "Kavyaa Devi a/p Selvam", false, 50],
  [30, "Muhammad Zharif bin Adnan", false, 50],
  [31, "Nur Syafiqah binti Kamarozaman", false, 50],
  [32, "Lingeshwaran a/l Muniandy", false, 50],
  [33, "Adibah binti Johari", false, 50],
  [34, "Hafiz Osman", false, 50],
];

// A WhatsApp chain list exactly as the bendahari receives it. The reader
// should survive the missed amount (line 13), the duplicate name (7/8), the
// stray emoji (20), the empty tick (15) and the noisy line (24).
export const SAMPLE_TEXT = [
  "KUTIPAN KOKO DIS \u2014 RM50 SEORANG",
  "Sekadar perkongsian. Sila reply list ini. Terima kasih \ud83d\ude4f",
  "",
  "1. Siti Nurhaliza binti Omar \u2705 50",
  "2. Ahmad Faiz bin Roslan \u2705 50",
  "3. Nurul Aisyah binti Hamid dah bayar 50",
  "4. Tan Wei Ling \u2705 50",
  "5. Arjun Menon \u2705 50 (transfer)",
  "6. Lim Jia Hao dh 50",
  "7. Nabila binti Kamarudin \u2705 50",
  "8. Nabila binti Kamarudin \u2705 50",
  "9. Farah Irdina binti Zulkifli \u2705 50",
  "10. Muhammad Aiman bin Sulaiman \u2705 50",
  "11. Chloe Wong Xin Yi \u2705 50",
  "12. Rajesh Kumar dah bayar 50",
  "13. Amirul Hakim bin Tarmizi \u2705",
  "14. Puteri Balqis binti Aziz \u2705 50",
  "15. Ng Kai Sern \u2713",
  "16. Siti Khadijah binti Ismail belum 50",
  "17. Danial Imran bin Yusof belum 50",
  "18. Priya D/O Ramasamy belum 50",
  "19. Wan Muhammad Afiq bin Wan Rosli belum 50",
  "20. Nur Alia binti Shahrul \ud83d\udcb0 belum 50",
  "21. Gan Wei Jie belum 50",
  "22. Harith Danial bin Anuar belum 50",
  "23. Lee Mei Xuan belum 50",
  "24. kalau semua bayar kami update, tgk group ya \ud83d\ude0a",
  "25. Chong Kah Weng belum 50",
  "26. Siti Aminah binti Rahim belum 50",
  "27. Arif Danial bin Hamzah belum 50",
  "28. Tan Mei Fern belum 50",
  "29. Kavyaa Devi a/p Selvam belum 50",
  "30. Muhammad Zharif bin Adnan belum 50",
  "31. Nur Syafiqah binti Kamarozaman belum 50",
  "32. Harith Danial bin Anuar belum 50",
  "33. Lingeshwaran a/l Muniandy baru masuk \u2014 belum 50",
  "34. Adibah binti Johari belum 50",
].join("\n");

export const SAMPLE_PASTES: Paste[] = [
  { id: "sample-1", pastedAt: "2026-12-03T18:40:00+08:00", rows: rows(DAY_1), warnings: [] },
  {
    id: "sample-2",
    pastedAt: "2026-12-04T15:12:00+08:00",
    rows: rows(DAY_2).map(fixRaw2),
    warnings: [
      { type: "new", name: "Harith Danial bin Anuar", after: "now on lines 22 and 32" },
      { type: "duplicate", name: "Nabila binti Kamarudin", after: "lines 7 and 8" },
      { type: "amount_changed", name: "Puteri Balqis binti Aziz", before: "RM50", after: "no amount" },
      { type: "new", name: "Lingeshwaran a/l Muniandy" },
      { type: "new", name: "Adibah binti Johari" },
    ],
  },
  {
    id: "sample-3",
    pastedAt: "2026-12-04T21:04:00+08:00",
    rows: rows(PASTE_3).map(fixRaw3),
    warnings: [
      { type: "missing", name: "Harith Danial bin Anuar" },
      { type: "unticked", name: "Puteri Balqis binti Aziz", before: "\u2705", after: "belum" },
      { type: "amount_changed", name: "Puteri Balqis binti Aziz", before: "RM50", after: "RM30" },
      { type: "duplicate", name: "Nabila binti Kamarudin", after: "lines 7 and 8" },
      { type: "new", name: "Hafiz Osman" },
    ],
  },
];

function fixRaw2(r: Row): Row {
  if (r.name === "Puteri Balqis binti Aziz") return { ...r, raw: "14. Puteri Balqis \u2705 50" };
  if (r.name === "Amirul Hakim bin Tarmizi") return { ...r, raw: "13. Amirul Hakim \u2705" };
  return r;
}

function fixRaw3(r: Row): Row {
  if (r.name === "Puteri Balqis binti Aziz") return { ...r, raw: "14. Puteri Balqis \u2705 30" };
  if (r.name === "Amirul Hakim bin Tarmizi") return { ...r, raw: "13. Amirul Hakim \u2705 50" };
  if (r.name === "Harith Danial bin Anuar") return { ...r, raw: "22. Harith Danial belum 50" };
  return r;
}