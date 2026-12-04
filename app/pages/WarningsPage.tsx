import type { Warning, WarningType } from "../../logic/types";
import { formatRM, formatTime, summary, usePastes, warningMessage } from "../data";
import { Link, navigate } from "../router";
import { CopyButton, Heading, Icon, In, Notice, Stat } from "../ui";

// most serious first
const GROUPS: { type: WarningType; title: string; why: string; icon: string; tone: "warn" | "amber" | "ok" }[] = [
  { type: "missing", title: "Name gone from the list", why: "Someone may have pasted over their line. Check before you chase them.", icon: "minus", tone: "warn" },
  { type: "unticked", title: "✅ removed", why: "They were marked paid last time. Ask before you count them as belum.", icon: "swap", tone: "warn" },
  { type: "amount_changed", title: "Amount changed", why: "The amount next to their name is different from last time.", icon: "swap", tone: "amber" },
  { type: "duplicate", title: "Listed twice", why: "Counted once in your totals. Ask them to remove the extra line.", icon: "twice", tone: "amber" },
  { type: "new", title: "New name", why: "Joined since the last paste.", icon: "plus", tone: "ok" },
];

export default function WarningsPage() {
  const { pastes, error } = usePastes();
  if (error) return <Notice>{error}</Notice>;
  if (!pastes) return <p className="a-muted py-10">Loading…</p>;

  if (pastes.length === 0) {
    return (
      <>
        <Heading sub="Kutip compares every paste with the one before it.">What changed</Heading>
        <In i={1}><button type="button" className="a-btn a-btn-primary" onClick={() => navigate("/app/paste")}>Paste your first list</button></In>
      </>
    );
  }

  const n = pastes.length;
  const latest = pastes[n - 1];
  const s = summary(latest.rows);

  if (n === 1) {
    return (
      <>
        <Heading sub="Paste the list again later and Kutip will show what changed.">First list saved</Heading>
        <Summary paid={s.paid} names={s.names} unpaid={s.unpaid} total={s.total} />
      </>
    );
  }

  const groups = GROUPS.map((g) => ({ ...g, items: latest.warnings.filter((w) => w.type === g.type) })).filter((g) => g.items.length);

  return (
    <div>
      <Heading sub={<>Paste #{n} vs #{n - 1} · {formatTime(latest.pastedAt)}</>}>What changed</Heading>

      {groups.length === 0 ? (
        <In i={1} className="a-card flex items-center gap-3 p-5">
          <span className="a-pill a-pill-ok grid size-9 place-items-center !p-0"><Icon name="check" size={18} /></span>
          <span className="text-[15px] font-medium">No changes since the last paste</span>
        </In>
      ) : (
        <div className="flex flex-col gap-[var(--gap)]">
          {groups.map((g, gi) => (
            <In key={g.type} i={gi + 1} as="section" className="a-card overflow-hidden">
              <header className="flex items-start gap-3 p-4 pb-3 md:p-5 md:pb-3">
                <span className={`a-pill a-pill-${g.tone} grid size-9 shrink-0 place-items-center !p-0`}><Icon name={g.icon} size={17} /></span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-[16px] font-semibold leading-tight">{g.title} <span className="a-muted font-medium">· {g.items.length}</span></h2>
                  <p className="a-muted mt-1 text-[13.5px] leading-snug">{g.why}</p>
                </div>
              </header>
              <ul className="a-divide border-t a-line">
                {g.items.map((w, i) => <WarningRow key={i} w={w} />)}
              </ul>
            </In>
          ))}
        </div>
      )}

      <In i={groups.length + 1} className="mt-8">
        <Summary paid={s.paid} names={s.names} unpaid={s.unpaid} total={s.total} />
        <Link to="/app/history" className="mt-4 inline-block text-[14px] font-semibold underline underline-offset-4">See all pastes</Link>
      </In>
    </div>
  );
}

function WarningRow({ w }: { w: Warning }) {
  const msg = warningMessage(w);
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 md:px-5">
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-medium">{w.name}</p>
        {w.before || w.after ? (
          <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[13px]">
            {w.before ? <span className="a-pill a-pill-warn font-mono !font-medium line-through decoration-1">{w.before}</span> : null}
            {w.before && w.after ? <Icon name="arrow" size={13} className="a-muted" /> : null}
            {w.after ? <span className={`a-pill font-mono !font-medium ${w.type === "amount_changed" ? "a-pill-amber" : "a-pill-muted"}`}>{w.after}</span> : null}
          </p>
        ) : null}
      </div>
      {msg ? <CopyButton text={msg} label="Copy message" className="!min-h-9 !px-3.5 text-[13.5px]" /> : null}
    </li>
  );
}

function Summary({ paid, names, unpaid, total }: { paid: number; names: number; unpaid: number; total: number }) {
  return (
    <div className="a-card grid grid-cols-3 gap-3 p-4 md:p-5">
      <Stat label="dah bayar" value={`${paid}/${names}`} tone="ok" />
      <Stat label="belum" value={unpaid} />
      <Stat label="collected" value={formatRM(total)} />
    </div>
  );
}
