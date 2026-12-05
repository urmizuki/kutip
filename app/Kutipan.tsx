import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { allKutipanPastes, createKutipan, formatRM, setActiveKutipan, summary, useKutipan } from "./data";
import { navigate } from "./router";
import { Icon, Tile } from "./ui";

/* The kutipan on screen, as a button that opens the list to switch or start a new one. */
export function KutipanSwitcher({ className = "" }: { className?: string }) {
  const { active } = useKutipan();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog"
        className={`a-press -mx-2 flex min-h-11 items-center gap-2 rounded-xl px-2 text-left ${className}`}>
        <span className="min-w-0">
          <span className="a-muted block text-[12.5px] leading-tight">{active.club} · RM{active.perHead} each</span>
          <span className="block truncate text-[17px] font-semibold leading-snug">{active.title}</span>
        </span>
        <Icon name="chevron" size={18} className="a-muted shrink-0 rotate-90" />
      </button>
      {open ? <KutipanSheet onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [onClose]);
  return createPortal(
    <div className="k-sheet-back" onClick={onClose}>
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

function KutipanSheet({ onClose }: { onClose: () => void }) {
  const { active } = useKutipan();
  const [making, setMaking] = useState(false);
  const all = allKutipanPastes();

  if (making) return <Sheet title="New kutipan" onClose={onClose}><NewKutipan onDone={onClose} onBack={() => setMaking(false)} /></Sheet>;

  return (
    <Sheet title="Your kutipan" onClose={onClose}>
      <ul className="flex flex-col gap-2">
        {all.map(({ kutipan: k, pastes }) => {
          const latest = pastes.at(-1);
          const s = latest ? summary(latest.rows) : null;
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
                    RM{k.perHead} each · {s ? (done ? `Everyone paid · ${formatRM(s.total)}` : `${s.paid}/${s.names} paid · ${formatRM(s.total)}`) : "No list pasted yet"}
                  </span>
                  {s && !done ? <span className="k-catbar mt-2"><span style={{ width: `${pct}%` }} /></span> : null}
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

function NewKutipan({ onDone, onBack }: { onDone: () => void; onBack: () => void }) {
  const { active } = useKutipan();
  const [title, setTitle] = useState("");
  const [perHead, setPerHead] = useState("");
  const [club, setClub] = useState(active.club);
  const [error, setError] = useState<string | null>(null);
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => { first.current?.focus(); }, []);

  function make(e: FormEvent) {
    e.preventDefault();
    const rm = Number(perHead.replace(/[^\d.]/g, ""));
    if (!title.trim()) return setError("Give the kutipan a name, like “Jersi pasukan”.");
    if (!Number.isFinite(rm) || rm <= 0) return setError("Write how much each person pays.");
    createKutipan({ title, perHead: Math.round(rm * 100) / 100, club });
    onDone();
    navigate("/app/paste");
  }

  return (
    <form onSubmit={make}>
      <label className="block">
        <span className="mb-1.5 block text-[14px] font-semibold">Name</span>
        <input ref={first} value={title} onChange={(e) => setTitle(e.target.value)} className="a-input" placeholder="Jersi pasukan" />
      </label>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {IDEAS.map((t) => <button key={t} type="button" className="k-chip !min-h-9 text-[13px]" onClick={() => setTitle(t)}>{t}</button>)}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1.5 block text-[14px] font-semibold">Each person pays (RM)</span>
          <input value={perHead} onChange={(e) => setPerHead(e.target.value)} inputMode="decimal" className="a-input a-num" placeholder="35" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[14px] font-semibold">Club</span>
          <input value={club} onChange={(e) => setClub(e.target.value)} className="a-input" />
        </label>
      </div>

      <p className="a-muted mt-3 text-[13.5px]">Next you paste its WhatsApp list. Each kutipan keeps its own pastes and warnings.</p>
      {error ? <p className="a-warn mt-3 text-[14px]" role="alert">{error}</p> : null}

      <div className="mt-5 flex gap-2">
        <button type="button" className="a-btn a-btn-soft" onClick={onBack}>Back</button>
        <button type="submit" className="a-btn a-btn-accent flex-1">Create and paste list</button>
      </div>
    </form>
  );
}
