import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { addMoneyIn, formatMoney, inPeriod, moneySummary, monthName, SOURCES, useMoney, type MoneySource, type Period } from "./money";
import { allKutipanPastes, summary, useKutipan } from "./data";
import { Icon, In, Tile } from "./ui";

const SOURCE_LABEL = Object.fromEntries(SOURCES.map((s) => [s.id, s.label])) as Record<MoneySource, string>;
const SOURCE_ICON: Record<MoneySource, string> = { sponsor: "person-plus", donation: "money", grant: "rows", other: "plus" };

/* Home's club money overview: where the money came from and where it went, this month or all time. */
export default function ClubMoney({ i }: { i: number }) {
  const book = useMoney();
  useKutipan(); // re-render after a paste or a new kutipan
  const [period, setPeriod] = useState<Period>("month");
  const [adding, setAdding] = useState(false);
  const fees = allKutipanPastes()
    .map(({ pastes }) => pastes.at(-1))
    .filter((p): p is NonNullable<typeof p> => !!p && inPeriod(localDate(p.pastedAt), period));
  const members = fees.reduce((t, p) => t + summary(p.rows).total, 0);
  const m = moneySummary(book, members, period);
  const month = monthName();
  const maxCat = Math.max(1, ...m.byCategory.map((c) => c.total));
  const spentPct = m.moneyIn ? Math.min(100, (m.spent / m.moneyIn) * 100) : 0;
  const income = book.income
    .filter((x) => inPeriod(x.date, period))
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date));
  const owed = book.spends.filter((s) => s.paidBy !== "club" && !s.repaid);

  return (
    <In i={i} as="section" className="mt-10">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-[17px] font-semibold">Club money</h2>
        <div className="k-seg" role="group" aria-label="Show money for">
          <button type="button" aria-pressed={period === "month"} onClick={() => setPeriod("month")}>{month}</button>
          <button type="button" aria-pressed={period === "all"} onClick={() => setPeriod("all")}>All time</button>
        </div>
      </div>

      <div className="a-card overflow-hidden">
        {/* in, out and what's left, read top to bottom like a statement */}
        <div className="p-5 md:p-6">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[15px] font-semibold">Money in</span>
            <span className="a-num text-[20px] a-ok">+{formatMoney(m.moneyIn)}</span>
          </div>
          <p className="a-muted mt-0.5 text-[13.5px]">Members {formatMoney(m.members)} ({fees.length} kutipan) · Sponsors and others {formatMoney(m.other)}</p>

          <div className="mt-4 flex items-baseline justify-between gap-3">
            <span className="text-[15px] font-semibold">Spent {period === "month" ? "so far" : ""}</span>
            <span className="a-num text-[20px]">−{formatMoney(m.spent)}</span>
          </div>
          <div className="k-split mt-2" role="img" aria-label={`${Math.round(spentPct)}% of the money in is spent`}>
            <span style={{ width: `${spentPct}%` }} />
          </div>

          <div className="mt-4 flex items-end justify-between gap-3 border-t a-line pt-4">
            <span className="a-muted text-[14px]">Left {period === "month" ? "this month" : "in the club"}</span>
            <span className="a-num text-[34px] leading-none">{formatMoney(m.left)}</span>
          </div>
        </div>

        {/* spending by category */}
        {m.byCategory.length ? (
          <div className="border-t a-line px-5 py-4 md:px-6">
            <p className="mb-2.5 text-[14px] font-semibold">Where it went</p>
            <ul className="flex flex-col gap-2.5">
              {m.byCategory.map((c) => (
                <li key={c.id} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 text-[14px]">
                  <span>{c.label}</span>
                  <span className="a-num">{formatMoney(c.total)}</span>
                  <span className="k-catbar col-span-2"><span style={{ width: `${(c.total / maxCat) * 100}%` }} /></span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="a-muted border-t a-line px-5 py-4 text-[14px] md:px-6">Nothing spent in {month} yet.</p>
        )}

        {owed.length ? (
          <div className="flex items-center gap-3 border-t a-line px-5 py-3.5 md:px-6">
            <Tile icon="waiting" tone="amber" size="sm" />
            <p className="text-[14px] leading-snug">
              <b className="a-num">{formatMoney(m.owedBack)}</b> owed back to {owed.map((s) => s.paidBy).join(", ")}
            </p>
          </div>
        ) : null}
      </div>

      {/* money that isn't member fees */}
      <div className="mt-[var(--gap)] a-card overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-4 md:px-6">
          <p className="text-[14px] font-semibold">Sponsors and other money in</p>
          <button type="button" className="a-btn a-btn-soft !min-h-10 !px-3.5 text-[14px]" onClick={() => setAdding(true)}>
            <Icon name="plus" size={16} /> Add
          </button>
        </div>
        {income.length ? (
          <ul className="a-divide">
            {income.slice(0, 4).map((x) => (
              <li key={x.id} className="flex items-center gap-3 px-5 py-3 md:px-6">
                <Tile icon={SOURCE_ICON[x.source]} tone="ok" size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium">{x.from}</span>
                  <span className="a-muted block truncate text-[13px]">{SOURCE_LABEL[x.source]} · {shortDate(x.date)}{x.note ? ` · ${x.note}` : ""}</span>
                </span>
                <span className="a-num a-ok text-[15px]">+{formatMoney(x.amount)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="a-muted px-5 pb-4 text-[14px] md:px-6">No sponsor or other money in {period === "month" ? month : "yet"}.</p>
        )}
      </div>

      {adding ? <AddMoneyIn onClose={() => setAdding(false)} /> : null}
    </In>
  );
}

function localDate(isoTime: string) {
  const d = new Date(isoTime);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function shortDate(d: string) {
  return new Date(`${d}T00:00:00`).toLocaleDateString("en-MY", { day: "numeric", month: "short" });
}

function today() {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}

/* A sheet from the bottom on phones, a dialog on desktop. */
function AddMoneyIn({ onClose }: { onClose: () => void }) {
  const [source, setSource] = useState<MoneySource>("sponsor");
  const [from, setFrom] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const first = useRef<HTMLInputElement>(null);

  useEffect(() => {
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [onClose]);

  function save(e: FormEvent) {
    e.preventDefault();
    const value = Number(amount.replace(/[^\d.]/g, ""));
    if (!from.trim()) return setError("Write who the money came from.");
    if (!Number.isFinite(value) || value <= 0) return setError("Write an amount above RM0.");
    addMoneyIn({ source, from: from.trim(), amount: Math.round(value * 100) / 100, date, note: note.trim() || undefined });
    onClose();
  }

  // into the app root, so the rise-in transform of the section doesn't trap the fixed sheet
  const root = document.querySelector(".k-app") ?? document.body;
  return createPortal(
    <div className="k-sheet-back" onClick={onClose}>
      <form className="k-sheet" role="dialog" aria-modal="true" aria-labelledby="add-in-title" onSubmit={save} onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 id="add-in-title" className="a-h2">Add money in</h2>
          <button type="button" onClick={onClose} className="a-muted grid size-11 place-items-center rounded-full hover:text-[var(--text)]" aria-label="Close">✕</button>
        </div>

        <fieldset>
          <legend className="mb-2 text-[14px] font-semibold">What is it?</legend>
          <div className="flex flex-wrap gap-2">
            {SOURCES.map((s) => (
              <button key={s.id} type="button" aria-pressed={source === s.id} onClick={() => setSource(s.id)} className="k-chip">{s.label}</button>
            ))}
          </div>
        </fieldset>

        <label className="mt-4 block">
          <span className="mb-1.5 block text-[14px] font-semibold">From</span>
          <input ref={first} value={from} onChange={(e) => setFrom(e.target.value)} className="a-input" placeholder={source === "grant" ? "HEP UPM" : "Kedai Runcit Pak Mat"} />
        </label>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1.5 block text-[14px] font-semibold">Amount (RM)</span>
            <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" className="a-input a-num" placeholder="200" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[14px] font-semibold">Date</span>
            <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} className="a-input" />
          </label>
        </div>

        <label className="mt-4 block">
          <span className="mb-1.5 block text-[14px] font-semibold">Note <span className="a-muted font-normal">(optional)</span></span>
          <input value={note} onChange={(e) => setNote(e.target.value)} className="a-input" placeholder="Drinks for the tournament" />
        </label>

        {error ? <p className="a-warn mt-3 text-[14px]" role="alert">{error}</p> : null}

        <button type="submit" className="a-btn a-btn-accent mt-5 w-full">Add {formatMoney(Number(amount) || 0)}</button>
      </form>
    </div>,
    root,
  );
}
