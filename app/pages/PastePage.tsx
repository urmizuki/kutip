import { useRef, useState, type FormEvent } from "react";
import type { Row } from "../../logic/types";
import { formatRM, keepEarlier, readListAI, savePaste, summary, useKutipan, usePastes, type ReadBy } from "../data";
import { navigate } from "../router";
import { SAMPLE_TEXT } from "../sample";
import { FirstKutipan, NewKutipanLink } from "../Kutipan";
import { Heading, Icon, In, Notice, RowLine, Tile } from "../ui";

export default function PastePage() {
  const [text, setText] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [by, setBy] = useState<ReadBy>("sample");
  const { active } = useKutipan();
  const { pastes } = usePastes();
  const [raw, setRaw] = useState<Row[] | null>(null); // as read, saved as proof; rows below are what counts
  const area = useRef<HTMLTextAreaElement>(null);

  // one tap on phones that allow it; otherwise fall back to the box below
  async function pasteClipboard() {
    try {
      const t = await navigator.clipboard.readText();
      if (t.trim()) { setText(t); setHint(null); return; }
      setHint("Your clipboard is empty. Copy the list in WhatsApp first.");
    } catch {
      setHint("Your browser blocked it. Press and hold the box below, then tap Paste.");
    }
    area.current?.focus();
  }

  async function read(e: FormEvent) {
    e.preventDefault();
    if (!text.trim() || reading) return;
    setError(null);
    setReading(true);
    const result = await readListAI(text);
    setReading(false);
    setBy(result.by);
    setRaw(result.rows);
    // a tick or line missing from this list keeps the earlier payment, same as after saving
    setRows(keepEarlier(pastes?.length ? pastes[pastes.length - 1].rows : null, result.rows, active.id));
    window.scrollTo(0, 0);
  }

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await savePaste(text, raw ?? undefined);
      navigate("/app/warnings");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  if (!active.id) return <FirstKutipan />;

  if (rows === null) {
    const lines = text.split("\n").filter((l) => l.trim()).length;
    return (
      <form onSubmit={read}>
        <Heading sub="Copy the whole list from the WhatsApp group and drop it in. Kutip reads one line per person.">Paste the chain list</Heading>
        {error ? <Notice>{error}</Notice> : null}

        <In i={1} className="a-hero flex items-center gap-4 p-4 md:p-5">
          <Tile icon="paste" tone="amber" size="lg" />
          <span className="min-w-0 flex-1">
            <span className="a-muted block text-[13px]">{active.club}</span>
            <span className="a-h2 block truncate">{active.title}</span>
          </span>
          <span className="text-right">
            <span className="a-num block text-[20px] leading-none">{formatRM(active.perHead)}</span>
            <span className="a-muted text-[12.5px]">seorang</span>
          </span>
        </In>
        <In i={1} className="a-muted mt-1 flex flex-wrap items-center gap-x-1 text-[13.5px]">
          <span>Pasting into {active.title}. A different collection?</span>
          <NewKutipanLink className="inline-flex min-h-11 items-center gap-1 font-semibold text-[var(--accent)]" />
        </In>

        {text ? (
          <In i={2} className="a-card mt-3 overflow-hidden">
            <div className="flex items-center gap-2 border-b a-line px-4 py-2.5 text-[13px]">
              <span className="a-pill a-pill-ok">{lines} line{lines === 1 ? "" : "s"}</span>
              <span className="a-muted">ready to read</span>
              <button type="button" onClick={() => setText("")} className="a-muted ml-auto font-semibold hover:underline">Clear</button>
            </div>
            <textarea ref={area} readOnly={reading} value={text} onChange={(e) => setText(e.target.value)} rows={12} aria-label="The chain list"
              className="k-paste block w-full resize-y bg-transparent px-4 py-3 outline-none" />
          </In>
        ) : (
          <In i={2} className="a-card mt-3 p-4 md:p-6">
            <p className="a-muted mb-3 text-[14px]">Copy the whole message, header and all:</p>
            <ChatBubble />
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <button type="button" onClick={pasteClipboard} className="a-btn a-btn-accent w-full sm:w-auto">
                <Icon name="paste" size={17} /> Paste from WhatsApp
              </button>
              <button type="button" onClick={() => setText(SAMPLE_TEXT)} className="a-btn a-btn-soft w-full sm:w-auto">Try the sample list</button>
            </div>
            {hint ? <p className="a-muted mt-3 text-[13.5px]">{hint}</p> : null}
            <textarea ref={area} value={text} onChange={(e) => setText(e.target.value)} rows={1} aria-label="The chain list"
              placeholder="…or paste it here by hand" className="k-paste a-input mt-3 resize-none" />
          </In>
        )}

        {text ? (
          <div className="sticky bottom-[calc(env(safe-area-inset-bottom)+68px)] z-10 mt-4 md:bottom-6">
            <button type="submit" disabled={reading} aria-busy={reading} className="a-btn a-btn-accent w-full shadow-lg sm:w-auto">
              {reading ? <><span className="k-spin" aria-hidden="true" /> ILMU is reading the list…</> : <>Read list <Icon name="arrow" size={17} /></>}
            </button>
            <p className="a-muted mt-2 text-[13px]" aria-live="polite">{reading ? "Usually a few seconds. Kutip sends only this list." : ""}</p>
          </div>
        ) : null}

        <In i={3} as="section" className="mt-8">
          <h2 className="mb-1 text-[17px] font-semibold">How Kutip reads it</h2>
          <ul>
            {HOW.map((h) => (
              <li key={h.title} className="flex gap-3.5 py-3">
                <Tile icon={h.icon} size="sm" />
                <span>
                  <span className="block text-[15px] font-semibold">{h.title}</span>
                  <span className="a-muted block text-[14px] leading-snug">{h.body}</span>
                </span>
              </li>
            ))}
          </ul>
        </In>
      </form>
    );
  }

  const s = summary(rows, active.perHead);
  const odd = rows.filter((r) => r.paid && r.amount === null).length;

  return (
    <div>
      <Heading sub="Check the names and amounts before saving. A tick with no amount on its line counts as the kutipan's price, shown in grey.">Check before saving</Heading>
      <ReadByLine by={by} />
      {error ? <Notice>{error}</Notice> : null}

      {rows.length === 0 ? (
        <>
          <Notice>Kutip couldn't read any names. Check that each person is on their own line.</Notice>
          <button type="button" onClick={() => setRows(null)} className="a-btn a-btn-soft">Edit list</button>
        </>
      ) : (
        <>
          {/* a breakdown down one line ending in the total, like a transfer summary */}
          <In i={1} className="a-hero p-5 md:p-6">
            <p className="a-muted text-[13px]">Kutip read {s.names} people</p>
            <ul className="k-ladder my-3">
              <li><span className="k-dot" style={{ background: "var(--ok)" }} /><span className="flex-1">Dah bayar</span><b className="a-num">{s.paid}</b></li>
              <li><span className="k-dot" /><span className="flex-1">Belum bayar</span><b className="a-num">{s.unpaid}</b></li>
              {odd && active.perHead > 0 ? <li className="a-muted"><span className="k-dot" /><span className="flex-1">No amount on the line, counted as {formatRM(active.perHead)}</span><b className="a-num">{odd}</b></li> : null}
              {odd && !(active.perHead > 0) ? <li className="a-warn"><span className="k-dot" style={{ background: "var(--warn)" }} /><span className="flex-1">Ticked, no amount</span><b className="a-num">{odd}</b></li> : null}
            </ul>
            <div className="flex items-end justify-between border-t a-line pt-3">
              <span className="a-muted text-[13px]">Collected</span>
              <span className="a-num text-[34px] leading-none">{formatRM(s.total)}</span>
            </div>
          </In>
          <In i={2} className="mt-4">
            <ul className="a-card a-divide overflow-hidden">
              {rows.map((row, i) => <RowLine key={i} n={i + 1} row={row} perHead={active.perHead} />)}
            </ul>
          </In>

          {/* stays in reach while scrolling a 30-name list */}
          <div className="sticky bottom-[calc(env(safe-area-inset-bottom)+68px)] z-10 mt-4 flex gap-2 md:bottom-6">
            <button type="button" onClick={save} disabled={busy} className="a-btn a-btn-accent flex-1 shadow-lg sm:flex-none">{busy ? "Saving…" : "Save paste"}</button>
            <button type="button" onClick={() => setRows(null)} disabled={busy} className="a-btn a-btn-soft shadow-lg">Edit list</button>
          </div>
        </>
      )}
    </div>
  );
}

