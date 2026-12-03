import { describe, it, expect } from "vitest";
import { parseList } from "./parseList";
import { compareLists } from "./compareLists";

describe("starter", () => {
  it("returns arrays", () => {
    expect(parseList("")).toEqual([]);
    expect(compareLists([], [])).toEqual([]);
  });
});

// TODO (Amsyar): add real cases here, e.g.
// it.todo("reads '3. Ali ✅ 50' as paid RM50");
// it.todo("warns when a name disappears between two pastes");
