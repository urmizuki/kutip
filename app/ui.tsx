import { useCallback, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Row } from "../logic/types";
import { copy, formatRM } from "./data";

export { Logo, Mark } from "./brand";

/* Kutip's own icon set: 24px grid, 1.75 stroke, round ends. Duotone: `f` is a soft
   back shape in the icon's own colour at low opacity, `l` the line drawing on top. */
type Glyph = { f?: ReactNode; l: ReactNode };
const ICONS: Record<string, Glyph> = {
  home: {
    f: <path d="M5 10.2 12 4.6l7 5.6V19a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z" />,
    l: <><path d="M3.5 11.4 12 4.6l8.5 6.8" /><path d="M5.5 10v9a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-9" /><path d="M10 20v-4.5a2 2 0 0 1 4 0V20" /></>,
  },
  paste: {
    f: <rect x="5" y="5.5" width="14" height="15.5" rx="3" />,
    l: <><rect x="5" y="5.5" width="14" height="15.5" rx="3" /><rect x="8.5" y="3" width="7" height="4.5" rx="1.5" /><path d="M8.5 12h7M8.5 15.5h4.5" /></>,
  },
  alert: {
    f: <path d="M10.3 4.4 3 16.9a2 2 0 0 0 1.7 3h14.6a2 2 0 0 0 1.7-3L13.7 4.4a2 2 0 0 0-3.4 0z" />,
    l: <><path d="M10.3 4.4 3 16.9a2 2 0 0 0 1.7 3h14.6a2 2 0 0 0 1.7-3L13.7 4.4a2 2 0 0 0-3.4 0z" /><path d="M12 9.5v3.8" /><path d="M12 16.6v.1" /></>,
  },
  history: {
    f: <circle cx="12.5" cy="12" r="7.5" />,
    l: <><path d="M4.3 13.5A8 8 0 1 0 6.6 6.3L4 8.8" /><path d="M4 4.8v4h4" /><path d="M12.5 8.2V12l2.8 1.9" /></>,
  },
  money: {
    f: <path d="M4 8h15a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a2 2 0 0 1-2-2z" />,
    l: <><path d="M17 8V6a1 1 0 0 0-1-1H6.5A2.5 2.5 0 0 0 4 7.5" /><path d="M4 7.5V17a2 2 0 0 0 2 2h13a1 1 0 0 0 1-1V9a1 1 0 0 0-1-1H6.5A2.5 2.5 0 0 1 4 7.5z" /><path d="M20 11.5h-3.5a2 2 0 0 0 0 4H20" /></>,
  },
  check: { l: <path d="M5 12.5l4.5 4.5L19 7.5" /> },
  copy: {
    f: <rect x="8.5" y="8.5" width="11" height="11" rx="2.5" />,
    l: <><rect x="8.5" y="8.5" width="11" height="11" rx="2.5" /><path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" /></>,
  },
  arrow: { l: <path d="M5 12h14M13 6l6 6-6 6" /> },
  chevron: { l: <path d="M9.5 6l6 6-6 6" /> },
  minus: { l: <path d="M6 12h12" /> },
  plus: { l: <path d="M12 5v14M5 12h14" /> },
  /* a name gone from the list */
  "person-minus": {
    f: <circle cx="10" cy="8" r="3.6" />,
    l: <><circle cx="10" cy="8" r="3.6" /><path d="M3.5 20a6.5 6.5 0 0 1 10.8-4.9" /><path d="M16 18h5" /></>,
  },
  /* a new name */
  "person-plus": {
    f: <circle cx="10" cy="8" r="3.6" />,
    l: <><circle cx="10" cy="8" r="3.6" /><path d="M3.5 20a6.5 6.5 0 0 1 10.8-4.9" /><path d="M16 18h5M18.5 15.5v5" /></>,
  },
  /* belum bayar: a member still waiting */
  waiting: {
    f: <circle cx="17.5" cy="17" r="4" />,
    l: <><circle cx="9.5" cy="8" r="3.6" /><path d="M3 20a6.5 6.5 0 0 1 8.6-6.1" /><circle cx="17.5" cy="17" r="4" /><path d="M17.5 15.2V17l1.2.9" /></>,
  },
  /* a tick taken off */
  "tick-off": {
    f: <circle cx="12" cy="12" r="8" />,
    l: <><circle cx="12" cy="12" r="8" /><path d="M8.5 12.3l2.3 2.3 4.7-4.9" /><path d="M5.5 5.5l13 13" /></>,
  },
  /* an amount that changed */
  swap: {
    f: <circle cx="12" cy="12" r="8" />,
    l: <><path d="M7.5 10h9l-2.6-2.6" /><path d="M16.5 14h-9l2.6 2.6" /></>,
  },
  /* a name listed twice */
  twice: {
    f: <rect x="3.5" y="3.5" width="11" height="11" rx="2.5" />,
    l: <><rect x="3.5" y="3.5" width="11" height="11" rx="2.5" /><rect x="9.5" y="9.5" width="11" height="11" rx="2.5" /></>,
  },
  eye: { l: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></> },
  "eye-off": { l: <><path d="M3 3l18 18" /><path d="M10.6 5.6A9.7 9.7 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.8M6.6 6.7C4 8.4 2.5 12 2.5 12s3.5 6.5 9.5 6.5a9 9 0 0 0 4.4-1.1" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></> },
  /* the account: a person, the admin's shield, leaving */
  user: { f: <circle cx="12" cy="8.5" r="3.6" />, l: <><circle cx="12" cy="8.5" r="3.6" /><path d="M5 20a7 7 0 0 1 14 0" /></> },
  shield: { f: <path d="M12 3.5 5 6v5.5c0 4.4 3 7.6 7 9 4-1.4 7-4.6 7-9V6z" />, l: <><path d="M12 3.5 5 6v5.5c0 4.4 3 7.6 7 9 4-1.4 7-4.6 7-9V6z" /><path d="M9 12l2 2 4-4.2" /></> },
  logout: { l: <><path d="M14 4.5h3.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14" /><path d="M10 16l-4-4 4-4" /><path d="M6 12h9.5" /></> },
  /* a shop receipt, and the camera that snaps it */
  receipt: {
    f: <path d="M6 3.5h12v17l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3z" />,
    l: <><path d="M6 3.5h12v17l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3z" /><path d="M9 8.5h6M9 12h6M9 15.5h3.5" /></>,
  },
  camera: {
    f: <rect x="3" y="7" width="18" height="13" rx="3" />,
    l: <><path d="M8.5 7l1.4-2.5h4.2L15.5 7H18a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3z" /><circle cx="12" cy="13.5" r="3.5" /></>,
  },
  /* how Kutip reads a list */
  rows: {
    f: <rect x="3.5" y="4" width="17" height="16" rx="3" />,
    l: <><rect x="3.5" y="4" width="17" height="16" rx="3" /><path d="M7.5 9h.1M11 9h5.5M7.5 12h.1M11 12h5.5M7.5 15h.1M11 15h3.5" /></>,
  },
};

