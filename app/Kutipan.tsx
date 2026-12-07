import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { allKutipanPastes, createKutipan, formatRM, setActiveKutipan, summary, useKutipan } from "./data";
import { navigate } from "./router";
import { EmptyArt, Fill, Icon, Tile, useExit } from "./ui";

/* Progress of one kutipan from its latest paste. */
function progress(pastes: { rows: Parameters<typeof summary>[0] }[]) {
  const latest = pastes.at(-1);
  const s = latest ? summary(latest.rows) : null;
  return { s, done: !!s && s.names > 0 && s.unpaid === 0, pct: s && s.names ? Math.round((s.paid / s.names) * 100) : 0 };
}

/* Home: every kutipan as a card in a row, like accounts in a banking app, ending with "New kutipan". */
export function KutipanStrip() {
  const { active } = useKutipan();
  const [sheet, setSheet] = useState<null | "list" | "new">(null);
  const row = useRef<HTMLDivElement>(null);
  const all = allKutipanPastes();

  // keep the kutipan on screen in view
  useEffect(() => {
    row.current?.querySelector<HTMLElement>("[aria-current='true']")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [active.id]);

  return (
    <section aria-label="Your kutipan">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="a-muted text-[13.5px] font-semibold">Your kutipan · {all.length}</h2>
        <button type="button" onClick={() => setSheet("new")} className="k-newbtn">
          <Icon name="plus" size={15} /> New kutipan
        </button>
      </div>
      <div ref={row} className="k-strip -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 md:-mx-1 md:px-1">
        {all.map(({ kutipan: k, pastes }) => {
          const { s, done, pct } = progress(pastes);
          const on = k.id === active.id;
          return (
            <button key={k.id} type="button" aria-current={on ? "true" : undefined} onClick={() => setActiveKutipan(k.id)}
              className={`k-kcard ${on ? "is-on" : ""}`}>
              <span className="flex items-start justify-between gap-2">
                <span className="line-clamp-2 text-[14.5px] font-semibold leading-snug">{k.title}</span>
                {done ? <span className="k-kdone" aria-label="Everyone paid"><Icon name="check" size={13} /></span> : null}
              </span>
              <span className="a-muted mt-auto block text-[12.5px]">
                {s ? (done ? `All ${s.names} paid` : `${s.paid}/${s.names} paid`) : "No list yet"} · {formatRM(k.perHead)}
              </span>
              <span className="k-catbar mt-1.5"><Fill p={(done ? 100 : pct) / 100} /></span>
            </button>
          );
        })}
        <button type="button" onClick={() => setSheet("new")} className="k-kcard k-knew">
          <span className="k-knew-plus"><Icon name="plus" size={20} /></span>
          <span className="mt-auto text-[14.5px] font-semibold leading-snug">New kutipan</span>
          <span className="a-muted text-[12.5px]">Yuran, jersi, trip…</span>
        </button>
      </div>
      {sheet ? <KutipanSheet start={sheet} onClose={() => setSheet(null)} /> : null}
    </section>
  );
}

/* Desktop sidebar: the kutipan as a short list under the menu. */
export function KutipanSidebar() {
  const { active } = useKutipan();
  const [making, setMaking] = useState(false);
  const all = allKutipanPastes();
  return (
    <div className="mt-8">
      <p className="a-muted mb-1.5 px-3.5 text-[12.5px] font-semibold">Kutipan</p>
      <ul className="flex flex-col gap-0.5">
        {all.map(({ kutipan: k, pastes }) => {
          const { done } = progress(pastes);
          const on = k.id === active.id;
          return (
            <li key={k.id}>
              <button type="button" aria-current={on ? "true" : undefined} onClick={() => { setActiveKutipan(k.id); navigate("/app"); }}
                className="a-nav w-full !min-h-10 text-left text-[14px]">
                <span className={`size-2 shrink-0 rounded-full ${on ? "bg-[var(--accent)]" : done ? "bg-[var(--ok)]" : "bg-[var(--surface-2)]"}`} />
                <span className="min-w-0 flex-1 truncate">{k.title}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <button type="button" onClick={() => setMaking(true)} className="a-nav mt-1 w-full !min-h-10 text-left text-[14px]" style={{ color: "var(--accent)" }}>
        <Icon name="plus" size={16} /> New kutipan
      </button>
      {making ? <KutipanSheet start="new" onClose={() => setMaking(false)} /> : null}
    </div>
  );
}

/* A plain "New kutipan" link, for the Paste page. */
export function NewKutipanLink({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        <Icon name="plus" size={15} /> New kutipan
      </button>
      {open ? <KutipanSheet start="new" onClose={() => setOpen(false)} /> : null}
    </>
  );
}

/* The kutipan on screen, as a button that opens the list to switch or start a new one. */
export function KutipanSwitcher({ className = "" }: { className?: string }) {
  const { active } = useKutipan();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog"
        className={`a-press -mx-2 flex min-h-11 items-center gap-2 rounded-xl px-2 text-left ${className}`}>
        <span className="min-w-0">
          <span className="a-muted block text-[12.5px] leading-tight">{active.club} · {formatRM(active.perHead)} each</span>
          <span className="block truncate text-[17px] font-semibold leading-snug">{active.title}</span>
        </span>
        <Icon name="chevron" size={18} className="a-muted shrink-0 rotate-90" />
      </button>
      {open ? <KutipanSheet onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function Sheet({ title, onClose, closing, children }: { title: string; onClose: () => void; closing: boolean; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [onClose]);
  return createPortal(
    <div className="k-sheet-back" data-closing={closing ? "" : undefined} onClick={onClose}>
      <div className="k-sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="a-h2">{title}</h2>
          <button type="button" onClick={onClose} className="a-muted grid size-11 place-items-center rounded-full hover:text-[var(--text)]" aria-label="Close">✕</button>
        </div>
        {children}
      </div>
    </div>,
    document.querySelector(".k-app") ?? document.body,
  );
}

export function KutipanSheet({ onClose: done, start = "list" }: { onClose: () => void; start?: "list" | "new" }) {
  const [closing, onClose] = useExit(done);
  const { active } = useKutipan();
  const [making, setMaking] = useState(start === "new");
  const all = allKutipanPastes();

  if (making) return <Sheet title="New kutipan" onClose={onClose} closing={closing}><NewKutipan onDone={onClose} onBack={start === "new" ? onClose : () => setMaking(false)} /></Sheet>;

  return (
    <Sheet title="Your kutipan" onClose={onClose} closing={closing}>
      <ul className="flex flex-col gap-2">
        {all.map(({ kutipan: k, pastes }) => {
          const latest = pastes.at(-1);
          const s = latest ? summary(latest.rows, k.perHead) : null;
          const done = s && s.names > 0 && s.unpaid === 0;
          const pct = s && s.names ? Math.round((s.paid / s.names) * 100) : 0;
          const on = k.id === active.id;
          return (
            <li key={k.id}>
              <button type="button" aria-current={on ? "true" : undefined}
                onClick={() => { setActiveKutipan(k.id); onClose(); navigate("/app"); }}
                className={`k-kutipan a-press flex w-full items-center gap-3 rounded-2xl p-3 text-left ${on ? "is-on" : ""}`}>
                <Tile icon={done ? "check" : "paste"} tone={done ? "ok" : on ? "amber" : "muted"} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold">{k.title}</span>
                  <span className="a-muted block text-[13px]">
                    {formatRM(k.perHead)} each · {s ? (done ? `Everyone paid · ${formatRM(s.total)}` : `${s.paid}/${s.names} paid · ${formatRM(s.total)}`) : "No list pasted yet"}
                  </span>
                  {s && !done ? <span className="k-catbar mt-2"><Fill p={(pct) / 100} /></span> : null}
                </span>
                {on ? <span className="a-pill a-pill-amber">On screen</span> : <Icon name="chevron" size={18} className="a-muted" />}
              </button>
            </li>
          );
        })}
      </ul>
      <button type="button" className="a-btn a-btn-accent mt-4 w-full" onClick={() => setMaking(true)}>
        <Icon name="plus" size={17} /> New kutipan
      </button>
    </Sheet>
  );
}

const IDEAS = ["Yuran bulan Jan", "Jersi pasukan", "Trip", "Hadiah cikgu"];

function NewKutipan({ onDone, onBack }: { onDone: () => void; onBack?: () => void }) {
  const { active } = useKutipan();
  const [title, setTitle] = useState("");
  const [perHead, setPerHead] = useState("");
  const [club, setClub] = useState(active.club);
  const isFirst = !active.id; // no kutipan yet: the club name has no default
  const [error, setError] = useState<string | null>(null);
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => { first.current?.focus(); }, []);

  const [busy, setBusy] = useState(false);
  async function make(e: FormEvent) {
    e.preventDefault();
    const rm = Number(perHead.replace(/[^\d.]/g, ""));
    if (!title.trim()) return setError("Give the kutipan a name, like “Jersi pasukan”.");
    if (!Number.isFinite(rm) || rm <= 0) return setError("Write how much each person pays.");
    setBusy(true);
    try {
      await createKutipan({ title, perHead: Math.round(rm * 100) / 100, club });
      onDone();
      navigate("/app/paste");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the kutipan.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={make}>
      <label className="block">
        <span className="mb-1.5 block text-[14px] font-semibold">Name</span>
        <input ref={first} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} className="a-input" placeholder="Jersi pasukan" />
      </label>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {IDEAS.map((t) => <button key={t} type="button" className="k-chip !min-h-9 text-[13px]" onClick={() => setTitle(t)}>{t}</button>)}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1.5 block text-[14px] font-semibold">Each person pays (RM)</span>
          <input value={perHead} onChange={(e) => setPerHead(e.target.value)} inputMode="decimal" maxLength={9} enterKeyHint="done" className="a-input a-num" placeholder="35" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[14px] font-semibold">Club</span>
          <input value={club} onChange={(e) => setClub(e.target.value)} maxLength={80} className="a-input" placeholder={isFirst ? "Kelab Koko" : undefined} />
        </label>
      </div>

      <p className="a-muted mt-3 text-[13.5px]">Next you paste its WhatsApp list. Each kutipan keeps its own pastes and warnings.</p>
      {error ? <p className="a-warn mt-3 text-[14px]" role="alert">{error}</p> : null}

      <div className="mt-5 flex gap-2">
        {onBack ? <button type="button" className="a-btn a-btn-soft" onClick={onBack}>Back</button> : null}
        <button type="submit" disabled={busy} className="a-btn a-btn-accent flex-1">{busy ? "Creating…" : "Create and paste list"}</button>
      </div>
    </form>
  );
}

/* First run: no kutipan yet, so the first thing is to name one. Then Paste opens. */
export function FirstKutipan() {
  return (
    <div className="mx-auto max-w-[520px]">
      <EmptyArt className="mx-auto mb-6 w-full max-w-[240px]" />
      <h1 className="a-h1 text-center">Start your first kutipan</h1>
      <p className="a-muted mx-auto mt-2 mb-6 max-w-[42ch] text-center text-[15px]">
        Name the collection and how much each person pays. Then paste its WhatsApp chain list and ILMU reads every name.
      </p>
      <div className="a-card p-5">
        <NewKutipan onDone={() => {}} />
      </div>
    </div>
  );
}
