import type { Row } from "./types";

// TODO (Amsyar): turn a pasted WhatsApp list into rows.
// Example line: "3. Ali ✅ 50"  ->  { name: "Ali", paid: true, amount: 50, raw: "3. Ali ✅ 50" }
// Handle emoji, "dah bayar", typos, missing amounts and blank lines. Test with real lists.
export function parseList(text: string): Row[] {
  void text;
  return [];
}