export function Icon({ name, size = 18, className = "" }: { name: string; size?: number; className?: string }) {
  const g = ICONS[name];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {g?.f ? <g fill="currentColor" stroke="none" opacity="0.2">{g.f}</g> : null}
      {g?.l}
    </svg>
  );
}

/* An icon on a soft squircle in its tone: the one icon container across the app. */
export function Tile({ icon, tone = "muted", size = "md" }: { icon: string; tone?: "warn" | "ok" | "amber" | "muted"; size?: "sm" | "md" | "lg" }) {
  const box = size === "sm" ? "size-9" : size === "lg" ? "size-12" : "size-10";
  return (
    <span className={`a-tile a-tile-${tone} ${box} shrink-0`}>
      <Icon name={icon} size={size === "lg" ? 22 : size === "sm" ? 17 : 19} />
    </span>
  );
}

/* Rises in with the screen; i staggers it. */
export function In({ i = 0, className = "", children, as: Tag = "div", ...aria }: {
  i?: number; className?: string; children: ReactNode; as?: "div" | "section" | "li";
  "aria-label"?: string; "aria-labelledby"?: string;
}) {
  return <Tag className={`a-in ${className}`} style={{ "--i": i } as CSSProperties} {...aria}>{children}</Tag>;
}

export function Heading({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <In className="mb-6">
      <h1 className="a-h1">{children}</h1>
      {sub ? <p className="a-muted mt-2 max-w-[52ch] text-[15px] leading-snug">{sub}</p> : null}
    </In>
  );
}

