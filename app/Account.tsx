import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { api, logOut, type Me } from "./data";
import { forgetMoney } from "./money";
import { navigate } from "./router";
import { Icon, useExit } from "./ui";

// first letters of the first two words that have letters: "Alif (test)" -> "AT", "Nur Aisyah" -> "NA"
const initials = (name: string) =>
  name.split(/\s+/).map((w) => w.match(/\p{L}/u)?.[0] ?? "").filter(Boolean).slice(0, 2).join("").toUpperCase() || "?";

/* The signed-in account: a round initial on phones, name + email in the desktop sidebar. */
export function AccountButton({ me, wide = false }: { me: Me; wide?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={`Account: ${me.name}`}
        className={wide ? "a-nav w-full text-left" : "k-avatar"}>
        <span className={wide ? "k-avatar shrink-0" : ""} aria-hidden="true">{initials(me.name)}</span>
        {wide ? (
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[14px] font-semibold text-[var(--text)]">{me.name}</span>
            <span className="block truncate text-[12.5px]">{me.role === "admin" ? "Admin" : "Bendahari"}</span>
          </span>
        ) : null}
      </button>
      {open ? <AccountSheet me={me} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function AccountSheet({ me, onClose: done }: { me: Me; onClose: () => void }) {
  const [closing, onClose] = useExit(done);
  const [changing, setChanging] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [onClose]);

  return createPortal(
    <div className="k-sheet-back" data-closing={closing ? "" : undefined} onClick={onClose}>
      <div className="k-sheet" role="dialog" aria-modal="true" aria-label="Your account" onClick={(e) => e.stopPropagation()}>
        <div className="mb-5 flex items-center gap-3">
          <span className="k-avatar k-avatar-lg" aria-hidden="true">{initials(me.name)}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[17px] font-semibold">{me.name}</span>
            <span className="a-muted block truncate text-[13.5px]">{me.email} · {me.role === "admin" ? "Admin" : "Bendahari"}</span>
          </span>
          <button type="button" onClick={onClose} className="a-muted grid size-11 place-items-center rounded-full hover:text-[var(--text)]" aria-label="Close">✕</button>
        </div>

        <div className="k-rows">
          {me.role === "admin" ? (
            <button type="button" className="k-row a-press w-full text-left" onClick={() => { onClose(); navigate("/app/admin"); }}>
              <span className="a-tile a-tile-amber size-9 shrink-0"><Icon name="shield" size={17} /></span>
              <span className="flex-1 text-[15px] font-medium">Admin: accounts and clubs</span>
              <Icon name="chevron" size={18} className="a-muted" />
            </button>
          ) : null}
          <button type="button" className="k-row a-press w-full text-left" aria-expanded={changing} onClick={() => setChanging(!changing)}>
            <span className="a-tile size-9 shrink-0"><Icon name="user" size={17} /></span>
            <span className="flex-1 text-[15px] font-medium">Change password</span>
            <Icon name="chevron" size={18} className={`a-muted transition-transform duration-200 ${changing ? "rotate-90" : ""}`} />
          </button>
          {changing ? <ChangePassword onDone={() => setChanging(false)} /> : null}
          <button type="button" className="k-row a-press w-full text-left" onClick={() => { forgetMoney(); void logOut(); }}>
            <span className="a-tile a-tile-warn size-9 shrink-0"><Icon name="logout" size={17} /></span>
            <span className="flex-1 text-[15px] font-medium">Log out</span>
          </button>
        </div>
      </div>
    </div>,
    document.querySelector(".k-app") ?? document.body,
  );
}

function ChangePassword({ onDone }: { onDone: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (next.length < 8) return setMsg({ ok: false, text: "Use at least 8 characters." });
    setBusy(true);
    const res = await api("/api/auth/password", { method: "POST", body: JSON.stringify({ current, password: next }) });
    setBusy(false);
    if (!res.ok) {
      const j = (await res.json().catch(() => ({}))) as { error?: string };
      return setMsg({ ok: false, text: j.error ?? "Could not change it." });
    }
    setMsg({ ok: true, text: "Password changed." });
    setCurrent(""); setNext("");
    setTimeout(onDone, 1200);
  }

  return (
    <form onSubmit={save} className="grid gap-3 py-4">
      <label className="block">
        <span className="mb-1.5 block text-[14px] font-semibold">Current password</span>
        <input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} className="a-input" autoComplete="current-password" />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-[14px] font-semibold">New password</span>
        <input type="password" value={next} onChange={(e) => setNext(e.target.value)} className="a-input" autoComplete="new-password" />
      </label>
      {msg ? <p className={`text-[14px] ${msg.ok ? "a-ok" : "a-warn"}`} role="status">{msg.text}</p> : null}
      <button type="submit" disabled={busy} className="a-btn a-btn-accent">{busy ? "Saving…" : "Save new password"}</button>
    </form>
  );
}
