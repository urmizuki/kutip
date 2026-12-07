import { useState } from "react";
import Activity from "../Activity";
import { formatRM, reminderText, summary, unpaidNames, useKutipan, usePastes, type KeptRow } from "../data";
import { FirstKutipan, KutipanStrip } from "../Kutipan";
import ClubMoney, { AddMoneyIn } from "../ClubMoney";
import { Link, navigate } from "../router";
import { CopyButton, EmptyArt, Fill, Icon, In, Notice, Tile } from "../ui";

export default function HomePage() {
  const { pastes, error } = usePastes();
  const { active, list } = useKutipan();
  const [adding, setAdding] = useState(false);
  if (list.length === 0) return <FirstKutipan />;
  if (error) return <Notice>{error}</Notice>;
  if (!pastes) return <p className="a-muted py-10">Loading…</p>;
  if (pastes.length === 0) {
    return (
      <div>
        <Empty title={active.title} perHead={active.perHead} />
        <ClubMoney i={3} />
        <Activity i={4} />
      </div>
    );
  }

  const latest = pastes[pastes.length - 1];
  const s = summary(latest.rows, active.perHead);
  const target = s.names * active.perHead;
  // the bar shows people, like the words next to it ("287 of 312 paid"), not ringgit
  const pct = s.names ? Math.round((s.paid / s.names) * 100) : 0;
  const unpaid = unpaidNames(latest.rows);
  const warnings = pastes.length > 1 ? latest.warnings : [];
  const keptCount = latest.rows.filter((r: KeptRow) => r.kept && r.paid).length;

  return (
    <div>
      <In><KutipanStrip /></In>

      {/* the kutipan's balance, straight on the page like a bank balance */}
      <In i={1} as="section" className="mt-8" aria-label={`${active.title} collected so far`}>
        <p className="a-muted text-[14px]">{active.title} · collected</p>
        <p className="a-num mt-1 text-[44px] leading-none md:text-[52px]">{formatRM(s.total)}</p>
        <p className="a-muted mt-2.5 text-[14px]">
          of {formatRM(target)} · <span className="text-[var(--text)]">{s.paid} of {s.names} paid</span>
        </p>
        {keptCount ? (
          <Link to="/app/warnings" className="a-muted mt-1.5 inline-flex min-h-8 items-center gap-1 text-[13px] hover:text-[var(--text)]">
            Includes {keptCount} kept as paid after a tick or line went missing <Icon name="chevron" size={14} />
          </Link>
        ) : null}
        <div className="k-progress mt-3" role="progressbar" aria-valuenow={s.paid} aria-valuemin={0} aria-valuemax={s.names} aria-label="Members paid">
          <Fill p={(pct) / 100} />
        </div>
        <div className="k-actions mt-6">
          <button type="button" className="a-btn a-btn-accent" onClick={() => navigate("/app/paste")}>
            <Icon name="paste" size={17} /> Paste list
          </button>
          <CopyButton text={reminderText(latest.rows)} label="Remind" done="Copied" />
          <button type="button" className="a-btn a-btn-soft" onClick={() => setAdding(true)}>
            <Icon name="plus" size={17} /> Add money
          </button>
        </div>
      </In>

      {/* what needs the bendahari next */}
      <In i={2} as="section" className="mt-10" aria-labelledby="needs-you">
        <h2 id="needs-you" className="a-h2">Needs you</h2>
        <div className="k-rows mt-1">
          <StatusRow to="/app/warnings" icon="alert" tone={warnings.length ? "warn" : "muted"} title="Warnings" count={warnings.length}
            detail={warnings.length
              ? warnings.slice(0, 2).map((w) => w.name).join(", ") + (warnings.length > 2 ? ` and ${warnings.length - 2} more` : "")
              : pastes.length > 1 ? "Nothing changed since the last paste" : "Paste again later to check changes"} />
          <StatusRow to="/app/history" icon="waiting" tone="muted" title="Belum bayar" count={unpaid.length}
            detail={unpaid.length ? unpaid.slice(0, 3).join(", ") + (unpaid.length > 3 ? ` +${unpaid.length - 3}` : "") : "Everyone has paid"} />
        </div>
      </In>

      <ClubMoney i={3} />
      <Activity i={4} />

      {adding ? <AddMoneyIn onClose={() => setAdding(false)} /> : null}
    </div>
  );
}

function StatusRow({ to, icon, tone, title, count, detail }: { to: string; icon: string; tone: "warn" | "muted"; title: string; count: number; detail: string }) {
  return (
    <Link to={to} className="k-row a-press">
      <Tile icon={icon} tone={tone} />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">{title}</span>
        <span className="a-muted block truncate text-[13.5px]">{detail}</span>
      </span>
      <span className={`a-num text-[22px] ${tone === "warn" ? "a-warn" : ""}`}>{count}</span>
      <Icon name="chevron" size={18} className="a-muted shrink-0" />
    </Link>
  );
}

function Empty({ title, perHead }: { title: string; perHead: number }) {
  return (
    <div>
    <In className="mb-4"><KutipanStrip /></In>
    <In i={1} className="a-card p-6 text-center md:p-10">
      <EmptyArt className="mx-auto mb-6 w-full max-w-[260px]" />
      <h1 className="a-h1">Paste the list for {title}</h1>
      <p className="a-muted mx-auto mt-3 max-w-[40ch] text-[15px]">{formatRM(perHead)} each. Copy the WhatsApp chain list and paste it here. Kutip reads every name and keeps each paste.</p>
      <button type="button" className="a-btn a-btn-accent mt-6" onClick={() => navigate("/app/paste")}>Paste your first list</button>
    </In>
    </div>
  );
}