export function CopyButton({ text, label = "Copy", done = "Copied", tone = "soft", className = "" }: {
  text: string; label?: string; done?: string; tone?: "soft" | "primary" | "line"; className?: string;
}) {
  const [state, setState] = useState<"idle" | "done" | "fail">("idle");
  async function go() {
    const ok = await copy(text);
    setState(ok ? "done" : "fail");
    window.setTimeout(() => setState("idle"), 2000);
  }
  return (
    <button type="button" onClick={go} className={`a-btn a-btn-${tone} ${className}`}>
      <Icon name={state === "done" ? "check" : "copy"} size={16} />
      {state === "done" ? done : state === "fail" ? "Couldn't copy" : label}
    </button>
  );
}

export function StatusPill({ paid }: { paid: boolean }) {
  return paid ? <span className="a-pill a-pill-ok">dah bayar</span> : <span className="a-pill a-pill-muted">belum</span>;
}

/* One member line, as read from the chain list. */
/* perHead: a tick with no amount on its line counts as the kutipan's price (shown muted). */
export function RowLine({ n, row, perHead = 0 }: { n: number; row: Row & { kept?: "tick" | "missing" }; perHead?: number }) {
  const assumed = row.paid && row.amount === null && perHead > 0;
  const odd = row.paid && row.amount === null && !row.kept && !assumed;
  return (
    <li className={`flex items-center gap-3 px-4 py-3 ${odd ? "a-soft" : ""}`}>
      <span className="a-muted w-6 shrink-0 text-right text-[13px] tabular-nums">{n}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-medium leading-snug">{row.name}</p>
        <p className="a-muted mt-0.5 truncate text-[12.5px] leading-snug">
          {row.kept === "tick" ? <span className="text-[var(--amber)]">Tick gone · kept as {row.paid ? "paid" : "belum"} · </span> : null}
          {row.kept === "missing" ? <span className="text-[var(--amber)]">Line gone · kept as {row.paid ? "paid" : "belum"} · </span> : null}
          {row.raw}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <span className={`a-num text-[15px] ${odd ? "a-warn" : assumed ? "a-muted" : row.paid ? "" : "a-muted"}`} title={assumed ? "No amount on the line: counted as the kutipan's price" : undefined}>
          {row.amount !== null ? formatRM(row.amount) : assumed ? formatRM(perHead) : row.paid ? "RM ?" : "—"}
        </span>
        <StatusPill paid={row.paid} />
      </div>
    </li>
  );
}

export function Stat({ label, value, tone }: { label: string; value: ReactNode; tone?: "ok" | "warn" }) {
  return (
    <div className="min-w-0">
      <p className={`a-num text-[22px] leading-none ${tone === "ok" ? "a-ok" : tone === "warn" ? "a-warn" : ""}`}>{value}</p>
      <p className="a-muted mt-1.5 text-[13px]">{label}</p>
    </div>
  );
}

