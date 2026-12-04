import { useState, type CSSProperties, type ReactNode } from "react";
import type { Row } from "../logic/types";
import { copy, formatRM } from "./data";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 132 36" className={className} role="img" aria-label="Kutip">
      <circle cx="18" cy="18" r="16" fill="#f2b632" />
      <circle cx="18" cy="18" r="12.2" fill="none" stroke="#d9951a" strokeWidth="1.6" />
      <path d="M11.5 18.6l4.3 4.3 8.6-9.4" fill="none" stroke="#fffaf0" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <text x="40" y="26" fontFamily="IBM Plex Sans, sans-serif" fontWeight="600" fontSize="24" letterSpacing="-0.6" fill="currentColor">kutip</text>
    </svg>
  );
}

const ICONS: Record<string, ReactNode> = {
  home: <><path d="M4 10.5 12 4l8 6.5" /><path d="M6 9v10h12V9" /></>,
  paste: <><rect x="6" y="4.5" width="12" height="16" rx="2.5" /><path d="M9.5 4.5h5v2.5h-5z" /><path d="M9 12h6M9 15.5h4" /></>,
  alert: <><path d="M12 8.5v5" /><path d="M12 16.5v.5" /><path d="M10.3 4.2 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z" /></>,
  history: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l3 2" /></>,
  money: <><rect x="3" y="6.5" width="18" height="13" rx="2.5" /><path d="M12 9.5a3 3 0 1 0 0 7 3 3 0 0 0 0-7z" /></>,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  copy: <><rect x="8.5" y="8.5" width="11" height="11" rx="2.5" /><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" /></>,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  chevron: <path d="M9 6l6 6-6 6" />,
  minus: <path d="M6 12h12" />,
  plus: <path d="M12 5v14M5 12h14" />,
  user: <><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20a7 7 0 0 1 14 0" /></>,
  twice: <><rect x="4" y="5" width="11" height="6" rx="1.5" /><rect x="9" y="13" width="11" height="6" rx="1.5" /></>,
  swap: <><path d="M7 4L3 8l4 4" /><path d="M3 8h14" /><path d="M17 20l4-4-4-4" /><path d="M21 16H7" /></>,
};

export function Icon({ name, size = 18, className = "" }: { name: string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

/* Rises in with the screen; i staggers it. */
export function In({ i = 0, className = "", children, as: Tag = "div" }: { i?: number; className?: string; children: ReactNode; as?: "div" | "section" | "li" }) {
  return <Tag className={`a-in ${className}`} style={{ "--i": i } as CSSProperties}>{children}</Tag>;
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
export function RowLine({ n, row }: { n: number; row: Row }) {
  const odd = row.paid && row.amount === null;
  return (
    <li className={`flex items-center gap-3 px-4 py-3 ${odd ? "a-soft" : ""}`}>
      <span className="a-muted w-6 shrink-0 text-right text-[13px] tabular-nums">{n}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-medium leading-snug">{row.name}</p>
        <p className="a-muted mt-0.5 truncate text-[12.5px] leading-snug">{row.raw}</p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <span className={`a-num text-[15px] ${odd ? "a-warn" : row.paid ? "" : "a-muted"}`}>
          {row.amount !== null ? formatRM(row.amount) : row.paid ? "RM ?" : "—"}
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
