import type { Row } from "./types";

// Turn a pasted WhatsApp list into rows (CONTRACT.md Row shape).
// Deterministic rules first; parseListAI handles the messy lines via ILMU AI.

// Markers that mean paid / unpaid. WhatsApp copy-paste arrives with lots of noise.
const PAID_MARKERS = [
  "✅", "☑", "✔", "✓", "[x]", "(x)", "dah bayar", "dahbayar", "dh bayar",
  "dah byr", "da bayar", "sudah bayar", "dah paid", "paid", "lunas",
  "dah settlee", "dah settle", "settled", "done", "dah", "ok bayar", "dahx bayar",
];
const UNPAID_MARKERS = [
  "❌", "☐", "⬜", "◻", "✗", "✘", "[ ]", "( )", "belum bayar", "blm bayar",
  "belum", "blm", "x bayar", "tak bayar", "not paid", "unpaid", "pending",
];

// "Unpaid" wins if both appear (e.g. "dah bayar tapi x bagi duit" is rare; ❌ is the signal).
function detectPaid(line: string): boolean {
  const lower = line.toLowerCase();
  for (const m of UNPAID_MARKERS) {
    if (lower.includes(m)) return false;
  }
  for (const m of PAID_MARKERS) {
    if (lower.includes(m)) return true;
  }
  return false;
}

// Strip the list index ("1.", "2)", "3 -", "•", "-", "*", "[x]") and any WhatsApp
// forward header lines so they don't end up in the name.
function stripIndex(line: string): string {
  return line
    .replace(/^\s*(?:\d+\s*[.)\-:]|[*•▪●◦–—]\s*|[-]\s+)\s*/u, "")
    .replace(/^\s*\[[ xX]\]\s*/u, "")
    .replace(/^\s*\d{1,2}\/\d{1,2}(\/\d{2,4})?\s*/u, "")
    .trim();
}

// Emoji/symbols to keep because they carry payment status.
const TICK_CHARS = "✅☑✔✓❌✗✘";

// Strip emojis and decorative characters from a line, keeping tick marks.
function stripDecorations(line: string): string {
  const keep = new Set([...TICK_CHARS]);
  let out = "";
  for (const ch of line) {
    const isEmoji =
      !keep.has(ch) && /[\p{Extended_Pictographic}\u2600-\u27BF\uFE0F\u200D]/u.test(ch);
    out += isEmoji ? " " : ch;
  }
  return out.replace(/\s+/g, " ").trim();
}

// Currency-prefixed amounts ("RM20", "rm 5", "$10", "10 ringgit").
const CURRENCY_RE =
  /(?:rm|rp|rs\.?|₹|\$|myr)\s*(\d+(?:[.,]\d{1,2})?)|(\d+(?:[.,]\d{1,2})?)\s*(?:ringgit|rm|myr)/giu;
// Standalone numbers ("Abu 20") used only when no currency marker exists.
const BARE_NUMBER_RE = /(?:^|\s)(\d+(?:[.,]\d{1,2})?)(?=\s|$)/g;

// The amount is the last currency-marked number, else the last bare number.
function detectAmount(line: string): { amount: number | null; firstIndex: number } {
  const currency = [...line.matchAll(CURRENCY_RE)];
  if (currency.length > 0) {
    const last = currency[currency.length - 1];
    const num = last[1] ?? last[2];
    return { amount: parseAmount(num), firstIndex: currency[0].index ?? -1 };
  }
  const bare = [...line.matchAll(BARE_NUMBER_RE)];
  if (bare.length > 0) {
    const last = bare[bare.length - 1];
    return {
      amount: parseAmount(last[1]),
      firstIndex: last.index !== undefined ? last.index + last[0].indexOf(last[1]) : -1,
    };
  }
  return { amount: null, firstIndex: -1 };
}

function parseAmount(num: string): number | null {
  const normalized = num.replace(",", ".");
  const value = Number.parseFloat(normalized);
  return Number.isFinite(value) ? value : null;
}

// Remove emojis, decorative characters and stray separators from the name.
function cleanName(name: string): string {
  return name
    .replace(
      /[\p{Extended_Pictographic}\u2600-\u27BF\u2190-\u21FF\uFE0F\u200D]/gu,
      "",
    )
    .replace(/[:;|/\\]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[^\p{L}\p{N}@]+|[^\p{L}\p{N}@)]+$/gu, "");
}

// Lines that are headers / chatter, not members.
const NOISE_PATTERNS = [
  /^(?:name|senarai|list|ahli|members?|kutip(?:an)?|yuran|fee|bayaran|payment)\b/i,
  /^\W*week\s*\d+\W*$/i,
  // a title that states the price: "Dana Ahli Kelab (50 each)", "KUTIPAN — RM50 SEORANG"
  /\(\s*(?:rm\s*)?\d+(?:[.,]\d{1,2})?\s*(?:each|seorang|setiap orang|per (?:person|head|orang)|\/\s*(?:org|orang|pax))\s*\)/i,
  /^\W*(?:update|latest|terkini|pls|please|tq|terima kasih|thanks)\b/i,
  /^[^\p{L}\p{N}]*$/u, // only emojis / symbols / punctuation
];

function isNoise(line: string): boolean {
  return NOISE_PATTERNS.some((p) => p.test(line.trim()));
}

