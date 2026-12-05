import { describe, it, expect, vi } from "vitest";
import { parseList, parseListAI } from "./parseList";
import { compareLists } from "./compareLists";
import type { Row } from "./types";

describe("starter", () => {
  it("returns arrays", () => {
    expect(parseList("")).toEqual([]);
    expect(compareLists([], [])).toEqual([]);
  });
});

describe("parseList — clean and numbered lines", () => {
  it("reads '3. Ali ✅ 50' as paid RM50", () => {
    expect(parseList("3. Ali ✅ 50")).toEqual([
      { name: "Ali", paid: true, amount: 50, raw: "3. Ali ✅ 50" },
    ]);
  });

  it("reads '1. Abu ❌' as unpaid with no amount", () => {
    const rows = parseList("1. Abu ❌");
    expect(rows[0]).toMatchObject({ name: "Abu", paid: false, amount: null });
  });

  it("reads '2) Siti RM10.50' with decimal amount", () => {
    const rows = parseList("2) Siti RM10.50 ✅");
    expect(rows[0]).toMatchObject({ name: "Siti", paid: true, amount: 10.5 });
  });

  it("ignores blank lines and keeps order", () => {
    const rows = parseList("1. Ali ✅ 5\n\n\n2. Abu ❌");
    expect(rows.map((r) => r.name)).toEqual(["Ali", "Abu"]);
  });

  it("strips WhatsApp bullet markers", () => {
    const rows = parseList("• Man ❌ 10\n- Dan ✅ dah bayar");
    expect(rows.map((r) => r.name)).toEqual(["Man", "Dan"]);
    expect(rows[1].paid).toBe(true);
  });

  it("ignores header lines like 'Name' / 'Senarai kutipan'", () => {
    const rows = parseList("Senarai kutipan minggu 7\n1. Ali ✅ 5");
    expect(rows.map((r) => r.name)).toEqual(["Ali"]);
  });

  it("keeps names that contain numbers (e.g. 'Ali 123')", () => {
    const rows = parseList("1. Ali 123 ✅ 50");
    expect(rows[0]).toMatchObject({ name: "Ali 123", paid: true, amount: 50 });
  });
});

describe("parseList — messy real-world lines", () => {
  it("reads 'Dah bayar' in Malay as paid", () => {
    expect(parseList("Rina dah bayar 20")[0]).toMatchObject({
      name: "Rina", paid: true, amount: 20,
    });
  });

  it("reads the typo 'dah byr 15' as paid", () => {
    expect(parseList("Kamal dah byr 15")[0]).toMatchObject({
      name: "Kamal", paid: true, amount: 15,
    });
  });

  it("reads 'blm bayar' as unpaid", () => {
    expect(parseList("Zul blm bayar")[0]).toMatchObject({
      name: "Zul", paid: false, amount: null,
    });
  });

  it("reads 'belum' without amount as unpaid", () => {
    expect(parseList("Pyan belum")[0]).toMatchObject({
      name: "Pyan", paid: false, amount: null,
    });
  });

  it("reads '✔️ paid rm10' (heavy emoji) as paid with amount", () => {
    expect(parseList("🙌✔️ Aina paid rm10 🙏")[0]).toMatchObject({
      name: "Aina", paid: true, amount: 10,
    });
  });

  it("reads 'mei ✅ RM 5' with space after RM", () => {
    expect(parseList("mei ✅ RM 5")[0]).toMatchObject({
      name: "mei", paid: true, amount: 5,
    });
  });

  it("reads 'Ali ✅ 50.00' with trailing zero decimals", () => {
    expect(parseList("Ali ✅ 50.00")[0]?.amount).toBe(50);
  });

  it("reads no-tick line 'Abu 20' as unpaid with amount", () => {
    expect(parseList("Abu 20")[0]).toMatchObject({
      name: "Abu", paid: false, amount: 20,
    });
  });

  it("reads '[x]' checkbox style as paid", () => {
    expect(parseList("[x] Lina 30")[0]).toMatchObject({
      name: "Lina", paid: true, amount: 30,
    });
  });

  it("reads '[ ]' checkbox style as unpaid", () => {
    expect(parseList("[ ] Omar 30")[0]).toMatchObject({
      name: "Omar", paid: false, amount: 30,
    });
  });

  it("reads 'sudah bayar ✅' as paid", () => {
    expect(parseList("4. Huda sudah bayar ✅ 25")[0]).toMatchObject({
      name: "Huda", paid: true, amount: 25,
    });
  });

  it("keeps duplicate name lines so compareLists can flag them", () => {
    const rows = parseList("3. Siti dah bayar RM25\n3. Siti ❌");
    expect(rows.map((r) => r.name)).toEqual(["Siti", "Siti"]);
    expect(rows[0].paid).toBe(true);
    expect(rows[1].paid).toBe(false);
  });

  it("handles a full messy multi-line paste", () => {
    const text = `*Kutipan minggu ini*
1. Ali ✅ 50
2. Abu ❌
3. Siti dah bayar RM20
4. Man belum
5. Aina ✔️ paid rm10 🙏
6. Pyan belum

7. Dan ✅ 15.50
`;
    const rows = parseList(text);
    expect(rows.map((r) => r.name)).toEqual(
      ["Ali", "Abu", "Siti", "Man", "Aina", "Pyan", "Dan"],
    );
    expect(rows.map((r) => r.paid)).toEqual(
      [true, false, true, false, true, false, true],
    );
    expect(rows.find((r) => r.name === "Dan")?.amount).toBe(15.5);
  });

  it("ignores a pure-emoji line and a 'tq all' line", () => {
    const rows = parseList("🙏🙏🙏\nTq semua!\nAli ✅ 5");
    expect(rows.map((r) => r.name)).toEqual(["Ali"]);
  });
});

