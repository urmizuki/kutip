import { describe, expect, it } from "vitest";
import { toRows } from "./read";

describe("toRows (ILMU's answer to rows)", () => {
  it("reads a plain JSON array", () => {
    expect(toRows('[{"name":"Ali","paid":true,"amount":50,"raw":"1. Ali ✅ 50"}]')).toEqual([{ name: "Ali", paid: true, amount: 50, raw: "1. Ali ✅ 50" }]);
  });
  it("reads an array inside a ```json fence with words around it", () => {
    expect(toRows('Here you go:\n```json\n[{"name":"Lim","paid":false,"amount":null}]\n```')).toEqual([{ name: "Lim", paid: false, amount: null, raw: "" }]);
  });
  it("drops rows that aren't rows and keeps the rest", () => {
    expect(toRows('[{"name":"","paid":true},{"name":"Siti","paid":"yes"},{"name":"Tan","paid":false,"amount":"50"}]')).toEqual([{ name: "Tan", paid: false, amount: null, raw: "" }]);
  });
  it("gives null for no array, broken JSON or no usable rows", () => {
    expect(toRows("Sorry, I can't help with that.")).toBeNull();
    expect(toRows('[{"name":"Ali",')).toBeNull();
    expect(toRows("[]")).toBeNull();
  });
});
