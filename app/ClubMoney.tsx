import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { addMoneyIn, formatMoney, inPeriod, moneySummary, monthName, SOURCES, useMoney, type MoneySource, type Period } from "./money";
import { allKutipanPastes, summary, useKutipan } from "./data";
import { Fill, Icon, In, Tile, useExit } from "./ui";


/* Home's club money, read like a bank statement: in, spent, left. The breakdown opens on a tap. */
export default function ClubMoney({ i }: { i: number }) {
  const book = useMoney();
  useKutipan(); // re-render after a paste or a new kutipan
  const [period, setPeriod] = useState<Period>("month");
  const [open, setOpen] = useState(false);
  const fees = allKutipanPastes()
    .map(({ kutipan, pastes }) => ({ perHead: kutipan.perHead, p: pastes.at(-1) }))
    .filter((f): f is { perHead: number; p: NonNullable<typeof f.p> } => !!f.p && inPeriod(localDate(f.p.pastedAt), period));
  const members = fees.reduce((t, { p, perHead }) => t + summary(p.rows, perHead).total, 0);
  const m = moneySummary(book, members, period);
  const month = monthName();
  const maxCat = Math.max(1, ...m.byCategory.map((c) => c.total));
  const spentPct = m.moneyIn ? Math.min(100, (m.spent / m.moneyIn) * 100) : 0;
  const owed = book.spends.filter((s) => s.paidBy !== "club" && !s.repaid);
  const owedTo = [...new Set(owed.map((s) => s.paidBy))];

  return (
    <In i={i} as="section" className="mt-12" aria-labelledby="club-money">
      <div className="flex items-center justify-between gap-3">
        <h2 id="club-money" className="a-h2">Club money</h2>
        <div className="k-seg shrink-0" role="group" aria-label="Show money for">
          <button type="button" aria-pressed={period === "month"} onClick={() => setPeriod("month")}>{month}</button>
          <button type="button" aria-pressed={period === "all"} onClick={() => setPeriod("all")}>All time</button>
        </div>
      </div>
      <p className="a-muted mt-1 text-[13px]">Every kutipan, sponsor and receipt</p>

      <dl className="k-statement mt-3">
        <div>
          <dt>Money in<small>Members {formatMoney(m.members)} · Sponsors and others {formatMoney(m.other)}</small></dt>
          <dd className="a-ok">+{formatMoney(m.moneyIn)}</dd>
        </div>
        <div>
          <dt>Spent{period === "month" ? " so far" : ""}
            <span className="k-split mt-2 block" role="img" aria-label={`${Math.round(spentPct)}% of the money in is spent`}><Fill p={(spentPct) / 100} /></span>
          </dt>
          <dd>−{formatMoney(m.spent)}</dd>
        </div>
        <div className="is-total">
          <dt>Left {period === "month" ? "this month" : "in the club"}</dt>
          <dd>{formatMoney(m.left)}</dd>
        </div>
      </dl>

      {m.byCategory.length ? (
        <div className="k-rows">
          <button type="button" className="k-row a-press w-full text-left" aria-expanded={open} onClick={() => setOpen(!open)}>
            <span className="min-w-0 flex-1 text-[15px] font-medium">Where it went</span>
            <span className="a-muted text-[13.5px]">{m.byCategory.length} {m.byCategory.length === 1 ? "category" : "categories"}</span>
            <Icon name="chevron" size={18} className={`a-muted shrink-0 transition-transform duration-200 ${open ? "rotate-90" : ""}`} />
          </button>
          {open ? (
            <ul className="flex flex-col gap-3 pb-4 pt-1">
              {m.byCategory.map((c) => (
                <li key={c.id} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 text-[14px]">
                  <span>{c.label}</span>
                  <span className="a-num">{formatMoney(c.total)}</span>
                  <span className="k-catbar col-span-2"><Fill p={c.total / maxCat} /></span>
                </li>
              ))}
            </ul>
          ) : null}
          {owed.length ? (
            <div className="k-row">
              <Tile icon="waiting" tone="amber" size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-medium">Owed back to {owedTo.length === 1 ? owedTo[0] : `${owedTo.length} people`}</span>
                {owedTo.length > 1 ? <span className="a-muted block truncate text-[13px]" title={owedTo.join(", ")}>{owedTo.join(", ")}</span> : null}
              </span>
              <span className="a-num text-[15px]">{formatMoney(m.owedBack)}</span>
            </div>
          ) : null}
        </div>
      ) : (
        <p className="a-muted mt-3 text-[14px]">Nothing spent in {month} yet.</p>
      )}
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
export function AddMoneyIn({ onClose: done }: { onClose: () => void }) {
  const [closing, onClose] = useExit(done);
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
    addMoneyIn({ source, from: from.trim(), amount: Math.round(value * 100) / 100, date, note: note.trim() || undefined })
      .then(() => onClose())
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not save it."));
  }

  // into the app root, so the rise-in transform of the section doesn't trap the fixed sheet
  const root = document.querySelector(".k-app") ?? document.body;
  return createPortal(
    <div className="k-sheet-back" data-closing={closing ? "" : undefined} onClick={onClose}>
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
          <input ref={first} value={from} onChange={(e) => setFrom(e.target.value)} maxLength={100} autoCapitalize="words" className="a-input" placeholder={source === "grant" ? "HEP UPM" : "Kedai Runcit Pak Mat"} />
        </label>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1.5 block text-[14px] font-semibold">Amount (RM)</span>
            <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" maxLength={10} enterKeyHint="next" className="a-input a-num" placeholder="200" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[14px] font-semibold">Date</span>
            <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} className="a-input" />
          </label>
        </div>

        <label className="mt-4 block">
          <span className="mb-1.5 block text-[14px] font-semibold">Note <span className="a-muted font-normal">(optional)</span></span>
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={140} enterKeyHint="done" className="a-input" placeholder="Drinks for the tournament" />
        </label>

        {error ? <p className="a-warn mt-3 text-[14px]" role="alert">{error}</p> : null}

        <button type="submit" className="a-btn a-btn-accent mt-5 w-full">Add {formatMoney(Number(amount) || 0)}</button>
      </form>
    </div>,
    root,
  );
}
