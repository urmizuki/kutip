import { useEffect, useState } from "react";

/* Dev-only tweak panel for the Malam look. Each knob writes a CSS variable on .k-app.
   ` (backtick) shows or hides it; the state lives in the URL hash (#k=...), so a link
   keeps the settings. Rendered only under `vite dev` (see App.tsx), never in the build. */

type Knob = { key: string; label: string; group: string } & (
  | { kind: "color"; def: string }
  | { kind: "range"; def: number; min: number; max: number; step: number; unit: string }
);

const KNOBS: Knob[] = [
  { key: "--accent", label: "Accent (kunyit)", group: "Colour", kind: "color", def: "#f2b632" },
  { key: "--bg", label: "Page", group: "Colour", kind: "color", def: "#17140f" },
  { key: "--surface", label: "Cards", group: "Colour", kind: "color", def: "#221e17" },
  { key: "--hero-a", label: "Total card glow", group: "Colour", kind: "color", def: "#3a2f1c" },
  { key: "--hero-b", label: "Total card base", group: "Colour", kind: "color", def: "#1d1912" },
  { key: "--warn", label: "Warning", group: "Colour", kind: "color", def: "#f07a55" },
  { key: "--h-size", label: "Heading size", group: "Type", kind: "range", def: 32, min: 24, max: 48, step: 1, unit: "px" },
  { key: "--h-track", label: "Heading tracking", group: "Type", kind: "range", def: -0.025, min: -0.05, max: 0.02, step: 0.005, unit: "em" },
  { key: "--r-card", label: "Card corners", group: "Shape", kind: "range", def: 18, min: 0, max: 32, step: 1, unit: "px" },
  { key: "--r-btn", label: "Button corners", group: "Shape", kind: "range", def: 999, min: 0, max: 999, step: 1, unit: "px" },
  { key: "--gap", label: "Card gap", group: "Shape", kind: "range", def: 14, min: 6, max: 32, step: 1, unit: "px" },
  { key: "--rise", label: "Rise distance", group: "Motion", kind: "range", def: 6, min: 0, max: 48, step: 1, unit: "px" },
  { key: "--rise-ms", label: "Rise time", group: "Motion", kind: "range", def: 280, min: 100, max: 1400, step: 20, unit: "ms" },
  { key: "--stagger", label: "Stagger", group: "Motion", kind: "range", def: 20, min: 0, max: 200, step: 5, unit: "ms" },
];

type State = Record<string, string | number>;

function fromHash(): State {
  const m = location.hash.match(/k=([^&]+)/);
  if (!m) return {};
  try { return JSON.parse(decodeURIComponent(atob(m[1]))) as State; } catch { return {}; }
}

function value(k: Knob, v: string | number) {
  return k.kind === "range" ? `${v}${k.unit}` : String(v);
}

export default function TweakPanel() {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<State>(fromHash);
  const [note, setNote] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "`" && !(e.target instanceof HTMLTextAreaElement) && !(e.target instanceof HTMLInputElement)) setOpen((o) => !o);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  // write the variables, and the hash so the link keeps them
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(".k-app");
    if (!el) return;
    for (const k of KNOBS) {
      if (k.key in state) el.style.setProperty(k.key, value(k, state[k.key]));
      else el.style.removeProperty(k.key);
    }
    const keys = Object.keys(state);
    const hash = keys.length ? `#k=${btoa(encodeURIComponent(JSON.stringify(state)))}` : "";
    history.replaceState(null, "", location.pathname + location.search + hash);
  }, [state]);

  function flash(t: string) { setNote(t); setTimeout(() => setNote(""), 1600); }
  async function copyText(t: string, what: string) {
    try { await navigator.clipboard.writeText(t); flash(`${what} copied`); } catch { flash("Couldn't copy"); }
  }
  const css = () => `.k-app {\n${KNOBS.filter((k) => k.key in state).map((k) => `  ${k.key}: ${value(k, state[k.key])};`).join("\n")}\n}`;

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} title="Tweak panel (`)"
        className="fixed bottom-[84px] right-3 z-50 rounded-full bg-[#fbf8f2] px-3 py-1.5 text-[12px] font-semibold text-[#17140f] shadow-lg md:bottom-4">
        Tweak
      </button>
    );
  }

  const groups = [...new Set(KNOBS.map((k) => k.group))];
  return (
    <aside className="fixed bottom-[76px] right-3 z-50 max-h-[70svh] w-[300px] overflow-y-auto rounded-[14px] border border-white/10 bg-[#0f0d0a]/95 p-4 text-[13px] text-[#fbf8f2] shadow-2xl backdrop-blur md:bottom-4"
      aria-label="Tweak panel">
      <div className="mb-3 flex items-center justify-between">
        <b>Tweak · Malam</b>
        <button type="button" onClick={() => setOpen(false)} className="opacity-70 hover:opacity-100" aria-label="Close">✕</button>
      </div>
      {groups.map((g) => (
        <fieldset key={g} className="mb-3">
          <legend className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] opacity-60">{g}</legend>
          {KNOBS.filter((k) => k.group === g).map((k) => {
            const v = state[k.key] ?? k.def;
            const set = (nv: string | number) => setState((s) => ({ ...s, [k.key]: nv }));
            return (
              <label key={k.key} className="mb-2 flex items-center gap-2">
                <span className="w-[118px] shrink-0 opacity-85">{k.label}</span>
                {k.kind === "color" ? (
                  <input type="color" value={String(v)} onChange={(e) => set(e.target.value)} className="h-6 w-10 cursor-pointer rounded border-0 bg-transparent" />
                ) : (
                  <>
                    <input type="range" min={k.min} max={k.max} step={k.step} value={Number(v)} onChange={(e) => set(Number(e.target.value))} className="min-w-0 flex-1 accent-[#f2b632]" />
                    <span className="w-12 text-right tabular-nums opacity-70">{v}</span>
                  </>
                )}
              </label>
            );
          })}
        </fieldset>
      ))}
      <p className="mb-2 opacity-60">Motion knobs show on the next screen you open.</p>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" onClick={() => copyText(css(), "CSS")} className="rounded-full bg-white/10 px-3 py-1.5 font-semibold">Copy CSS</button>
        <button type="button" onClick={() => copyText(location.href, "Link")} className="rounded-full bg-white/10 px-3 py-1.5 font-semibold">Copy link</button>
        <button type="button" onClick={() => setState({})} className="rounded-full bg-white/10 px-3 py-1.5 font-semibold">Reset</button>
      </div>
      {note ? <p className="mt-2 text-[#f2b632]">{note}</p> : null}
    </aside>
  );
}
