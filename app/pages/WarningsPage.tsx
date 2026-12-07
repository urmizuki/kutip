import type { Warning, WarningType } from "../../logic/types";
import { formatRM, formatTime, isBelum, setBelum, summary, useKutipan, usePastes, warningMessage, type KeptRow } from "../data";
import { Link, navigate } from "../router";
import { CopyButton, EmptyArt, Heading, Icon, In, Notice, Tile } from "../ui";

// most serious first
const GROUPS: { type: WarningType; title: string; why: string; icon: string; tone: "warn" | "amber" | "ok" }[] = [
  { type: "missing", title: "Name gone from the list", why: "Someone may have pasted over their line. Check before you chase them.", icon: "person-minus", tone: "warn" },
  { type: "unticked", title: "Tick removed", why: "They were marked paid last time. Ask before you count them as belum.", icon: "tick-off", tone: "warn" },
  { type: "amount_changed", title: "Amount changed", why: "The amount next to their name is different from last time.", icon: "swap", tone: "amber" },
  { type: "duplicate", title: "Listed twice", why: "Counted once in your totals. Ask them to remove the extra line.", icon: "twice", tone: "amber" },
  { type: "new", title: "New name", why: "Joined since the last paste.", icon: "person-plus", tone: "ok" },
];

export default function WarningsPage() {
  const { pastes, error } = usePastes();
  const { active } = useKutipan();
  if (error) return <Notice>{error}</Notice>;
  if (!pastes) return <p className="a-muted py-10">Loading…</p>;

  if (pastes.length === 0) {
    return (
      <>
        <Heading sub="Kutip compares every paste with the one before it.">What changed</Heading>
        <In i={1} className="a-card p-6 text-center md:p-10">
          <EmptyArt className="mx-auto mb-5 w-full max-w-[240px]" />
          <button type="button" className="a-btn a-btn-accent" onClick={() => navigate("/app/paste")}>Paste your first list</button>
        </In>
      </>
    );
  }

  const n = pastes.length;
  const latest = pastes[n - 1];
  const s = summary(latest.rows, active.perHead);

  if (n === 1) {
    return (
      <>
        <Heading sub="Paste the list again later and Kutip will show what changed.">First list saved</Heading>
        <In i={1} className="a-muted text-[14px]">{s.paid} of {s.names} have paid so far, {formatRM(s.total)} collected.</In>
      </>
    );
  }

  const groups = GROUPS.map((g) => ({ ...g, items: latest.warnings.filter((w) => w.type === g.type) })).filter((g) => g.items.length);

  return (
    <div>
      <Heading sub={<>Paste #{n} vs #{n - 1} · {formatTime(latest.pastedAt)}</>}>What changed</Heading>

      {groups.length === 0 ? (
        <In i={1} className="a-card flex items-center gap-3 p-5">
          <Tile icon="check" tone="ok" size="sm" />
          <span className="text-[15px] font-medium">No changes since the last paste</span>
        </In>
      ) : (
        <div className="flex flex-col gap-[var(--gap)]">
          {groups.map((g, gi) => (
            <In key={g.type} i={gi + 1} as="section" className="a-card overflow-hidden">
              <header className="flex items-start gap-3 p-4 pb-3 md:p-5 md:pb-3">
                <Tile icon={g.icon} tone={g.tone} />
                <div className="min-w-0 flex-1">
                  <h2 className="text-[16px] font-semibold leading-tight">{g.title} <span className="a-muted font-medium">· {g.items.length}</span></h2>
                  <p className="a-muted mt-1 text-[13.5px] leading-snug">{g.why}</p>
                </div>
              </header>
              <ul className="a-divide border-t a-line">
                {g.items.map((w, i) => <WarningRow key={i} w={w} kutipanId={active.id} row={latest.rows.find((r) => r.name === w.name)} />)}
              </ul>
            </In>
          ))}
        </div>
      )}

      <In i={groups.length + 1} className="a-muted mt-8 flex flex-wrap items-center gap-x-2 text-[14px]">
        <span>Now {s.paid} of {s.names} have paid, {formatRM(s.total)} collected.</span>
        <Link to="/app/history" className="inline-flex min-h-11 items-center font-semibold text-[var(--text)] underline underline-offset-4">See every paste</Link>
      </In>
    </div>
  );
}

function WarningRow({ w, kutipanId, row }: { w: Warning; kutipanId: string; row?: KeptRow }) {
  const msg = warningMessage(w);
  // a payment Kutip kept because the tick or the line vanished: say so, and let the bendahari overrule it
  const keepable = w.type === "unticked" || w.type === "missing";
  const belum = keepable && isBelum(kutipanId, w.name);
  const kept = keepable && !!row?.kept && row.paid;
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 md:px-5">
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-medium">{w.name}</p>
        {w.before || w.after ? (
          <p className="a-muted mt-0.5 flex flex-wrap items-center gap-1.5 text-[13.5px]">
            {w.before ? <span className="line-through decoration-[var(--warn)] decoration-2">{w.before}</span> : null}
            {w.before && w.after ? <Icon name="arrow" size={13} /> : null}
            {w.after ? <span className={w.type === "amount_changed" ? "font-semibold text-[var(--amber)]" : ""}>{w.after}</span> : null}
          </p>
        ) : null}
      </div>
      {msg ? <CopyButton text={msg} label="Copy message" tone="line" className="!min-h-10 !px-3.5 text-[13.5px]" /> : null}
      {kept || belum ? (
        <div className="k-keep basis-full">
          {belum ? (
            <>
              <span className="text-[13.5px]">Counted as <b>belum</b>. The total no longer includes them.</span>
              <button type="button" onClick={() => setBelum(kutipanId, w.name, false)} className="k-keep-btn">Undo</button>
            </>
          ) : (
            <>
              <span className="text-[13.5px]"><Icon name="check" size={14} className="mr-1 inline text-[var(--ok)]" />Still counted as paid{row?.amount != null ? ` (${formatRM(row.amount)})` : ""}. Someone may have pasted over their line.</span>
              <button type="button" onClick={() => setBelum(kutipanId, w.name, true)} className="k-keep-btn">Count as belum</button>
            </>
          )}
        </div>
      ) : null}
    </li>
  );
}
