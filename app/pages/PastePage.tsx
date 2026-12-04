import { useState, type FormEvent } from "react";
import type { Row } from "../../logic/types";
import { formatRM, readList, savePaste, summary } from "../data";
import { navigate } from "../router";
import { SAMPLE_TEXT } from "../sample";
import { Heading, In, Notice, RowLine, Stat } from "../ui";

export default function PastePage() {
  const [text, setText] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function read(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setError(null);
    setRows(readList(text));
    window.scrollTo(0, 0);
  }

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await savePaste(text);
      navigate("/app/warnings");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  if (rows === null) {
    return (
      <form onSubmit={read}>
        <Heading sub="Copy the whole list from WhatsApp and paste it here. Kutip reads one line per person.">Paste the chain list</Heading>
        {error ? <Notice>{error}</Notice> : null}
        <In i={1} className="a-card p-3 md:p-4">
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={13} aria-label="The chain list"
            placeholder={"KUTIPAN KOKO DIS — RM50\n\n1. Siti ✅ 50\n2. Ahmad dah bayar 50\n3. Tan Wei Ling"}
            className="a-input min-h-[300px] resize-y" />
        </In>
        <In i={2} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button type="submit" disabled={!text.trim()} className="a-btn a-btn-primary w-full sm:w-auto">Read list</button>
          <button type="button" onClick={() => setText(SAMPLE_TEXT)} className="a-btn a-btn-soft w-full sm:w-auto">Use sample list</button>
        </In>
      </form>
    );
  }

  const s = summary(rows);
  const odd = rows.filter((r) => r.paid && r.amount === null).length;

  return (
    <div>
      <Heading sub="Skim it before saving. Ticked lines without an amount are shaded.">Check before saving</Heading>
      {error ? <Notice>{error}</Notice> : null}

      {rows.length === 0 ? (
        <>
          <Notice>Kutip couldn't read any names. Check that each person is on their own line.</Notice>
          <button type="button" onClick={() => setRows(null)} className="a-btn a-btn-soft">Edit list</button>
        </>
      ) : (
        <>
          <In i={1} className="a-card grid grid-cols-3 gap-3 p-4 md:p-5">
            <Stat label="dah bayar" value={`${s.paid}/${s.names}`} tone="ok" />
            <Stat label="belum" value={s.unpaid} />
            <Stat label="collected" value={formatRM(s.total)} />
          </In>
          {odd ? <In i={2} className="a-warn mt-3 text-[14px]">{odd} ticked without an amount</In> : null}

          <In i={2} className="mt-4">
            <ul className="a-card a-divide overflow-hidden">
              {rows.map((row, i) => <RowLine key={i} n={i + 1} row={row} />)}
            </ul>
          </In>

          {/* stays in reach while scrolling a 30-name list */}
          <div className="sticky bottom-[calc(env(safe-area-inset-bottom)+68px)] z-10 mt-4 flex gap-2 md:bottom-6">
            <button type="button" onClick={save} disabled={busy} className="a-btn a-btn-primary flex-1 shadow-lg sm:flex-none">{busy ? "Saving…" : "Save paste"}</button>
            <button type="button" onClick={() => setRows(null)} disabled={busy} className="a-btn a-btn-soft shadow-lg">Edit list</button>
          </div>
        </>
      )}
    </div>
  );
}
