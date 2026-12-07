import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  addSpend, canReadReceipts, CATEGORIES, formatMoney, readReceipt, receiptImage, setSpendRepaid, useMoney,
} from "../app/money";
import { Icon, Tile, useExit } from "../app/ui";
import type { Spend } from "../logic/types";

/* Spending on the Money page: the list of receipts, a sheet to add one (snap the receipt and
   ILMU reads the shop, date and total, or type them), and the saved photo behind each one. */

function today() {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}

function shortDate(d: string) {
  return new Date(`${d}T00:00:00`).toLocaleDateString("en-MY", { day: "numeric", month: "short" });
}

/* Phone photos are often 3-8MB; the server takes 5MB. 1600px JPEG is plenty to read a receipt. */
async function shrinkPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no canvas");
    ctx.fillStyle = "#fff"; // a PNG with transparency becomes white, not black
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/* The bottom-sheet frame every sheet here shares (same as Add money in). */
function Sheet({ title, onClose: done, onSubmit, children }: {
  title: string; onClose: () => void; onSubmit?: (e: FormEvent) => void; children: ReactNode;
}) {
  const [closing, onClose] = useExit(done);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [onClose]);
  const id = `sheet-${title.replace(/\W+/g, "-").toLowerCase()}`;
  const Tag = onSubmit ? "form" : "div";
  const root = document.querySelector(".k-app") ?? document.body;
  return createPortal(
    <div className="k-sheet-back" data-closing={closing ? "" : undefined} onClick={onClose}>
      <Tag className="k-sheet" role="dialog" aria-modal="true" aria-labelledby={id} onSubmit={onSubmit} onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 id={id} className="a-h2">{title}</h2>
          <button type="button" onClick={onClose} className="a-muted grid size-11 place-items-center rounded-full hover:text-[var(--text)]" aria-label="Close">✕</button>
        </div>
        {children}
      </Tag>
    </div>,
    root,
  );
}

type Photo =
  | { state: "reading"; preview: string }
  | { state: "read"; preview: string; receiptId: string }
  | { state: "unread"; preview: string; message: string };

export function AddSpend({ onClose }: { onClose: () => void }) {
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [shop, setShop] = useState("");
  const [total, setTotal] = useState("");
  const [date, setDate] = useState(today);
  const [category, setCategory] = useState("other");
  const [byMember, setByMember] = useState(false);
  const [member, setMember] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const shopRef = useRef<HTMLInputElement>(null);
  const photos = canReadReceipts();

  useEffect(() => {
    if (!photos) shopRef.current?.focus();
  }, [photos]);
  // ILMU couldn't read it: the fields are enabled again, so the shop is next
  useEffect(() => {
    if (photo?.state === "unread") shopRef.current?.focus();
  }, [photo?.state]);

  async function choose(file: File | undefined) {
    if (!file) return;
    setError(null);
    let image: string;
    try {
      image = await shrinkPhoto(file);
    } catch {
      setPhoto(null);
      return setError("That file isn't a photo Kutip can open. Try a JPG or PNG.");
    }
    setPhoto({ state: "reading", preview: image });
    try {
      const read = await readReceipt(image);
      if (!read) {
        setPhoto({ state: "unread", preview: image, message: "Couldn't read this receipt. Type the shop and total below." });
        return;
      }
      setPhoto({ state: "read", preview: image, receiptId: read.receiptId });
      setShop(read.shop);
      setTotal(String(read.total));
      if (read.date <= today()) setDate(read.date);
    } catch (err) {
      setPhoto({ state: "unread", preview: image, message: err instanceof Error ? err.message : "Couldn't send the photo." });
    }
  }

  function save(e: FormEvent) {
    e.preventDefault();
    const value = Number(total.replace(/[^\d.]/g, ""));
    if (!shop.trim()) return setError("Write the shop name.");
    if (!Number.isFinite(value) || value <= 0) return setError("Write a total above RM0.");
    if (byMember && !member.trim()) return setError("Write who paid for it.");
    setSaving(true);
    addSpend({
      shop: shop.trim(),
      total: Math.round(value * 100) / 100,
      date,
      category,
      paidBy: byMember ? member.trim() : "club",
      ...(photo?.state === "read" ? { receiptId: photo.receiptId } : {}),
    })
      .then(() => onClose())
      .catch((err: unknown) => {
        setSaving(false);
        setError(err instanceof Error ? err.message : "Could not save it.");
      });
  }

  const reading = photo?.state === "reading";
  return (
    <Sheet title="Add spend" onClose={onClose} onSubmit={save}>
      {photos ? (
        <div className="mb-5">
          <input ref={fileRef} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} aria-hidden="true"
            onChange={(e) => { void choose(e.target.files?.[0]); e.target.value = ""; }} />
          {photo ? (
            <div className="flex items-center gap-3 rounded-2xl border border-[var(--line)] p-2.5">
              <img src={photo.preview} alt="Your receipt" className="size-16 shrink-0 rounded-xl object-cover" />
              <div className="min-w-0 flex-1 text-[14px]" aria-live="polite">
                {photo.state === "reading" ? <p className="font-medium">ILMU is reading the receipt…</p> : null}
                {photo.state === "read" ? <p className="font-medium"><span className="a-ok">Read by ILMU.</span> Check the numbers below.</p> : null}
                {photo.state === "unread" ? <p className="a-warn">{photo.message}</p> : null}
              </div>
              <button type="button" className="a-btn a-btn-soft shrink-0 px-3 text-[13.5px]" disabled={reading} onClick={() => fileRef.current?.click()}>Retake</button>
            </div>
          ) : (
            <button type="button" className="a-btn a-btn-soft w-full" onClick={() => fileRef.current?.click()}>
              <Icon name="camera" size={18} /> Snap the receipt
            </button>
          )}
          {!photo ? <p className="a-muted mt-2 text-center text-[13px]">ILMU fills in the shop, date and total. Or type them below.</p> : null}
        </div>
      ) : null}

      <label className="block">
        <span className="mb-1.5 block text-[14px] font-semibold">Shop</span>
        <input ref={shopRef} value={shop} onChange={(e) => setShop(e.target.value)} maxLength={120} autoCapitalize="words" className="a-input" placeholder="Mydin Seri Kembangan" disabled={reading} />
      </label>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1.5 block text-[14px] font-semibold">Total (RM)</span>
          <input value={total} onChange={(e) => setTotal(e.target.value)} inputMode="decimal" maxLength={10} className="a-input a-num" placeholder="86.40" disabled={reading} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[14px] font-semibold">Date</span>
          <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} className="a-input" disabled={reading} />
        </label>
      </div>

      <fieldset className="mt-4">
        <legend className="mb-2 text-[14px] font-semibold">What for?</legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(CATEGORIES).map(([id, label]) => (
            <button key={id} type="button" aria-pressed={category === id} onClick={() => setCategory(id)} className="k-chip">{label}</button>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-4">
        <legend className="mb-2 text-[14px] font-semibold">Who paid?</legend>
        <div className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={!byMember} onClick={() => setByMember(false)} className="k-chip">Club money</button>
          <button type="button" aria-pressed={byMember} onClick={() => setByMember(true)} className="k-chip">A member, to pay back</button>
        </div>
        {byMember ? (
          <input value={member} onChange={(e) => setMember(e.target.value)} maxLength={120} autoCapitalize="words" className="a-input mt-3" placeholder="Their name" aria-label="Who paid" autoFocus />
        ) : null}
      </fieldset>

      {error ? <p className="a-warn mt-3 text-[14px]" role="alert">{error}</p> : null}

      <button type="submit" className="a-btn a-btn-accent mt-5 w-full" disabled={reading || saving}>
        {saving ? "Saving…" : `Add ${formatMoney(Number(total.replace(/[^\d.]/g, "")) || 0)} spend`}
      </button>
    </Sheet>
  );
}

