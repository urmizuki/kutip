import { useState } from "react";
import type { Paste } from "../../logic/types";
import { formatRM, formatTime, resetSample, SAMPLE_MODE, summary, useKutipan, usePastes } from "../data";
import { resetMoney } from "../money";
import { navigate } from "../router";
import { EmptyArt, Heading, Icon, In, Notice, RowLine, Tile } from "../ui";

const WARNING_WORDS: Record<string, string> = {
  missing: "name gone", unticked: "tick removed", amount_changed: "amount changed", duplicate: "listed twice", new: "new name",
};

export default function HistoryPage() {
  const { pastes, error } = usePastes();
  const { active } = useKutipan();
  const [open, setOpen] = useState<string | null>(null);
  if (error) return <Notice>{error}</Notice>;
  if (!pastes) return <p className="a-muted py-10">Loading…</p>;

  return (
    <div>
      <Heading sub={<>Each paste is kept with its time, so &ldquo;my name disappeared&rdquo; can be checked.</>}>Every paste</Heading>

      {pastes.length === 0 ? (
        <In i={1} className="a-card p-6 text-center md:p-10">
          <EmptyArt className="mx-auto mb-5 w-full max-w-[240px]" />
          <button type="button" className="a-btn a-btn-accent" onClick={() => navigate("/app/paste")}>Paste your first list</button>
        </In>
      ) : (
        <div className="flex flex-col gap-3">
          {pastes.map((p, i) => ({ p, n: i + 1 })).reverse().map(({ p, n }, k) => (
            <In key={p.id} i={k + 1}>
              <PasteCard paste={p} perHead={active.perHead} n={n} first={n === 1} open={open === p.id} onToggle={() => setOpen(open === p.id ? null : p.id)} />
            </In>
          ))}
        </div>
      )}

      {SAMPLE_MODE ? (
        <In i={pastes.length + 2} className="a-muted mt-10 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13.5px]">
          <span>These are sample pastes until the list reader is connected.</span>
          <button type="button" onClick={() => { resetSample(); resetMoney(); setOpen(null); }} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4" style={{ color: "var(--text)" }}>Reset sample</button>
        </In>
      ) : null}
    </div>
  );
}

function PasteCard({ paste, perHead, n, first, open, onToggle }: { paste: Paste; perHead: number; n: number; first: boolean; open: boolean; onToggle: () => void }) {
  const s = summary(paste.rows, perHead);
  const w = first ? 0 : paste.warnings.length;
  return (
    <div className="a-card overflow-hidden">
      <button type="button" onClick={onToggle} aria-expanded={open} className="a-press flex w-full items-center gap-3 p-4 text-left md:p-5">
        <Tile icon="paste" />
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold">Paste #{n}</span>
          <span className="a-muted block text-[13px]">{formatTime(paste.pastedAt)}</span>
          <span className="a-muted block text-[13px]">{s.paid} of {s.names} paid</span>
        </span>
        <span className="flex flex-col items-end gap-1">
          <span className="a-num text-[15px]">{formatRM(s.total)}</span>
          {first ? <span className="a-pill a-pill-muted">first paste</span>
            : <span className={`a-pill ${w ? "a-pill-warn" : "a-pill-ok"}`}>{w ? `${w} warning${w > 1 ? "s" : ""}` : "No warnings"}</span>}
        </span>
        <Icon name="chevron" size={18} className={`a-muted shrink-0 transition-transform duration-300 ${open ? "rotate-90" : ""}`} />
      </button>
      {open ? (
        <div className="border-t a-line">
          {w ? (
            <ul className="flex flex-wrap gap-1.5 px-4 pt-3 md:px-5">
              {paste.warnings.map((x, i) => (
                <li key={i} className="a-pill a-pill-muted">{x.name}: {WARNING_WORDS[x.type]}</li>
              ))}
            </ul>
          ) : null}
          <ul className="a-divide mt-2">
            {paste.rows.map((r, i) => <RowLine key={i} n={i + 1} row={r} perHead={perHead} />)}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