export function Notice({ tone = "warn", children }: { tone?: "warn" | "ok"; children: ReactNode }) {
  return <p className={`a-card mb-4 px-4 py-3 text-[15px] ${tone === "warn" ? "a-warn" : "a-ok"}`}>{children}</p>;
}

/* Empty screens: the chain list as a WhatsApp bubble, with Kutip's ticked coin on it. */
export function EmptyArt({ className = "" }: { className?: string }) {
  const rows = [
    { y: 56, w: 58, tick: true },
    { y: 70, w: 70, tick: true },
    { y: 84, w: 50, tick: false },
    { y: 98, w: 64, tick: true },
  ];
  return (
    <svg viewBox="0 0 220 160" className={className} role="img" aria-label="A WhatsApp chain list with a ticked coin">
      <defs>
        <radialGradient id="ea-glow" cx="50%" cy="55%" r="50%">
          <stop offset="0" stopColor="#f2b632" stopOpacity="0.22" />
          <stop offset="1" stopColor="#f2b632" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ea-bubble" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#25473a" />
          <stop offset="1" stopColor="#1b3529" />
        </linearGradient>
        <linearGradient id="ea-coin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffd36b" />
          <stop offset="1" stopColor="#e09b1c" />
        </linearGradient>
      </defs>
      <ellipse cx="110" cy="86" rx="104" ry="70" fill="url(#ea-glow)" />
      <g transform="rotate(-5 95 80)">
        <path d="M44 28h104a14 14 0 0 1 14 14v70a14 14 0 0 1-14 14H58a14 14 0 0 1-14-14V36l-8-8z" fill="url(#ea-bubble)" />
        <rect x="58" y="38" width="66" height="7" rx="3.5" fill="#eef5ef" opacity="0.9" />
        {rows.map((r) => (
          <g key={r.y}>
            <rect x="58" y={r.y} width={r.w} height="6" rx="3" fill="#eef5ef" opacity="0.45" />
            {r.tick ? (
              <g transform={`translate(${66 + r.w} ${r.y - 2})`}>
                <rect width="10" height="10" rx="2.5" fill="#4cc38a" />
                <path d="M2.6 5.2l1.8 1.8 3.2-3.5" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            ) : null}
          </g>
        ))}
        <text x="58" y="120" fontSize="7" fill="#eef5ef" opacity="0.55" fontFamily="IBM Plex Sans, sans-serif">9:41 ✓✓</text>
      </g>
      <ellipse cx="166" cy="140" rx="24" ry="5" fill="#000" opacity="0.35" />
      <g transform="translate(166 112)">
        <circle r="26" fill="url(#ea-coin)" />
        <circle r="20" fill="none" stroke="#c9861a" strokeWidth="1.6" opacity="0.7" />
        <path d="M-9 1l6 6 12-13" fill="none" stroke="#fffaf0" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M-17 -13a22 22 0 0 1 14-9" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
      </g>
      <g fill="#f2b632">
        <circle cx="28" cy="40" r="2" opacity="0.6" />
        <circle cx="196" cy="58" r="2.5" opacity="0.5" />
        <circle cx="190" cy="30" r="1.5" opacity="0.7" />
      </g>
    </svg>
  );
}

/* The filled part of a bar; p is 0..1. Grows with transform (GPU), not width. */
export function Fill({ p }: { p: number }) {
  return <span className="k-fill" style={{ "--p": Math.max(0, Math.min(1, p)) } as CSSProperties} />;
}

/* Close a sheet after its exit animation: returns [closing, close]. Exit is faster than enter. */
export function useExit(onClose: () => void, ms = 200): [boolean, () => void] {
  const [closing, setClosing] = useState(false);
  const started = useRef(false);
  const close = useCallback(() => {
    if (started.current) return;
    started.current = true;
    setClosing(true);
    window.setTimeout(onClose, matchMedia("(prefers-reduced-motion: reduce)").matches ? 160 : ms);
  }, [onClose, ms]);
  return [closing, close];
}
