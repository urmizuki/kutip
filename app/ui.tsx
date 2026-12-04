import type { ReactNode } from "react";
import { Link } from "./router";

/* ---------------- brand bits ---------------- */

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

/* ---------------- icons ---------------- */

const ICONS: Record<string, ReactNode> = {
  paste: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  history: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l3 2" /></>,
  chat: <path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.5L3 21l2-5.5A8.4 8.4 0 1 1 21 11.5z" />,
  money: <><rect x="3" y="6.5" width="18" height="13" rx="2.5" /><path d="M12 9.5a3 3 0 1 0 0 7 3 3 0 0 0 0-7z" /><path d="M6 9.5h.01M18 16.5h.01" /></>,
  alert: <><path d="M12 8.5v5" /><path d="M12 16.5v.5" /><path d="M10.3 4.2 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z" /></>,
};

export function Icon({ name, size = 18, className = "" }: { name: string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

/* ---------------- layout pieces ---------------- */

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-[14px] border border-line bg-white ${className}`}>{children}</div>;
}

type ButtonTone = "ink" | "light" | "ghost";

const BUTTON_TONES: Record<ButtonTone, string> = {
  ink: "bg-ink text-paper hover:bg-ink-2",
  light: "border border-line bg-white text-ink hover:bg-sand",
  ghost: "text-ink hover:bg-sand",
};

export function Button({ onClick, disabled, tone = "ink", type = "button", className = "", children }: {
  onClick?: () => void;
  disabled?: boolean;
  tone?: ButtonTone;
  type?: "button" | "submit";
  className?: string;
  children: ReactNode;
}) {
  return (
    <button type={type} onClick={onClick} disabled={disabled}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] px-5 text-[15px] font-medium transition-colors ${BUTTON_TONES[tone]} ${disabled ? "cursor-not-allowed opacity-40" : ""} ${className}`}>
      {children}
    </button>
  );
}

export function Badge({ tone = "sirih", className = "", children }: {
  tone?: "sirih" | "daun" | "kunyit" | "muted";
  className?: string;
  children: ReactNode;
}) {
  const tones = {
    sirih: "bg-sirih/10 text-sirih",
    daun: "bg-daun/10 text-daun",
    kunyit: "bg-kunyit text-ink",
    muted: "bg-sand text-muted",
  };
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${tones[tone]} ${className}`}>{children}</span>;
}

/* The screen heading (not the wordmark). */
export function PageHeading({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-5">
      <h1 className="font-serif text-[clamp(1.9rem,7vw,2.4rem)] leading-tight tracking-[-0.01em]">{children}</h1>
      {sub ? <p className="mt-1.5 text-[15px] leading-snug text-muted">{sub}</p> : null}
    </div>
  );
}

export function NavLink({ to, active, className = "", children }: {
  to: string;
  active: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link to={to} aria-current={active ? "page" : undefined} className={className}>
      {children}
    </Link>
  );
}