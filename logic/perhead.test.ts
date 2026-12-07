import { describe, it, expect } from "vitest";
import { parseList } from "./parseList";
import { summary } from "./summary";

// A real chain list (Dec 2026): the price is only in the title, no amount on any line.
const LIST = `Dana Ahli Kelab - Aktiviti Tahunan (50 each)
1. alif - ✅
2. nurul - ✅
3. hakim - ✅
4. farah - ✅
5. danial -
6. syafiqah - ✅
7. izzat - ✅
8. amira - ✅
9. zulfiqar -
10. aisyah - ✅
11. hafiz - ✅
12. balqis - ✅
13. luqman - ✅
14. nadia -
15. irfan - ✅
16. qistina - ✅
17. aiman - ✅
18. humaira - ✅
19. khairul - ✅
20. sofia -
21. arif - ✅
22. sakinah - ✅
23. nazmi - ✅
24. anis - ✅
25. shahrul - ✅
26. athirah - ✅
27. faiz -
28. dayana - ✅
29. kamarul - ✅
30. zulaikha - ✅
31. haziq - ✅
32. yasmin - ✅`;

describe("price only in the title", () => {
  it("skips the title line and reads 32 members, 27 paid", () => {
    const rows = parseList(LIST);
    expect(rows).toHaveLength(32);
    expect(rows[0].name).toBe("alif");
    expect(rows.filter((r) => r.paid)).toHaveLength(27);
    expect(rows.filter((r) => !r.paid).map((r) => r.name)).toEqual(["danial", "zulfiqar", "nadia", "sofia", "faiz"]);
  });

  it("counts a tick with no amount as the kutipan's price", () => {
    const rows = parseList(LIST);
    expect(summary(rows, 50).total).toBe(27 * 50);
    expect(summary(rows).total).toBe(0); // no price known: nothing invented
  });

  it("keeps an amount written on the line", () => {
    const rows = parseList("1. Ali ✅ 30\n2. Abu ✅");
    expect(summary(rows, 50).total).toBe(80);
  });
});