export function parseList(text: string): Row[] {
  const rows: Row[] = [];

  for (const rawLine of text.split(/\r?\n/)) {
    const raw = rawLine.trim();
    if (!raw || isNoise(raw)) continue;

    const stripped = stripIndex(stripDecorations(raw));
    if (!stripped || isNoise(stripped)) continue;

    const paid = detectPaid(raw);

    // The name is everything before the earliest structural token: the first
    // paid/unpaid marker or the amount. Everything after that is status/amount.
    const lower = stripped.toLowerCase();
    let cut = -1;
    for (const marker of [...PAID_MARKERS, ...UNPAID_MARKERS]) {
      const idx = lower.indexOf(marker);
      if (idx !== -1 && (cut === -1 || idx < cut)) cut = idx;
    }
    const { amount, firstIndex: amountIdx } = detectAmount(stripped);
    if (amountIdx !== -1 && (cut === -1 || amountIdx < cut)) cut = amountIdx;

    let namePart = cut === -1 ? stripped : stripped.slice(0, cut);
    let name = cleanName(namePart);

    // A tick/amount at the start of the line ("✔️ Aina paid rm10") leaves an
    // empty prefix — fall back to the remainder with markers/amount removed.
    if (!name && cut > -1) {
      const rest = stripped
        .slice(cut)
        .replace(CURRENCY_RE, " ")
        .replace(/\d+(?:[.,]\d{1,2})?/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      for (const marker of [...PAID_MARKERS, ...UNPAID_MARKERS]) {
        const idx = rest.toLowerCase().indexOf(marker);
        if (idx !== -1) {
          name = cleanName(
            rest.slice(0, idx) + " " + rest.slice(idx + marker.length),
          );
          break;
        }
      }
      if (!name) name = cleanName(rest);
    }
    // A trailing "paid"/"dah bayar" style word must not stay in the name.
    const wordMarkers = [...PAID_MARKERS, ...UNPAID_MARKERS].filter(
      (m) => /^[a-z][a-zx ]*$/i.test(m),
    );
    for (const marker of wordMarkers) {
      const re = new RegExp(`(^|\\s)${marker}(?=\\s|$)`, "gi");
      name = cleanName(name.replace(re, " "));
    }
    if (!name) continue;

    // Duplicate echoes of the same member are kept: compareLists needs to see
    // them to raise the "duplicate" warning.
    rows.push({ name, paid, amount, raw });
  }

  return rows;
}

// ---------------------------------------------------------------------------
// AI fallback (text only). One call for the whole list, asking for a JSON
// array of rows. The key comes from the environment, never from code.
// ---------------------------------------------------------------------------

export type AiClient = (prompt: string) => Promise<string>;

export function buildParsePrompt(text: string): string {
  return `You are parsing a WhatsApp payment-collection list pasted by a club treasurer.
Return ONLY a valid JSON array, no explanations, no markdown fences. Each element:
{"name": string, "paid": boolean, "amount": number | null, "raw": string}
where "raw" is the exact original line.

Rules:
- Ignore headers and instruction lines (e.g. "Bayar ke akaun bendahari...", deadlines, greetings). Extract only member rows.
- Treat ✅, ✔, "dah bayar", "dh", "settle", or "transfer" as paid: true. ❌, "belum", "blm" mean paid: false.
- Extract "amount" from the number after a tick or "RM" (e.g. "✅ 35", "RM 35.50"). Use null if no amount is present.
- Keep original name formatting including "a/l", "bin", "binti" (e.g. "Rajesh a/l Kumar"). Strip notes like "(transfer)" from the name.
- If the same name appears twice, output both rows. Duplicates are detected by the app.

List:
${text}`;
}

// Shape validation: drop rows that don't look like a Row.
function isValidAiRow(value: unknown): value is Row {
  if (typeof value !== "object" || value === null) return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.name === "string" &&
    row.name.trim().length > 0 &&
    typeof row.paid === "boolean" &&
    (typeof row.amount === "number" && Number.isFinite(row.amount) ||
      row.amount === null ||
      row.amount === undefined) &&
    (typeof row.raw === "string" || row.raw === undefined)
  );
}

// Some models wrap arrays in prose or markdown fences; pull out the array.
function extractJsonArray(answer: string): unknown[] | null {
  const start = answer.indexOf("[");
  const end = answer.lastIndexOf("]");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(answer.slice(start, end + 1)) as unknown[];
  } catch {
    return null;
  }
}

export async function parseListAI(
  text: string,
  aiClient: AiClient,
): Promise<Row[]> {
  try {
    const answer = await aiClient(buildParsePrompt(text));
    const array = extractJsonArray(answer);
    if (!array) throw new Error("AI returned no JSON array");
    const rows = array
      .filter(isValidAiRow)
      .map((row) => ({
        name: row.name.trim(),
        paid: row.paid,
        amount: typeof row.amount === "number" ? row.amount : null,
        raw: typeof row.raw === "string" ? row.raw : "",
      }));
    if (rows.length === 0) throw new Error("AI returned no valid rows");
    return rows;
  } catch {
    // AI unavailable or malformed output — fall back to deterministic parsing.
    return parseList(text);
  }
}

export function getIlmuApiKey(): string | undefined {
  return process.env.ILMU_API_KEY;
}
