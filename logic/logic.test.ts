import { describe, it, expect } from "vitest";
import { parseList } from "./parseList";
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
    expect(warnings).toEqual([{ type: "unticked", name: "Ali" }]);
  });

  it("warns when an amount changed", () => {
    const warnings = compareLists(
      [row("Ali", true, 50)],
      [row("Ali", true, 55)],
    );
    expect(warnings).toEqual([{
      type: "amount_changed", name: "Ali", before: "50", after: "55",
    }]);
  });

  it("warns for a duplicate name in the new paste", () => {
    const warnings = compareLists(
      [row("Ali", true, 50)],
      [row("ali", true, 50), row("ALI", true, 50)],
    );
    expect(warnings.map((w) => w.type)).toEqual(["duplicate"]);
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

  it("does not warn when amount goes null <-> 0-free equal values", () => {
    // 50 -> 50.0 is the same number, not a change.
    expect(
      compareLists(
        [row("Ali", true, 50)],
        [row("Ali", true, 50.0)],
      ),
    ).toEqual([]);
  });

  it("handles one messy repaste end-to-end", () => {
    const oldRows = parseList(
      "1. Ali ✅ 50\n2. Abu ❌\n3. Siti dah bayar RM20",
    );
    const newRows = parseList(
      "1. Ali ❌ 50\n2. Abu ✅ 10\n3. Siti dah bayar RM25\n3. Siti ❌\n4. Dan ✅ 5",
    );
    const warnings = compareLists(oldRows, newRows);
    const types = warnings.map((w) => w.type).sort();
    // Ali unticked, Abu's amount 0-set -> 10 changed, Siti changed 20 -> 25
    // and duplicated, Man disappeared, Dan is new.
    expect(types).toEqual([
      "amount_changed",
      "amount_changed",
      "duplicate",
      "new",
      "unticked",
    ]);
    expect(warnings.find((w) => w.type === "amount_changed" && w.name === "Siti")?.after)
      .toBe("25");
  });
});