describe("parseListAI — single-call AI with mocked client", () => {
  const aiJson = (rows: unknown[]): string => JSON.stringify(rows);

  it("parses a full messy list in one call, echoing raw lines", async () => {
    const aiClient = vi.fn().mockResolvedValue(
      aiJson([
        { name: "Rajesh a/l Kumar", paid: true, amount: 35, raw: "1. Rajesh a/l Kumar ✅ 35" },
        { name: "Nur Aisyah binti Rosli", paid: false, amount: null, raw: "2. Nur Aisyah binti Rosli belum" },
        { name: "Wei Jian (transfer)", paid: true, amount: 35.5, raw: "3. Wei Jian (transfer) RM 35.50 ✅" },
      ]),
    );
    const rows = await parseListAI(
      "1. Rajesh a/l Kumar ✅ 35\n2. Nur Aisyah binti Rosli belum\n3. Wei Jian (transfer) RM 35.50 ✅",
      aiClient,
    );
    expect(aiClient).toHaveBeenCalledTimes(1);
    expect(rows).toEqual([
      { name: "Rajesh a/l Kumar", paid: true, amount: 35, raw: "1. Rajesh a/l Kumar ✅ 35" },
      { name: "Nur Aisyah binti Rosli", paid: false, amount: null, raw: "2. Nur Aisyah binti Rosli belum" },
      { name: "Wei Jian (transfer)", paid: true, amount: 35.5, raw: "3. Wei Jian (transfer) RM 35.50 ✅" },
    ]);
  });

  it("sends the whole list in one prompt (not per-line)", async () => {
    const aiClient = vi.fn().mockResolvedValue(aiJson([]));
    const text = "1. Ali ✅ 50\n2. Abu ❌\n3. Siti dah bayar RM20";
    await parseListAI(text, aiClient);
    expect(aiClient).toHaveBeenCalledTimes(1);
    const prompt = aiClient.mock.calls[0][0] as string;
    expect(prompt).toContain("1. Ali ✅ 50");
    expect(prompt).toContain("3. Siti dah bayar RM20");
    expect(prompt).toContain("JSON");
  });

  it("drops rows that do not match the Row shape", async () => {
    const aiClient = vi.fn().mockResolvedValue(
      aiJson([
        { name: "Ali", paid: true, amount: 50, raw: "1. Ali ✅ 50" },
        { paid: true, amount: 10 }, // missing name
        { name: "No Amount", paid: "yes", amount: null }, // bad paid type
        { name: "Bad Amount", paid: true, amount: "RM50" }, // non-numeric amount
        { name: "   ", paid: false, amount: null }, // blank name
        { name: "Fine", paid: false, amount: null }, // amount omitted -> null
      ]),
    );
    const rows = await parseListAI("list", aiClient);
    expect(rows).toEqual([
      { name: "Ali", paid: true, amount: 50, raw: "1. Ali ✅ 50" },
      { name: "Fine", paid: false, amount: null, raw: "" },
    ]);
  });

  it("falls back to parseList when the AI call rejects", async () => {
    const aiClient = vi.fn().mockRejectedValue(new Error("network down"));
    const rows = await parseListAI("1. Ali ✅ 50\n2. Abu ❌", aiClient);
    expect(rows).toEqual([
      { name: "Ali", paid: true, amount: 50, raw: "1. Ali ✅ 50" },
      { name: "Abu", paid: false, amount: null, raw: "2. Abu ❌" },
    ]);
  });

  it("falls back to parseList on malformed JSON", async () => {
    const aiClient = vi.fn().mockResolvedValue("oops not json at all {");
    const rows = await parseListAI("1. Ali ✅ 50", aiClient);
    expect(rows).toEqual([
      { name: "Ali", paid: true, amount: 50, raw: "1. Ali ✅ 50" },
    ]);
  });

  it("falls back when the AI returns an empty array", async () => {
    const aiClient = vi.fn().mockResolvedValue(aiJson([]));
    const rows = await parseListAI("1. Ali ✅ 50", aiClient);
    expect(rows).toEqual([
      { name: "Ali", paid: true, amount: 50, raw: "1. Ali ✅ 50" },
    ]);
  });

  it("recovers an array wrapped in markdown fences or prose", async () => {
    const aiClient = vi.fn().mockResolvedValue(
      "Here you go:\n```json\n" +
        aiJson([{ name: "Ali", paid: true, amount: 50, raw: "1. Ali ✅ 50" }]) +
        "\n```",
    );
    const rows = await parseListAI("1. Ali ✅ 50", aiClient);
    expect(rows).toEqual([
      { name: "Ali", paid: true, amount: 50, raw: "1. Ali ✅ 50" },
    ]);
  });

  it("keeps both rows when the same name appears twice", async () => {
    const aiClient = vi.fn().mockResolvedValue(
      aiJson([
        { name: "Siti", paid: true, amount: 25, raw: "3. Siti dah bayar RM25" },
        { name: "Siti", paid: false, amount: null, raw: "3. Siti ❌" },
      ]),
    );
    const rows = await parseListAI("3. Siti dah bayar RM25\n3. Siti ❌", aiClient);
    expect(rows.map((r) => r.name)).toEqual(["Siti", "Siti"]);
  });

  it("never touches a real API key in tests", async () => {
    const aiClient = vi.fn().mockResolvedValue(aiJson([]));
    await parseListAI("1. Ali ✅ 50", aiClient);
    expect(aiClient).toHaveBeenCalledTimes(1); // injected client only
  });
});

