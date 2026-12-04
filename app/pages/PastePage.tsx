import { useState, type FormEvent } from "react";
import { SAMPLE_TEXT } from "../sample";
import { formatRM, readList, savePaste, summary } from "../data";
import type { Row } from "../../logic/types";
import { navigate } from "../router";
import { Badge, Button, Card, PageHeading } from "../ui";

export default function PastePage() {
  const [text, setText] = useState("");
  const [step, setStep] = useState<1 | 2>(1);
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function read() {
    setError(null);
    setRows(readList(text));
    setStep(2);
  }

  function edit() {
    setError(null);
    setStep(1);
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

  return (
    <div className="mx-auto w-full max-w-xl">
      <PageHeading sub={step === 1 ? "Copy the whole list from WhatsApp and paste it here. Kutip reads one line per person." : "Skim the table before saving. Anything odd is easy to spot."}>
        {step === 1 ? "Paste the chain list" : "Check before saving"}
      </PageHeading>

      {error ? (
        <p className="mb-4 rounded-[10px] border border-sirih/30 bg-sirih/10 px-4 py-3 text-[15px] text-sirih">{error}</p>
      ) : null}

      {step === 1 ? (
        <StepOne text={text} onText={setText} onRead={read} onSample={() => setText(SAMPLE_TEXT)} />
      ) : (
        <StepTwo rows={rows} busy={busy} onSave={save} onEdit={edit} />
      )}
    </div>
  );
}

function StepOne({ text, onText, onRead, onSample }: {
  text: string;
  onText: (t: string) => void;
  onRead: () => void;
  onSample: () => void;
}) {
  function submit(e: FormEvent) {
    e.preventDefault();
    if (text.trim() !== "") onRead();
  }

  return (
    <form onSubmit={submit}>
      <Card className="p-4">
        <textarea
          value={text}
          onChange={(e) => onText(e.target.value)}
          rows={12}
          aria-label="The chain list"
          placeholder={"KUTIPAN KOKO DIS - RM50\n\n1. Siti \u2705 50\n2. Ahmad dah bayar 50\n3. Tan Wei Ling belum"}
          className="w-full resize-y rounded-[10px] border border-line bg-paper p-3 text-[15px] leading-relaxed outline-none placeholder:text-muted/60 focus:border-ink"
        />
      </Card>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Button type="submit" disabled={text.trim() === ""} className="w-full sm:w-auto">Read list</Button>
        <Button type="button" tone="light" onClick={onSample} className="w-full sm:w-auto">Use sample list</Button>
      </div>
    </form>
  );
}

function StepTwo({ rows, busy, onSave, onEdit }: {
  rows: Row[];
  busy: boolean;
  onSave: () => void;
  onEdit: () => void;
}) {
  const sum = summary(rows);

  if (rows.length === 0) {
    return (
      <div>
        <p className="rounded-[10px] border border-sirih/30 bg-sirih/10 px-4 py-3 text-[15px] text-sirih">
          Kutip couldn't read any names. Check that each person is on their own line.
        </p>
        <div className="mt-4">
          <Button tone="light" onClick={onEdit}>Edit list</Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-[10px] border border-line bg-sand px-4 py-3 text-[15px]">
        <span className="font-semibold">{sum.names} names</span>
        <Dot />
        <span className="text-daun font-semibold">{sum.paid} dah bayar</span>
        <Dot />
        <span className="font-semibold">{sum.unpaid} belum</span>
        <Dot />
        <span className="ml-auto font-semibold">{formatRM(sum.total)}</span>
      </div>

      <Card className="mt-4 overflow-hidden">
        <ul className="divide-y divide-line">
          {rows.map((row, i) => (
            <RowItem key={i} n={i + 1} row={row} />
          ))}
        </ul>
      </Card>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Button onClick={onSave} disabled={busy} className="w-full sm:w-auto">{busy ? "Saving\u2026" : "Save paste"}</Button>
        <Button tone="light" onClick={onEdit} disabled={busy} className="w-full sm:w-auto">Edit list</Button>
      </div>
    </div>
  );
}

function Dot() {
  return <span className="text-muted/70" aria-hidden="true">{"\u00b7"}</span>;
}

function RowItem({ n, row }: { n: number; row: Row }) {
  const strong = !row.paid || row.amount === null;
  return (
    <li className={`flex items-start gap-3 px-4 py-3 ${strong ? "bg-sand/60" : ""}`}>
      <span className="w-6 shrink-0 pt-0.5 text-right text-sm text-muted">{n}.</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-medium leading-snug">{row.name}</p>
        <p className="mt-0.5 truncate text-[13px] leading-snug text-muted">{row.raw}</p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <span className={`text-[15px] font-semibold tabular-nums ${row.amount === null ? "text-sirih" : ""}`}>
          {row.amount === null ? "RM ?" : formatRM(row.amount)}
        </span>
        <span>
          {row.paid
            ? <Badge tone="daun">dah bayar</Badge>
            : <Badge tone="muted">belum</Badge>}
        </span>
      </div>
    </li>
  );
}
