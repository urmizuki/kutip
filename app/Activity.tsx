import { useState } from "react";
import { allKutipanPastes, formatTime, setActiveKutipan, summary, useKutipan } from "./data";
import { CATEGORIES, formatMoney, SOURCES, useMoney, type MoneySource } from "./money";
import { navigate } from "./router";
import { In, Tile } from "./ui";

const SOURCE_LABEL = Object.fromEntries(SOURCES.map((s) => [s.id, s.label])) as Record<MoneySource, string>;

type Item = {
  key: string;
  at: number; // ms, for sorting
  icon: string;
  tone: "ok" | "warn" | "muted";
  title: string;
  sub: string;
  amount?: string;
  amountTone?: "ok" | "muted";
  onOpen?: () => void;
};

const day = (d: string) => new Date(`${d}T12:00:00`);
const short = (d: string) => day(d).toLocaleDateString("en-MY", { day: "numeric", month: "short" });

/* Everything that happened to the club's money and lists, newest first, like a bank's transactions. */
export default function Activity({ i }: { i: number }) {
  const book = useMoney();
  useKutipan();
  const [all, setAll] = useState(false);

  const items: Item[] = [
    ...book.income.map((x): Item => ({
      key: x.id, at: day(x.date).getTime(), icon: "person-plus", tone: "muted",
      title: x.from, sub: `${SOURCE_LABEL[x.source]} · ${short(x.date)}${x.note ? ` · ${x.note}` : ""}`,
      amount: `+${formatMoney(x.amount)}`, amountTone: "ok",
    })),
    ...book.spends.map((s): Item => ({
      key: s.id, at: day(s.date).getTime(), icon: "money", tone: "muted",
      title: s.shop, sub: `${CATEGORIES[s.category] ?? CATEGORIES.other} · ${short(s.date)}${s.paidBy !== "club" ? ` · paid by ${s.paidBy}` : ""}`,
      amount: `−${formatMoney(s.total)}`, amountTone: "muted",
    })),
    ...allKutipanPastes().flatMap(({ kutipan, pastes }) =>
      pastes.map((p, n): Item => {
        const s = summary(p.rows, kutipan.perHead);
        const w = n > 0 ? p.warnings.length : 0;
        return {
          key: p.id, at: new Date(p.pastedAt).getTime(), icon: w ? "alert" : "paste", tone: w ? "warn" : "muted",
          title: `${kutipan.title} · list pasted`, sub: `${formatTime(p.pastedAt)} · ${s.paid}/${s.names} paid${w ? ` · ${w} warning${w > 1 ? "s" : ""}` : ""}`,
          onOpen: () => { setActiveKutipan(kutipan.id); navigate(w ? "/app/warnings" : "/app/history"); },
        };
      }),
    ),
  ].sort((a, b) => b.at - a.at);

  const shown = all ? items : items.slice(0, 6);

  return (
    <In i={i} as="section" className="mt-12" aria-labelledby="activity">
      <div className="flex items-center justify-between">
        <h2 id="activity" className="a-h2">Activity</h2>
        {items.length > 6 ? (
          <button type="button" onClick={() => setAll(!all)} className="a-muted inline-flex min-h-11 items-center text-[14px] font-semibold hover:text-[var(--text)]">
            {all ? "Show less" : "See all"}
          </button>
        ) : null}
      </div>
      {items.length === 0 ? <p className="a-muted mt-2 text-[14px]">Pasted lists, receipts and money in will show here.</p> : null}
      <ul className="k-rows mt-1">
        {shown.map((it) => {
          const body = (
            <>
              <Tile icon={it.icon} tone={it.tone} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium">{it.title}</span>
                <span className="a-muted block truncate text-[13px]">{it.sub}</span>
              </span>
              {it.amount ? <span className={`a-num shrink-0 text-[15px] ${it.amountTone === "ok" ? "a-ok" : ""}`}>{it.amount}</span> : null}
            </>
          );
          return (
            <li key={it.key}>
              {it.onOpen
                ? <button type="button" onClick={it.onOpen} className="k-row a-press w-full text-left">{body}</button>
                : <div className="k-row">{body}</div>}
            </li>
          );
        })}
      </ul>
    </In>
  );
}
