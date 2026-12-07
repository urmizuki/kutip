import { useState } from "react";
import { AddMoneyIn } from "../app/ClubMoney";
import { allKutipanPastes, summary, useKutipan, type Kutipan } from "../app/data";
import { formatMoney, moneySummary, useMoney } from "../app/money";
import { navigate } from "../app/router";
import { EmptyArt, Fill, Heading, Icon, In, Tile } from "../app/ui";
import { AddSpend, SpendList } from "./Spends";
import type { Paste } from "../logic/types";

/* The club's money on one page: what the collections target, what came in
   (members + sponsors), what went out, and what's left — the Budget shape from
   CONTRACT.md. All time, not just this month: a balance sheet has no period.
   Below the totals: every spend, each with its receipt photo when it was snapped. */

export default function MoneyPage() {
  const book = useMoney();
  useKutipan(); // re-render after a paste, a switch or a new kutipan
  const [adding, setAdding] = useState(false);
  const [spending, setSpending] = useState(false);

  const collections = allKutipanPastes()
    .map(({ kutipan, pastes }) => ({ kutipan, latest: pastes.at(-1) }))
    .filter((c): c is { kutipan: Kutipan; latest: Paste } => !!c.latest);
  const members = collections.reduce((t, { kutipan, latest }) => t + summary(latest.rows, kutipan.perHead).total, 0);
  const target = collections.reduce((t, { kutipan, latest }) => t + summary(latest.rows).names * kutipan.perHead, 0);
  const m = moneySummary(book, members, "all");

  if (collections.length === 0 && book.spends.length === 0 && book.income.length === 0) {
    return (
      <div>
        <Heading sub={<>Target, money in, spending and balance — the whole club money story.</>}>Money</Heading>
        <In i={1} className="a-card p-6 text-center md:p-10">
          <EmptyArt className="mx-auto mb-6 w-full max-w-[260px]" />
          <h2 className="a-h2">No money yet</h2>
          <p className="a-muted mx-auto mt-3 max-w-[40ch] text-[15px]">Paste the WhatsApp list and add money in. Everything the club collects and spends shows up here.</p>
          <div className="k-actions mt-6">
            <button type="button" className="a-btn a-btn-accent" onClick={() => navigate("/app/paste")}>Paste your first list</button>
            <button type="button" className="a-btn a-btn-soft" onClick={() => setAdding(true)}><Icon name="plus" size={17} /> Add money</button>
            <button type="button" className="a-btn a-btn-soft" onClick={() => setSpending(true)}><Icon name="receipt" size={17} /> Add spend</button>
          </div>
        </In>
        {adding ? <AddMoneyIn onClose={() => setAdding(false)} /> : null}
        {spending ? <AddSpend onClose={() => setSpending(false)} /> : null}
      </div>
    );
  }

  const collectedPct = target ? Math.min(1, m.members / target) : 0;
  const spentPct = m.moneyIn ? Math.min(100, (m.spent / m.moneyIn) * 100) : 0;
  const owed = book.spends.filter((s) => s.paidBy !== "club" && !s.repaid);
  const owedTo = [...new Set(owed.map((s) => s.paidBy))];
  const maxCat = Math.max(1, ...m.byCategory.map((c) => c.total));

  return (
    <div>
      <Heading sub={<>Every kutipan, sponsor and receipt — the whole club money story.</>}>Money</Heading>

      {/* the club's balance, straight on the page like a bank balance */}
      <In i={1} as="section" aria-label="Balance in the club">
        <p className="a-muted text-[14px]">Balance in the club</p>
        <p className="a-num mt-1 text-[44px] leading-none md:text-[52px]">{formatMoney(m.left)}</p>
        <p className="a-muted mt-2.5 text-[14px]">
          {formatMoney(m.moneyIn)} in · <span className="text-[var(--text)]">{formatMoney(m.spent)} out</span>
        </p>
        <div className="k-actions mt-6">
          <button type="button" className="a-btn a-btn-soft" onClick={() => setAdding(true)}>
            <Icon name="plus" size={17} /> Add money
          </button>
          <button type="button" className="a-btn a-btn-soft" onClick={() => setSpending(true)}>
            <Icon name="receipt" size={17} /> Add spend
          </button>
        </div>
      </In>

      {collections.length ? (
        <In i={2} as="section" className="mt-10" aria-labelledby="money-collections">
          <h2 id="money-collections" className="a-h2">Collections</h2>
          <p className="a-muted mt-1 text-[13px]">{formatMoney(m.members)} collected of {formatMoney(target)} targeted</p>
          <div className="k-progress mt-3" role="progressbar" aria-valuenow={Math.round(collectedPct * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Collected of target">
            <Fill p={collectedPct} />
          </div>
          <div className="k-rows mt-2">
            {collections.map(({ kutipan, latest }) => {
              const s = summary(latest.rows, kutipan.perHead);
              const t = s.names * kutipan.perHead;
              return (
                <div key={kutipan.id} className="k-row">
                  <Tile icon="rows" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium">{kutipan.title}</span>
                    <span className="a-muted block text-[13.5px]">{s.paid} of {s.names} paid · {formatMoney(s.total)} of {formatMoney(t)}</span>
                  </span>
                </div>
              );
            })}
          </div>
        </In>
      ) : null}

      <In i={3} as="section" className="mt-10" aria-labelledby="money-statement">
        <h2 id="money-statement" className="a-h2">Statement</h2>
        <dl className="k-statement mt-3">
          <div>
            <dt>Money in<small>Members {formatMoney(m.members)} · Sponsors and others {formatMoney(m.other)}</small></dt>
            <dd className="a-ok">+{formatMoney(m.moneyIn)}</dd>
          </div>
          <div>
            <dt>Spent
              <span className="k-split mt-2 block" role="img" aria-label={`${Math.round(spentPct)}% of the money in is spent`}><Fill p={spentPct / 100} /></span>
            </dt>
            <dd>−{formatMoney(m.spent)}</dd>
          </div>
          <div className="is-total">
            <dt>Left in the club</dt>
            <dd>{formatMoney(m.left)}</dd>
          </div>
        </dl>

        {owed.length ? (
          <div className="k-rows">
            <div className="k-row">
              <Tile icon="waiting" tone="amber" />
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-medium">Owed back to {owedTo.length === 1 ? owedTo[0] : `${owedTo.length} people`}</span>
                {owedTo.length > 1 ? <span className="a-muted block truncate text-[13px]" title={owedTo.join(", ")}>{owedTo.join(", ")}</span> : null}
              </span>
              <span className="a-num text-[15px]">{formatMoney(m.owedBack)}</span>
            </div>
          </div>
        ) : null}
      </In>

      <In i={4} as="section" className="mt-10" aria-labelledby="money-spending">
        <div className="flex items-center justify-between gap-3">
          <h2 id="money-spending" className="a-h2">Spending</h2>
          <button type="button" className="a-muted flex items-center gap-1 text-[14px] font-semibold hover:text-[var(--text)]" onClick={() => setSpending(true)}>
            <Icon name="plus" size={16} /> Add
          </button>
        </div>
        <SpendList />
      </In>

      {m.byCategory.length ? (
        <In i={5} as="section" className="mt-10" aria-labelledby="money-where">
          <h2 id="money-where" className="a-h2">Where it went</h2>
          <ul className="mt-3 flex flex-col gap-3">
            {m.byCategory.map((c) => (
              <li key={c.id} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 text-[14px]">
                <span>{c.label}</span>
                <span className="a-num">{formatMoney(c.total)}</span>
                <span className="k-catbar col-span-2"><Fill p={c.total / maxCat} /></span>
              </li>
            ))}
          </ul>
        </In>
      ) : null}

      {adding ? <AddMoneyIn onClose={() => setAdding(false)} /> : null}
      {spending ? <AddSpend onClose={() => setSpending(false)} /> : null}
    </div>
  );
}
