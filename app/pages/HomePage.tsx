import type { Paste } from "../../logic/types";
import { COLLECTION, formatRM, formatTime, reminderText, summary, unpaidNames, usePastes } from "../data";
import { Link, navigate } from "../router";
import { CopyButton, Icon, In, Notice } from "../ui";

export default function HomePage() {
  const { pastes, error } = usePastes();
  if (error) return <Notice>{error}</Notice>;
  if (!pastes) return <p className="a-muted py-10">Loading…</p>;
  if (pastes.length === 0) return <Empty />;

  const latest = pastes[pastes.length - 1];
  const s = summary(latest.rows);
  const target = s.names * COLLECTION.perHead;
  const pct = target ? Math.min(100, Math.round((s.total / target) * 100)) : 0;
  const unpaid = unpaidNames(latest.rows);
  const warnings = pastes.length > 1 ? latest.warnings : [];

  return (
    <div>
      <In className="mb-4 flex items-baseline justify-between gap-3">
        <p className="a-muted text-[15px]">{COLLECTION.club} · {COLLECTION.title}</p>
        <p className="a-muted text-[13px]">RM{COLLECTION.perHead} each</p>
      </In>

      {/* the total, like a balance */}
      <In i={1} className="a-hero p-5 md:p-7">
        <p className="a-muted text-[14px]">Collected so far</p>
        <p className="a-num mt-1 text-[clamp(2.6rem,12vw,3.6rem)] leading-none">{formatRM(s.total)}</p>
        <p className="a-muted mt-2 text-[14px]">of {formatRM(target)} if all {s.names} pay</p>
        <div className="a-bar mt-5" role="progressbar" aria-valuenow={s.paid} aria-valuemin={0} aria-valuemax={s.names} aria-label="Members paid">
          <span style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-[14px] font-medium">{s.paid} of {s.names} dah bayar</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" className="a-btn a-btn-primary" onClick={() => navigate("/app/paste")}>
            <Icon name="paste" size={17} /> Paste new list
          </button>
          <CopyButton text={reminderText(latest.rows)} label="Copy reminder" done="Reminder copied" />
        </div>
      </In>

      {/* what needs the bendahari next, as one list */}
      <In i={2} className="a-card a-divide mt-[var(--gap)] overflow-hidden">
        <StatusRow to="/app/warnings" icon="alert" tone={warnings.length ? "warn" : "ok"} title="Warnings" count={warnings.length}
          detail={warnings.length
            ? warnings.slice(0, 2).map((w) => w.name).join(", ") + (warnings.length > 2 ? ` and ${warnings.length - 2} more` : "")
            : pastes.length > 1 ? "Nothing changed since the last paste" : "Paste again later to check changes"} />
        <StatusRow to="/app/history" icon="user" tone="muted" title="Belum bayar" count={unpaid.length}
          detail={unpaid.length ? unpaid.slice(0, 3).join(", ") + (unpaid.length > 3 ? ` +${unpaid.length - 3}` : "") : "Everyone has paid"} />
      </In>

      <In i={4} as="section" className="mt-10">
        <div className="mb-1 flex items-center justify-between">
          <h2 className="text-[17px] font-semibold">Recent pastes</h2>
          <Link to="/app/history" className="a-muted inline-flex min-h-11 items-center text-[14px] font-semibold hover:text-[var(--text)]">See all</Link>
        </div>
        <ul className="a-card a-divide overflow-hidden">
          {pastes.slice().reverse().slice(0, 4).map((p) => (
            <PasteLine key={p.id} paste={p} n={pastes.indexOf(p) + 1} prev={pastes[pastes.indexOf(p) - 1]} />
          ))}
        </ul>
      </In>
    </div>
  );
}

function StatusRow({ to, icon, tone, title, count, detail }: { to: string; icon: string; tone: "warn" | "ok" | "muted"; title: string; count: number; detail: string }) {
  return (
    <Link to={to} className="a-press flex items-center gap-3.5 px-4 py-4 md:px-5">
      <span className={`a-pill a-pill-${tone} grid size-10 shrink-0 place-items-center !p-0`}><Icon name={icon} size={18} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">{title}</span>
        <span className="a-muted block truncate text-[13.5px]">{detail}</span>
      </span>
      <span className={`a-num text-[22px] ${tone === "warn" ? "a-warn" : ""}`}>{count}</span>
      <Icon name="chevron" size={18} className="a-muted shrink-0" />
    </Link>
  );
}

function PasteLine({ paste, n, prev }: { paste: Paste; n: number; prev?: Paste }) {
  const s = summary(paste.rows);
  const gained = prev ? s.paid - summary(prev.rows).paid : s.paid;
  return (
    <li>
      <Link to="/app/history" className="a-press flex items-center gap-3 px-4 py-3.5">
        <span className="a-soft grid size-10 shrink-0 place-items-center rounded-full"><Icon name="paste" size={18} /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold">Paste #{n}</span>
          <span className="a-muted block text-[13px]">{formatTime(paste.pastedAt)} · {s.names} names</span>
        </span>
        <span className="text-right">
          <span className="a-num block text-[15px]">{formatRM(s.total)}</span>
          <span className={`block text-[13px] ${paste.warnings.length && prev ? "a-warn" : "a-muted"}`}>
            {prev && paste.warnings.length ? `${paste.warnings.length} warning${paste.warnings.length > 1 ? "s" : ""}` : `+${gained} paid`}
          </span>
        </span>
      </Link>
    </li>
  );
}

function Empty() {
  return (
    <In className="a-card p-6 text-center md:p-10">
      <h1 className="a-h1">Start with the chain list</h1>
      <p className="a-muted mx-auto mt-3 max-w-[40ch] text-[15px]">Copy the WhatsApp list and paste it here. Kutip reads every name and keeps each paste.</p>
      <button type="button" className="a-btn a-btn-primary mt-6" onClick={() => navigate("/app/paste")}>Paste your first list</button>
    </In>
  );
}