const HOW = [
  { icon: "check", title: "Ticks, “dah bayar” or an amount", body: "Any of these counts as paid. A tick with no amount is flagged so you can ask." },
  { icon: "rows", title: "One person per line", body: "Numbers, emoji and the header at the top are fine. Kutip skips them." },
  { icon: "history", title: "Changes show up next time", body: "Paste again later and Kutip warns you if a name goes missing or an amount changes." },
];

/* The chain list as it looks in the group, so the bendahari knows what to copy. */
function ChatBubble() {
  return (
    <div className="k-bubble" aria-hidden="true">
      <p className="font-bold">KUTIPAN KOKO DIS — RM50</p>
      <p className="k-bubble-sub">Bayar sebelum 15/12 ya 🙏</p>
      <ol className="mt-2 space-y-0.5">
        <li>1. Siti ✅ 50</li>
        <li>2. Ahmad dah bayar 50</li>
        <li>3. Tan Wei Ling</li>
        <li>4. Arjun ✅ 50</li>
        <li className="k-bubble-more">…</li>
      </ol>
      <span className="k-bubble-time">9:41 ✓✓</span>
    </div>
  );
}

/* Says who read the list, and never claims ILMU when it wasn't ILMU. */
function ReadByLine({ by }: { by: ReadBy }) {
  const text = {
    ilmu: "Read by ILMU. It can still misread a messy line, so skim before you save.",
    rules: "ILMU couldn't be reached, so Kutip's own reader read this list. Check it carefully before you save.",
    sample: "This is the sample list. Once the server is connected, ILMU reads the lists you paste.",
  }[by];
  return (
    <In i={1} className="-mt-2 mb-5 flex items-start gap-2.5">
      <span className={`a-pill ${by === "ilmu" ? "a-pill-amber" : "a-pill-muted"} shrink-0`}>{by === "ilmu" ? "ILMU" : by === "rules" ? "Backup reader" : "Sample"}</span>
      <p className="a-muted text-[13.5px] leading-snug">{text}</p>
    </In>
  );
}