describe("compareLists — warnings", () => {
  const row = (
    name: string,
    paid: boolean,
    amount: number | null,
  ): Row => ({ name, paid, amount, raw: name });

  it("warns when a name disappears between two pastes", () => {
    const warnings = compareLists(
      [row("Ali", true, 50), row("Abu", false, null)],
      [row("Ali", true, 50)],
    );
    expect(warnings).toEqual([{ type: "missing", name: "Abu" }]);
  });

  it("warns when a ✅ is removed (paid -> unpaid)", () => {
    const warnings = compareLists(
      [row("Ali", true, 50)],
      [row("Ali", false, 50)],
    );
    expect(warnings).toEqual([{
      type: "unticked", name: "Ali", before: "✅ RM50", after: "no tick",
    }]);
  });

  it("emits ONE unticked warning (not amount_changed) when a tick is removed and the amount disappears", () => {
    // Ali was ✅ 50 in the old paste; the repaste has just the name, tick
    // removed and no amount. One unticked warning only.
    const warnings = compareLists(
      [row("Ali", true, 50)],
      [row("Ali", false, null)],
    );
    expect(warnings).toEqual([{
      type: "unticked", name: "Ali", before: "✅ RM50", after: "no tick",
    }]);
    expect(warnings.filter((w) => w.type === "amount_changed")).toHaveLength(0);
  });

  it("formats a null old amount in the unticked warning as '✅ -'", () => {
    const warnings = compareLists(
      [row("Ali", true, null)],
      [row("Ali", false, null)],
    );
    expect(warnings).toEqual([{
      type: "unticked", name: "Ali", before: "✅ -", after: "no tick",
    }]);
  });

  it("emits only ONE unticked warning even with duplicate rows", () => {
    const warnings = compareLists(
      [row("Ali", true, 50)],
      [row("Ali", false, 50), row("Ali", false, 50)],
    );
    expect(warnings.filter((w) => w.type === "unticked")).toHaveLength(1);
  });

  it("does NOT warn when a member pays up (belum -> dah bayar)", () => {
    const warnings = compareLists(
      [row("Ali", false, 50)],
      [row("Ali", true, 50)],
    );
    expect(warnings).toEqual([]);
  });

  it("does NOT warn when a member pays up with a new amount (Abu ❌ -> ✅ 10)", () => {
    const warnings = compareLists(
      [row("Abu", false, null)],
      [row("Abu", true, 10)],
    );
    expect(warnings).toEqual([]);
  });

  it("warns when an amount changed, with RM prefix", () => {
    const warnings = compareLists(
      [row("Ali", true, 50)],
      [row("Ali", true, 55)],
    );
    expect(warnings).toEqual([{
      type: "amount_changed", name: "Ali", before: "RM50", after: "RM55",
    }]);
  });

  it("formats null amounts cleanly (RM vs -)", () => {
    const warnings = compareLists(
      [row("Ali", true, null)],
      [row("Ali", true, 20)],
    );
    expect(warnings).toEqual([{
      type: "amount_changed", name: "Ali", before: "-", after: "RM20",
    }]);
    const back = compareLists([row("Ali", true, 20)], [row("Ali", true, null)]);
    expect(back[0]).toMatchObject({ before: "RM20", after: "-" });
  });

  it("formats decimal amounts with RM prefix", () => {
    const warnings = compareLists(
      [row("Ali", true, 20)],
      [row("Ali", true, 25.5)],
    );
    expect(warnings[0]).toMatchObject({ before: "RM20", after: "RM25.5" });
  });

  it("warns for a duplicate name with 1-based line numbers", () => {
    const warnings = compareLists(
      [row("Ali", true, 50)],
      [row("Ali", true, 50), row("Ali", true, 50)],
    );
    expect(warnings).toEqual([
      { type: "duplicate", name: "Ali", after: "lines 1 and 2" },
    ]);
  });

  it("reports duplicate line numbers from a parsed paste (lines 3 and 4)", () => {
    const oldRows = parseList("1. Ali ✅ 50\n2. Abu ❌\n3. Siti dah bayar RM20");
    const newRows = parseList(
      "1. Ali ✅ 50\n2. Abu ❌\n3. Siti dah bayar RM25\n4. Siti ❌",
    );
    const warnings = compareLists(oldRows, newRows);
    expect(warnings).toContainEqual({
      type: "duplicate", name: "Siti", after: "lines 3 and 4",
    });
    expect(warnings).toContainEqual({
      type: "amount_changed", name: "Siti", before: "RM20", after: "RM25",
    });
  });

  it("warns for a brand new name", () => {
    const warnings = compareLists([], [row("Siti", true, 20)]);
    expect(warnings).toEqual([{ type: "new", name: "Siti" }]);
  });

  it("stays quiet when nothing changed", () => {
    expect(
      compareLists([row("Ali", true, 50)], [row("Ali", true, 50)]),
    ).toEqual([]);
  });

  it("treats 50 and 50.0 as the same amount", () => {
    expect(
      compareLists([row("Ali", true, 50)], [row("Ali", true, 50.0)]),
    ).toEqual([]);
  });

  it("handles one messy repaste end-to-end (AI rows, no warning for new payments)", () => {
    const oldRows: Row[] = [
      { name: "Ali", paid: true, amount: 50, raw: "1. Ali ✅ 50" },
      { name: "Abu", paid: false, amount: null, raw: "2. Abu ❌" },
      { name: "Siti", paid: true, amount: 20, raw: "3. Siti dah bayar RM20" },
    ];
    const newRows: Row[] = [
      { name: "Ali", paid: false, amount: 50, raw: "1. Ali ❌ 50" },
      { name: "Abu", paid: true, amount: 10, raw: "2. Abu ✅ 10" },
      { name: "Siti", paid: true, amount: 25, raw: "3. Siti dah bayar RM25" },
      { name: "Siti", paid: false, amount: null, raw: "4. Siti ❌" },
      { name: "Dan", paid: true, amount: 5, raw: "5. Dan ✅ 5" },
    ];
    const warnings = compareLists(oldRows, newRows);
    const types = warnings.map((w) => w.type).sort();
    // Ali unticked, Siti changed 20 -> 25 and duplicated, Dan is new.
    // Abu paying up (❌ -> ✅ 10) is NOT a warning.
    expect(types).toEqual(["amount_changed", "duplicate", "new", "unticked"]);
    expect(warnings).toContainEqual({
      type: "duplicate", name: "Siti", after: "lines 3 and 4",
    });
    expect(warnings.find((w) => w.type === "amount_changed")?.after).toBe("RM25");
  });
});