function ReceiptPhoto({ spend, onClose }: { spend: Spend; onClose: () => void }) {
  const [image, setImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    receiptImage(spend.id).then(setImage, (err: unknown) => setError(err instanceof Error ? err.message : "Could not load it."));
  }, [spend.id]);
  return (
    <Sheet title={spend.shop} onClose={onClose}>
      <p className="a-muted -mt-2 mb-4 text-[14px]">{shortDate(spend.date)} · {formatMoney(spend.total)}</p>
      {image ? <img src={image} alt={`Receipt from ${spend.shop}`} className="w-full rounded-2xl border border-[var(--line)]" /> : null}
      {!image && !error ? <p className="a-muted py-10 text-center text-[14px]">Loading the photo…</p> : null}
      {error ? <p className="a-warn text-[14px]" role="alert">{error}</p> : null}
    </Sheet>
  );
}

/* Every spend, newest first. A member's spend can be marked paid back. */
export function SpendList() {
  const book = useMoney();
  const [all, setAll] = useState(false);
  const [viewing, setViewing] = useState<Spend | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const spends = [...book.spends].reverse().sort((a, b) => b.date.localeCompare(a.date));
  if (!spends.length) return <p className="a-muted mt-3 text-[14px]">No spending yet. Add a receipt when the club buys something.</p>;
  const shown = all ? spends : spends.slice(0, 6);

  function toggle(s: Spend) {
    setBusy(s.id);
    setError(null);
    setSpendRepaid(s.id, !s.repaid)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not save it."))
      .finally(() => setBusy(null));
  }

  return (
    <>
      <div className="k-rows mt-2">
        {shown.map((s) => {
          const member = s.paidBy !== "club";
          return (
            <div key={s.id} className="k-row">
              {s.receiptId ? (
                <button type="button" className="shrink-0 rounded-[12px]" onClick={() => setViewing(s)} aria-label={`See the receipt photo from ${s.shop}`}>
                  <Tile icon="receipt" tone="ok" />
                </button>
              ) : (
                <Tile icon="receipt" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium">{s.shop}</span>
                <span className="a-muted block truncate text-[13.5px]">
                  {shortDate(s.date)} · {CATEGORIES[s.category] ?? "Other"}
                  {member ? <> · paid by {s.paidBy}</> : null}
                </span>
              </span>
              <span className="flex shrink-0 flex-col items-end gap-1">
                <span className="a-num text-[15px]">−{formatMoney(s.total)}</span>
                {member ? (
                  <button type="button" className={`text-[12.5px] font-semibold ${s.repaid ? "a-ok" : "text-[var(--accent)]"}`} disabled={busy === s.id} onClick={() => toggle(s)} aria-label={s.repaid ? `${s.paidBy} is paid back. Tap to undo.` : `Mark ${s.paidBy} as paid back`}>
                    {s.repaid ? "Paid back ✓" : "Mark paid back"}
                  </button>
                ) : null}
              </span>
            </div>
          );
        })}
      </div>
      {error ? <p className="a-warn mt-2 text-[14px]" role="alert">{error}</p> : null}
      {spends.length > 6 ? (
        <button type="button" className="a-muted mt-2 text-[14px] font-semibold hover:text-[var(--text)]" onClick={() => setAll(!all)}>
          {all ? "Show fewer" : `Show all ${spends.length}`}
        </button>
      ) : null}
      {viewing ? <ReceiptPhoto spend={viewing} onClose={() => setViewing(null)} /> : null}
    </>
  );
}
