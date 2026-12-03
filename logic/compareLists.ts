import type { Row, Warning } from "./types";

// TODO (Amsyar): compare the previous paste with the new one.
// Warn when: a name disappeared ("missing"), a ✅ was removed ("unticked"),
// an amount changed ("amount_changed"), a name appears twice ("duplicate"), a name is new ("new").
export function compareLists(oldRows: Row[], newRows: Row[]): Warning[] {
  void oldRows;
  void newRows;
  return [];
}
