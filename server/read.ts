import { buildParsePrompt, parseList } from "../logic/parseList";
import type { Row } from "../logic/types";
import { ilmuChat, type IlmuConfig } from "./ilmu";

/* Read a pasted list with ILMU, and know for certain whether ILMU's answer was used.
   Uses Amsyar's prompt; falls back to the rules reader (parseList) when ILMU errors, times out
   or returns something that isn't a list of rows. Logs the reason, never the list. */
export async function readWithIlmu(text: string, config: IlmuConfig | null): Promise<{ rows: Row[]; by: "ilmu" | "rules" }> {
  if (!config) {
    console.warn("read: no ILMU_API_KEY, using the rules reader");
    return { rows: parseList(text), by: "rules" };
  }
  const lines = text.split(/\r?\n/).filter((l) => l.trim()).length;
  const t0 = Date.now();
  try {
    const answer = await ilmuChat(config, buildParsePrompt(text));
    const rows = toRows(answer);
    if (!rows) {
      console.warn(`read: ILMU answered in ${Date.now() - t0} ms but not with usable rows (${lines} lines); rules reader used`);
      return { rows: parseList(text), by: "rules" };
    }
    console.log(`read: ILMU read ${lines} lines into ${rows.length} rows in ${Date.now() - t0} ms`);
    return { rows, by: "ilmu" };
  } catch (err) {
    const why = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    console.warn(`read: ILMU failed after ${Date.now() - t0} ms (${lines} lines): ${why}; rules reader used`);
    return { rows: parseList(text), by: "rules" };
  }
}

/* The JSON array in ILMU's answer, as rows; null if there isn't a usable one. */
export function toRows(answer: string): Row[] | null {
  const cleaned = answer.replace(/```(?:json)?/gi, "");
  const start = cleaned.indexOf("[");
  const end = cleaned.lastIndexOf("]");
  if (start === -1 || end <= start) return null;
  let data: unknown;
  try {
    data = JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
  if (!Array.isArray(data)) return null;
  const rows = data
    .filter((r): r is Record<string, unknown> => typeof r === "object" && r !== null)
    .filter((r) => typeof r.name === "string" && r.name.trim() !== "" && typeof r.paid === "boolean")
    .map((r) => ({
      name: String(r.name).trim().slice(0, 120),
      paid: r.paid as boolean,
      amount: typeof r.amount === "number" && Number.isFinite(r.amount) ? r.amount : null,
      raw: typeof r.raw === "string" ? r.raw.slice(0, 300) : "",
    }));
  return rows.length ? rows : null;
}
