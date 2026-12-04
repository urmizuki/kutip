import React, { useEffect, useRef, useState, type ReactNode } from "react";
import "./landing.css";

const APP = "/app";
const REPO = "https://github.com/urmizuki/kutip";

/* ---------------- small pieces ---------------- */

function Logo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 132 36" className={className} role="img" aria-label="Kutip">
      <circle cx="18" cy="18" r="16" fill="#f2b632" />
      <circle cx="18" cy="18" r="12.2" fill="none" stroke="#d9951a" strokeWidth="1.6" />
      <path d="M11.5 18.6l4.3 4.3 8.6-9.4" fill="none" stroke="#fffaf0" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <text x="40" y="26" fontFamily="IBM Plex Sans, sans-serif" fontWeight="600" fontSize="24" letterSpacing="-0.6" fill="currentColor">kutip</text>
    </svg>
  );
}

const ICONS: Record<string, ReactNode> = {
  chat: <path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.5L3 21l2-5.5A8.4 8.4 0 1 1 21 11.5z" />,
  lock: <><rect x="4.5" y="10.5" width="15" height="10" rx="2.5" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></>,
  history: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l3 2" /></>,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  spark: <><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /><path d="M19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z" /></>,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  swap: <><path d="M7 4L3 8l4 4" /><path d="M3 8h14" /><path d="M17 20l4-4-4-4" /><path d="M21 16H7" /></>,
  dots: <><circle cx="5" cy="12" r="1.2" /><circle cx="12" cy="12" r="1.2" /><circle cx="19" cy="12" r="1.2" /></>,
  alert: <><path d="M12 8v5" /><path d="M12 16.5v.5" /></>,
};
function Icon({ name, size = 18, className = "" }: { name: string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

function Button({ href, children, tone = "ink", className = "" }: { href: string; children: ReactNode; tone?: "ink" | "paper"; className?: string }) {
  const tones = {
    ink: "bg-ink text-paper hover:bg-ink-2",
    paper: "bg-paper text-ink hover:bg-white",
  };
  return (
    <a href={href} className={`k-btn inline-flex items-center justify-center gap-2 rounded-[10px] px-5 py-3 text-[15px] font-medium ${tones[tone]} ${className}`}>
      {children}
    </a>
  );
}

function Tabs<T extends string>({ items, value, onChange, tone }: { items: readonly T[]; value: T; onChange: (v: T) => void; tone: "light" | "dark" }) {
  const on = tone === "dark" ? "bg-paper text-ink border-paper" : "bg-ink text-paper border-ink";
  const off = tone === "dark" ? "text-paper border-paper/40 hover:border-paper" : "text-ink border-ink/30 hover:border-ink";
  return (
    <div role="tablist" className="flex flex-wrap justify-center gap-2">
      {items.map((it) => (
        <button key={it} role="tab" aria-selected={it === value} onClick={() => onChange(it)}
          className={`k-btn rounded-full border px-4 py-2 text-sm font-medium ${it === value ? on : off}`}>
          {it}
        </button>
      ))}
    </div>
  );
}

/* the glass collection card used in the hero and the tab section */
function CollectionCard({ club, amount, pill, actions = false, footer = false, className = "" }: {
  club: string; amount: string; pill: string; actions?: boolean; footer?: boolean; className?: string;
}) {
  return (
    <div className={`k-glass flex flex-col items-center rounded-[14px] px-5 text-center text-paper ${className}`}>
      <p className="mt-[22%] text-sm text-paper/85">{club}</p>
      <p className="mt-1 text-[clamp(2.2rem,4vw,3.1rem)] font-semibold leading-none tracking-[-0.03em]">{amount}</p>
      <span className="mt-4 rounded-full bg-kunyit px-4 py-1.5 text-[13px] font-semibold text-ink">{pill}</span>
      {actions && (
        <div className="mt-auto mb-6 flex gap-3">
          {["plus", "swap", "dots"].map((n, i) => (
            <span key={n} className={`grid size-9 place-items-center rounded-full ${i === 0 ? "bg-paper text-ink" : "bg-paper/15"}`}><Icon name={n} size={16} /></span>
          ))}
          <span className="grid size-9 place-items-center rounded-full bg-paper/15 text-[12px] font-semibold">RM</span>
        </div>
      )}
      {footer && (
        <div className="mt-auto mb-3 grid w-full grid-cols-2 gap-2 rounded-[10px] bg-paper p-2 text-left text-ink">
          {[["lock", "No bank details"], ["history", "Every paste kept"]].map(([ic, t]) => (
            <span key={t} className="flex items-center gap-2 rounded-[8px] border border-line px-2 py-2 text-[12px] font-medium leading-tight">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-kunyit"><Icon name={ic} size={13} /></span>{t}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function PhotoCard({ photo, label, amount, chip, className = "h-[400px] w-[260px]" }: { photo: string; label: string; amount: string; chip: ReactNode; className?: string }) {
  return (
    <div className={`relative shrink-0 snap-center overflow-hidden rounded-[14px] text-paper ${className}`}>
      <img src={photo} alt="" className="k-photo absolute inset-0 size-full object-cover" loading="lazy" />
      <div className="absolute inset-0 bg-gradient-to-b from-ink/35 via-ink/5 to-ink/55" />
      <div className="relative mt-20 text-center">
        <p className="text-sm text-paper/90">{label}</p>
        <p className="mt-1 text-4xl font-semibold tracking-[-0.03em]">{amount}</p>
        <span className="mt-3 inline-block rounded-full bg-paper px-3 py-1 text-xs font-semibold text-ink">Collection</span>
      </div>
      <div className="absolute inset-x-3 bottom-3 rounded-[10px] bg-paper p-3 text-ink">{chip}</div>
    </div>
  );
}

function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>("[data-reveal]");
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
    }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

/* Feature sections: their heading, text and buttons (data-fx) fade in while at least 20% of the
   section is on screen and fade out again when it leaves, like the original page. */
function useSectionFade() {
  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>("[data-fx]")];
    const bySection = new Map<Element, HTMLElement[]>();
    for (const el of els) {
      const s = el.closest("section") ?? el;
      bySection.set(s, [...(bySection.get(s) ?? []), el]);
    }
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) {
        const need = Math.min(0.2 * en.boundingClientRect.height, 0.5 * window.innerHeight);
        const on = en.isIntersecting && en.intersectionRect.height >= need;
        bySection.get(en.target)?.forEach((el) => el.classList.toggle("is-on", on));
      }
    }, { threshold: Array.from({ length: 21 }, (_, i) => i / 20) });
    bySection.forEach((_, s) => io.observe(s));
    return () => io.disconnect();
  }, []);
}

/* Background media (data-parallax) drifts at 1/6 of the scroll, 0 when its section is centred. */
function useParallax() {
  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>("[data-parallax]")];
    let raf = 0;
    const lg = matchMedia("(min-width: 1024px)");
    const update = () => {
      raf = 0;
      for (const el of els) {
        if (!lg.matches) { el.style.transform = ""; continue; }
        const r = el.parentElement!.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) continue;
        const ty = (window.innerHeight / 2 - (r.top + r.height / 2)) / 6;
        el.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0)`;
      }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update(); addEventListener("scroll", onScroll, { passive: true }); addEventListener("resize", onScroll);
    return () => { removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); cancelAnimationFrame(raf); };
  }, []);
}

/* ---------------- sections ---------------- */

function Header() {
  // over the hero photo the header is light; it hides while scrolling down and comes back on scroll up
  const [onHero, setOnHero] = useState(true);
  const [hidden, setHidden] = useState(false);
  const [menu, setMenu] = useState(false); // phones: the nav links drop down from a menu button
  useEffect(() => {
    let last = window.scrollY;
    const f = () => {
      const y = window.scrollY;
      const lg = matchMedia("(min-width: 1024px)").matches;
      setOnHero(lg ? y <= 0 : y < window.innerHeight * 0.85);
      // like the original: out of the way inside the hero, and slid up while scrolling down
      setHidden((lg && y > 0 && y < window.innerHeight - 200) || (y > 88 && y > last));
      if (y > 88 && y > last) setMenu(false);
      last = y;
    };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(false); };
    f(); addEventListener("scroll", f, { passive: true }); addEventListener("keydown", esc);
    return () => { removeEventListener("scroll", f); removeEventListener("keydown", esc); };
  }, []);
  const links = [["How it works", "#how"], ["Privacy", "#privacy"], ["Money page", "#money"], ["Team", "#team"]];
  const solid = !onHero || menu;
  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-[color,background-color,transform] duration-300 ${hidden && !menu ? "-translate-y-full" : ""} ${solid ? "border-b border-line bg-paper/95 text-ink backdrop-blur" : "text-paper"}`}>
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-8 px-5 md:px-8">
        <a href="/" className="shrink-0"><Logo className="h-8 w-auto" /></a>
        <nav className="hidden gap-7 text-[15px] md:flex">
          {links.map(([t, h]) => <a key={h} href={h} className="opacity-90 hover:opacity-100">{t}</a>)}
        </nav>
        <div className="ml-auto flex items-center gap-3 sm:gap-5">
          <a href={REPO} className="hidden text-[15px] opacity-90 hover:opacity-100 md:block">GitHub</a>
          <Button href={APP} tone={solid ? "ink" : "paper"} className="py-2.5">Paste a list</Button>
          <button type="button" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-controls="k-menu"
            aria-label={menu ? "Close menu" : "Open menu"}
            className="-mr-2 grid size-11 place-items-center rounded-full md:hidden">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              {menu ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>
      {menu && (
        <nav id="k-menu" className="border-t border-line px-5 pb-4 md:hidden">
          {[...links, ["GitHub", REPO]].map(([t, h]) => (
            <a key={h} href={h} onClick={() => setMenu(false)} className="flex h-12 items-center border-b border-line text-[17px] last:border-0">{t}</a>
          ))}
        </nav>
      )}
    </header>
  );
}

/* lg and up: the first scroll switches the hero to the "checked" view; back at the top it switches back.
   Two states with CSS transitions (see .k-hero in landing.css), not scroll-scrubbed. */
function useHeroState() {
  const [b, setB] = useState(false);
  useEffect(() => {
    const f = () => setB(window.scrollY > 0);
    f(); addEventListener("scroll", f, { passive: true });
    return () => removeEventListener("scroll", f);
  }, []);
  return b;
}

const SIDE_KOKO = (
  <div className="flex items-center gap-3 text-left">
    <span className="grid size-8 place-items-center rounded-full bg-daun/15 text-daun"><Icon name="check" size={15} /></span>
    <div className="flex-1"><b className="block text-[13px]">Siti A. · dah bayar</b><small className="text-[11px] text-muted">Today, 21:04</small></div>
    <b className="text-[13px]">+RM50</b>
  </div>
);
const SIDE_BATCH = (
  <div className="flex items-center gap-3 text-left">
    <span className="grid size-8 place-items-center rounded-full bg-sirih/15 text-sirih"><Icon name="alert" size={15} /></span>
    <div className="flex-1"><b className="block text-[13px]">Name missing · Hakim</b><small className="text-[11px] text-muted">Paste #3 vs #2</small></div>
    <b className="text-[13px] text-sirih">Check</b>
  </div>
);

function Hero() {
  const b = useHeroState();
  // the white panel grows from the card's size to cover the whole width
  // Measured once per resize and handed to CSS:
  //  --sx       how far the white panel scales to cover the width
  //  --pw/--ph  the hero's real size (page width without the scrollbar), so the card's copy of
  //             the picture lines up exactly with the background
  //  --co-y, --co-k, --co-dy  where the coin is, and how to scale/move it so it lands where the
  //             coin sits in the card shot (hero-card.webp) before that shot fades in
  const ref = useRef<HTMLElement>(null);
  const [vars, setVars] = useState<Record<string, string | number>>({ "--sx": 5 });
  useEffect(() => {
    const f = () => {
      const el = ref.current; if (!el) return;
      const vw = el.clientWidth, vh = el.clientHeight;
      const ch = vh * 0.63, cw = ch * 720 / 1016;
      // hero.webp is 16:10 and drawn with object-fit: cover
      const W = Math.max(vw, vh * 1.6), H = W / 1.6;
      const posY = vw / vh >= 2 ? 0.56 : 0.72;
      const coinY = (vh - H) * posY + 0.718 * H;   // coin centre in hero.webp: 50%, 71.8%
      const coinD = 0.2014 * W;                     // coin width: 20.1% of the picture
      const k = (0.511 * cw) / coinD;               // in the card shot the coin is 51.1% of the card width
      const targetY = vh - ch + 0.497 * ch;         // and its centre is at 49.7% of the card height
      setVars({ "--sx": (vw + 16) / cw, "--pw": `${vw}px`, "--ph": `${vh}px`,
        "--co-y": `${coinY.toFixed(1)}px`, "--co-k": k.toFixed(4), "--co-dy": `${(targetY - coinY).toFixed(1)}px` });
    };
    f(); addEventListener("resize", f);
    return () => removeEventListener("resize", f);
  }, []);
  return (
    <section ref={ref} {...(b ? { "data-b": "" } : {})} style={vars as React.CSSProperties}
      className="k-hero relative h-[100svh] min-h-[640px] overflow-hidden bg-ink text-paper lg:min-h-0">
      <div className="k-hero-bg absolute inset-0 overflow-hidden">
        {/* phones get a portrait render of the same desk scene (Blender scene HeroDeskPhone) */}
        <picture>
          <source media="(max-width: 767px)" srcSet="/landing/hero-phone.webp" />
          <img src="/landing/hero.webp" alt="A 3D Kutip coin with a tick standing on a dark desk between matching stacks of coins"
            className="k-hero-photo absolute inset-x-0 bottom-0 h-[72%] w-full object-cover object-[50%_45%] md:inset-0 md:h-full" {...{ fetchpriority: "high" }} />
        </picture>
        <div className="k-hero-shade absolute inset-0" />
      </div>

      <div className="k-hero-layer absolute inset-0 hidden lg:block">
        <div className="k-hero-panel" />
        <div className="k-hero-head absolute inset-x-0 px-8 text-center text-ink">
          <h2 className="font-serif text-[clamp(2.2rem,3.8vw,3.6rem)] leading-none tracking-[-0.015em]">Your chain list, checked</h2>
          <p className="mx-auto mt-3 max-w-[72ch] text-[17px] text-ink/75">
            Members keep copy-pasting in WhatsApp as usual. You paste the latest list once, and Kutip flags missing names, removed ✅ and changed amounts.
          </p>
          <div className="mt-5"><Button href={APP}>Try a paste</Button></div>
        </div>
        <div className="k-hero-group">
          <div className="k-hero-side k-hero-l"><PhotoCard photo="/landing/tab-koko.webp" label="Koko club · Dec" amount="RM1,250" chip={SIDE_KOKO} className="size-full" /></div>
          <div className="k-hero-side k-hero-r"><PhotoCard photo="/landing/tab-batch.webp" label="Batch dinner" amount="RM3,400" chip={SIDE_BATCH} className="size-full" /></div>
          <div className="k-hero-frame">
            {/* underneath: the card's own shot of the coin; on top: a window onto the hero picture that
                shrinks onto the coin while the card shrinks, then fades away */}
            <img src="/landing/hero-card.webp" alt="" className="k-hero-cardimg absolute inset-0 size-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-b from-ink/25 via-ink/0 to-ink/70" />
            <img src="/landing/hero.webp" alt="" className="k-hero-win" />
            <div className="k-hero-shade k-hero-winshade" />
            <div className="k-hero-chip absolute inset-x-3 bottom-3 rounded-[10px] bg-paper p-3 text-ink">
              <div className="flex items-center gap-3 text-left">
                <span className="grid size-8 place-items-center rounded-full bg-kunyit text-ink"><Icon name="check" size={15} /></span>
                <div className="flex-1"><b className="block text-[13px]">25 / 30 dah bayar</b><small className="text-[11px] text-muted">Koko club · checked</small></div>
                <b className="text-[13px]">RM1,250</b>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="k-hero-copy relative mx-auto flex h-full max-w-[1200px] flex-col items-center justify-start px-5 pt-28 text-center md:px-8 md:pt-[max(88px,11svh)]">
        <h1 className="k-enter font-serif text-[clamp(3.2rem,5.4vw,6rem)] leading-[0.95] tracking-[-0.02em]">Every RM, checked</h1>
        <p className="k-enter k-enter-2 mt-5 max-w-[44ch] text-lg leading-relaxed text-paper/85">
          Paste the WhatsApp chain list. Kutip reads every name, flags what changed, and shows the group where the money went.
        </p>
        <div className="k-enter k-enter-3 mt-7"><Button href={APP} tone="paper">Paste your list</Button></div>
      </div>
    </section>
  );
}

/* phones and tablets: the same "checked" view as a normal section */
function Checked() {
  // the middle card is the biggest, so the row opens scrolled to it when it doesn't fit the screen
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = row.current; if (!el) return;
    const centre = () => {
      const mid = el.children[1] as HTMLElement | undefined;
      if (!mid || el.scrollWidth <= el.clientWidth) return;
      const r = el.getBoundingClientRect(), m = mid.getBoundingClientRect();
      el.scrollLeft += m.left + m.width / 2 - (r.left + r.width / 2);
    };
    // phones fire resize when the address bar hides; only re-centre when the width really changes
    let w = innerWidth;
    const onResize = () => { if (innerWidth !== w) { w = innerWidth; centre(); } };
    centre(); addEventListener("resize", onResize);
    return () => removeEventListener("resize", onResize);
  }, []);
  return (
    <section className="bg-white px-5 py-24 text-center md:py-32 lg:hidden">
      <h2 data-reveal className="font-serif text-[clamp(2.4rem,4.4vw,4rem)] leading-none tracking-[-0.015em]">Your chain list, checked</h2>
      <p data-reveal="2" className="mx-auto mt-5 max-w-[60ch] text-lg text-ink/80">
        Members keep copy-pasting in WhatsApp as usual. You paste the latest list once, and Kutip flags missing names, removed ✅ and changed amounts.
      </p>
      <div data-reveal="2" className="mt-8"><Button href={APP}>Try a paste</Button></div>
      <div ref={row} data-reveal="3" className="-mx-5 mt-14 flex snap-x snap-mandatory items-end justify-start gap-4 overflow-x-auto px-5 pb-4 md:justify-center">
        <PhotoCard photo="/landing/tab-koko.webp" label="Koko club · Dec" amount="RM1,250" chip={SIDE_KOKO} />
        <div className="relative h-[440px] w-[290px] shrink-0 snap-center overflow-hidden rounded-[14px] bg-ink">
          <img src="/landing/hero.webp" alt="" className="absolute inset-0 size-full scale-125 object-cover object-[50%_80%] blur-[2px]" loading="lazy" />
          <div className="absolute inset-0">
            <CollectionCard club="Koko club" amount="RM1,250" pill="25 / 30 dah bayar" footer className="size-full rounded-[14px] border-0" />
          </div>
        </div>
        <PhotoCard photo="/landing/tab-batch.webp" label="Batch dinner" amount="RM3,400" chip={SIDE_BATCH} />
      </div>
    </section>
  );
}

function Promises() {
  const top = [
    ["chat", "Stays in WhatsApp", "Members just reply in the chat"],
    ["lock", "No bank details", "Names and amounts only"],
    ["history", "Every paste kept", "Compare any two pastes"],
    ["check", "Reads “dah bayar”", "And ✅, “dh”, “transfer”"],
  ];
  const bottom = [
    ["RM", "Read-only money page", "Totals the whole group can see"],
    ["spark", "Built with ILMUcode", "For ILMUcode: Jom Bina 2026"],
    ["MY", "Made in Malaysia", "By Team Oreo"],
  ];
  const Mark = ({ m }: { m: string }) => (
    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-kunyit text-ink">
      {ICONS[m] ? <Icon name={m} size={19} /> : <b className="text-[15px]">{m}</b>}
    </span>
  );
  return (
    <section className="border-t border-line bg-paper px-5 py-20 md:py-24">
      <p data-reveal className="text-center text-sm text-muted">Built for one bendahari and a 30-member WhatsApp group</p>
      <div className="mx-auto mt-12 grid max-w-[1100px] grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
        {top.map(([m, t, s], i) => (
          <div key={t} data-reveal={String((i % 3) + 1)} className="flex flex-col items-center text-center">
            <div className="flex items-center gap-3"><Mark m={m} /><b className="max-w-[9ch] text-left text-[17px] font-semibold leading-tight">{t}</b></div>
            <p className="mt-3 text-sm text-muted">{s}</p>
          </div>
        ))}
      </div>
      <div className="mx-auto mt-14 grid max-w-[900px] grid-cols-1 gap-10 border-t border-line pt-14 sm:grid-cols-3">
        {bottom.map(([m, t, s], i) => (
          <div key={t} data-reveal={String(i + 1)} className="flex flex-col items-center text-center">
            <div className="flex items-center gap-3"><Mark m={m} /><b className="max-w-[10ch] text-left font-serif text-[26px] font-normal leading-[1.05]">{t}</b></div>
            <p className="mt-3 text-sm text-muted">{s}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

const CLUBS = {
  "Koko club": { photo: "/landing/tab-koko.webp", amount: "RM1,250", paid: "25 / 30 paid" },
  "Class trip": { photo: "/landing/tab-trip.webp", amount: "RM2,960", paid: "37 / 40 paid" },
  "Batch fund": { photo: "/landing/tab-batch.webp", amount: "RM3,400", paid: "68 / 80 paid" },
} as const;
type Club = keyof typeof CLUBS;

function PasteList() {
  const [club, setClub] = useState<Club>("Koko club");
  const names = Object.keys(CLUBS) as Club[];
  return (
    <section id="how" className="relative min-h-[760px] overflow-hidden bg-ink py-24 text-paper md:h-[100svh] md:py-0">
      <div data-parallax className="absolute inset-x-0 -top-[18svh] -bottom-[18svh]">
        {names.map((n) => (
          <img key={n} src={CLUBS[n].photo} alt="" loading="lazy"
            className={`k-photo k-fade absolute inset-0 size-full object-cover ${n === club ? "opacity-100" : "opacity-0"}`} />
        ))}
      </div>
      <div className="absolute inset-0 bg-gradient-to-b from-ink/55 via-ink/10 to-ink/55" />
      <div data-fx className="relative mx-auto flex h-full max-w-[1200px] flex-col items-center justify-center px-5 text-center">
        <h2 className="font-serif text-[clamp(2.4rem,4.4vw,4rem)] leading-none tracking-[-0.015em]">Paste the list, get a clean table</h2>
        <p className="mt-5 max-w-[56ch] text-lg text-paper/90">
          One line per person. Kutip reads the name, the ✅ or “dah”, and the amount, then lets you check the table before it saves.
        </p>
        <p className="mt-2 text-xs text-paper/70">Example clubs and amounts, for illustration.</p>
        <div className="mt-7"><Button href={APP} tone="paper">See how it reads</Button></div>
        <CollectionCard club={club} amount={CLUBS[club].amount} pill={CLUBS[club].paid} actions className="mt-10 h-[290px] w-[290px]" />
        <div className="mt-8"><Tabs items={names} value={club} onChange={setClub} tone="dark" /></div>
      </div>
    </section>
  );
}

function History() {
  const rows = [
    ["Paste #3", "Today, 21:04", "28 names", "2 warnings", true],
    ["Paste #2", "Today, 18:40", "29 names", "1 warning", false],
    ["Paste #1", "Mon, 09:12", "27 names", "No warnings", false],
  ] as const;
  return (
    <div className="mx-auto w-full max-w-[520px] rounded-[14px] bg-paper p-2 text-left text-ink shadow-[0_30px_80px_-30px_rgba(0,0,0,.6)]">
      {rows.map(([n, t, c, w, warn]) => (
        <div key={n} className="flex items-center gap-4 border-b border-line px-4 py-4 last:border-0">
          <span className="grid size-9 place-items-center rounded-full bg-sand"><Icon name="history" size={16} /></span>
          <div className="flex-1"><b className="block text-[15px]">{n}</b><small className="text-[13px] text-muted">{t} · {c}</small></div>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${warn ? "bg-sirih/15 text-sirih" : "bg-daun/15 text-daun"}`}>{w}</span>
        </div>
      ))}
    </div>
  );
}

function Changes() {
  const [tab, setTab] = useState<"Warnings" | "History">("Warnings");
  const warnings = tab === "Warnings";
  return (
    <section className="relative flex flex-col overflow-hidden bg-ink px-5 pb-12 pt-24 text-paper lg:block lg:h-[100svh] lg:py-0">
      <div data-parallax className={`k-fade pointer-events-none order-2 mx-auto mt-10 flex max-w-[760px] justify-center lg:absolute lg:inset-x-0 lg:-top-[18svh] lg:-bottom-[18svh] lg:mt-0 lg:max-w-none lg:items-center ${warnings ? "" : "lg:opacity-0"}`}>
        <img src="/landing/rack.webp" alt="Four pasted lists in a tray; the newest has two lines marked in red"
          className={`k-fade-edges w-full max-w-[760px] mix-blend-lighten lg:mt-[14svh] lg:w-auto lg:h-[70svh] lg:max-w-none ${warnings ? "" : "hidden lg:block"}`} loading="lazy" />
      </div>
      <div data-fx className="relative order-1 mx-auto flex h-full max-w-[1100px] flex-col items-center text-center lg:justify-between lg:pt-[7svh] lg:pb-[5svh]">
        {/* phones: the tabs sit right under the button so they stay put when the content below them changes */}
        <div className="order-1">
          <h2 className="font-serif text-[clamp(2.4rem,4.4vw,4rem)] leading-none tracking-[-0.015em]">{warnings ? "Catch what changed" : "Keep every paste"}</h2>
          <p className="mx-auto mt-5 max-w-[56ch] text-lg text-paper/85">
            {warnings
              ? "Repaste the newest list. Kutip compares it with the last one: a name gone, a ✅ removed, an amount changed, a name twice."
              : "Each paste is saved with its time. Scroll back to see who was on the list, and when."}
          </p>
          <p className="mt-2 text-xs text-paper/60">Every paste is kept, so “my name disappeared” can be checked.</p>
          <div className="mt-7"><Button href={APP} tone="paper">{warnings ? "See the warnings" : "Open history"}</Button></div>
        </div>
        {!warnings && <div className="order-3 mt-10 w-full lg:order-2 lg:mt-0"><History /></div>}
        <div className="order-2 mt-8 lg:order-3"><Tabs items={["Warnings", "History"] as const} value={tab} onChange={setTab} tone="dark" /></div>
      </div>
    </section>
  );
}

function Ilmu() {
  const lines = [["siti (dah bayar) 50 🙏", "ml-0"], ["Amir - RM 50 ✅✅", "ml-6"], ["aiman dh transfer smlm", "-ml-2"]];
  const rows = [["Siti", "RM50"], ["Amir", "RM50"], ["Aiman", "RM ?"]];
  return (
    <section className="border-t border-paper/10 bg-ink px-5 py-24 text-paper md:py-32 lg:flex lg:h-[100svh] lg:items-center lg:py-0">
      <div data-fx className="mx-auto w-full max-w-[1100px] text-center">
        <h2 className="font-serif text-[clamp(2.4rem,4.4vw,4rem)] leading-none tracking-[-0.015em]">Messy lines? ILMU reads them</h2>
        <p className="mx-auto mt-5 max-w-[58ch] text-lg text-paper/85">
          When a line doesn’t fit the pattern, Kutip sends only that text to the ILMU model to tidy it. You check every suggestion before it counts.
        </p>
        <div className="mt-7"><Button href="#how" tone="paper">How it works</Button></div>
        <div className="mt-14 grid items-center gap-8 md:grid-cols-[1fr_auto_1fr] lg:mt-10">
          <div className="flex flex-col items-center gap-4 md:items-end">
            {lines.map(([t, m]) => (
              <div key={t} className={`w-fit rounded-[16px] rounded-bl-[4px] bg-[#e9efe9] px-5 py-3 text-left text-ink shadow-lg ${m}`}>
                <p className="text-xl">{t}</p><small className="text-xs text-muted">from the chain list</small>
              </div>
            ))}
          </div>
          <div className="flex flex-col items-center gap-1 text-kunyit">
            <Icon name="arrow" size={40} className="rotate-90 md:rotate-0" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em]">ILMU reads</span>
          </div>
          <div className="mx-auto w-full max-w-[400px] rounded-[14px] bg-paper p-5 text-left text-ink shadow-[0_30px_80px_-30px_rgba(0,0,0,.6)]">
            <div className="mb-2 flex justify-between text-[11px] uppercase tracking-[0.1em] text-muted"><span>Parsed table</span><span>You check</span></div>
            {rows.map(([n, rm]) => (
              <div key={n} className="flex items-center gap-3 border-t border-line py-3 text-lg">
                <b className="flex-1 font-semibold">{n}</b>
                <span className="flex items-center gap-1 font-semibold text-daun"><Icon name="check" size={16} />dah bayar</span>
                <b className="w-14 text-right tabular-nums">{rm}</b>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function NoBank() {
  return (
    <section id="privacy" className="bg-paper px-5 py-24 md:py-32 lg:flex lg:h-[100svh] lg:items-center lg:py-0">
      <div data-fx className="mx-auto grid w-full max-w-[1100px] items-center gap-12 md:grid-cols-2">
        <div>
          <h2 className="font-serif text-[clamp(2.4rem,4.4vw,4rem)] leading-none tracking-[-0.015em]">No bank details. Ever.</h2>
          <p className="mt-5 max-w-[46ch] text-lg text-ink/80">
            Kutip never asks for bank screenshots, account numbers or IC numbers. It works from names on a list and shop receipts, nothing else.
          </p>
          <div className="mt-8"><Button href="#how">How it works</Button></div>
        </div>
        <img src="/landing/glass-coin.webp" alt="A Kutip coin sealed inside a block of frosted glass"
          className="mx-auto aspect-[3/4] w-full max-w-[420px] rounded-[14px] object-cover lg:h-[78svh] lg:w-auto lg:max-w-none" loading="lazy" />
      </div>
    </section>
  );
}

function MoneyPage() {
  return (
    <section id="money" className="bg-ink px-5 pb-16 pt-24 text-center text-paper md:py-32 lg:flex lg:h-[100svh] lg:flex-col lg:justify-between lg:pt-[7svh] lg:pb-0">
      <div data-fx>
      <h2 className="font-serif text-[clamp(2.4rem,4.4vw,4rem)] leading-none tracking-[-0.015em]">Show where the RM50 went</h2>
      <p className="mx-auto mt-5 max-w-[60ch] text-lg text-paper/85">
        Set the target, log sponsors and spending from shop receipts, and track claims owed back. Share a read-only page with totals, without names or receipt photos.
      </p>
      <p className="mt-2 text-xs text-paper/60">Receipt photos and member names stay with the bendahari.</p>
      <div className="mt-7"><Button href={APP} tone="paper">Open the money page</Button></div>
      </div>
      <img data-fx src="/landing/coin-stacks.webp" alt="Three stacks of Kutip coins, tallest to shortest, the last topped with a tick coin"
        className="mx-auto mt-14 aspect-[3/1] w-full max-w-[1100px] rounded-[14px] object-cover md:aspect-auto lg:mt-0 lg:max-w-[830px] lg:rounded-b-none" loading="lazy" />
    </section>
  );
}

function WhoFor() {
  const cards = [
    ["Bendahari", "Full view", "Paste lists, see warnings, log spending and claims. The only person who needs Kutip."],
    ["Members", "Stay in WhatsApp", "Keep copy-pasting the chain list like always. No app, no sign-up, nothing new to learn."],
    ["The group", "Read-only link", "See the target, what came in and what was spent. No names, no receipt photos."],
  ];
  return (
    <section className="border-t border-paper/10 bg-ink px-5 py-24 text-paper md:py-28">
      <h2 data-reveal className="text-center font-serif text-[clamp(2.4rem,4.4vw,4rem)] leading-none tracking-[-0.015em]">Who it’s for</h2>
      <div className="mx-auto mt-14 grid max-w-[1100px] gap-10 md:grid-cols-3">
        {cards.map(([who, what, body], i) => (
          <div key={who} data-reveal={String(i + 1)} className="border-t border-paper/25 pt-6">
            <h3 className="font-serif text-3xl">{who}</h3>
            <p className="mt-1 font-semibold text-kunyit">{what}</p>
            <p className="mt-3 text-paper/75">{body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Close() {
  return (
    <section className="bg-paper px-5 py-24 text-center md:py-32">
      <h2 data-reveal className="font-serif text-[clamp(2.4rem,4.4vw,4rem)] leading-none tracking-[-0.015em]">Stop reposting the name list</h2>
      <div data-reveal="2" className="mt-8"><Button href={APP}>Paste your list</Button></div>
      <p className="mx-auto mt-16 max-w-[70ch] text-xs text-muted">
        Kutip never collects bank details, bank screenshots or IC numbers. Member payments stay between members and the bendahari; Kutip only reads the list.
      </p>
    </section>
  );
}

function Footer() {
  const cols: [string, [string, string][]][] = [
    ["Project", [["GitHub repo", REPO], ["Team Oreo", "#team"], ["ILMUcode: Jom Bina 2026", "#team"]]],
    ["Privacy", [["What we never collect", "#privacy"], ["Read-only group view", "#money"]]],
    ["Kutip", [["How it works", "#how"], ["Paste a list", APP], ["Warnings", APP], ["Money page", "#money"]]],
  ];
  return (
    <footer id="team" className="bg-ink px-5 pb-10 pt-16 text-paper">
      <div className="mx-auto max-w-[1100px]">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo className="h-8 w-auto" />
            <p className="mt-4 max-w-[34ch] text-sm text-paper/70">A collection checker for the club bendahari. Made by Team Oreo in Malaysia.</p>
          </div>
          {cols.map(([title, links]) => (
            <div key={title}>
              <h3 className="text-sm font-semibold">{title}</h3>
              <ul className="mt-2 text-sm text-paper/70 md:mt-4 md:space-y-3">
                {links.map(([t, h]) => <li key={t}><a href={h} className="inline-flex min-h-11 items-center hover:text-paper md:min-h-0">{t}</a></li>)}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-14 border-t border-paper/15 pt-6 text-xs text-paper/60">
          <p>© 2026 Kutip · Team Oreo</p>
          <p className="mt-2 max-w-[90ch]">
            Kutip is a student project for ILMUcode: Jom Bina 2026, built with ILMUcode. Kutip is not a bank and never holds money. Example names and amounts on this page are for illustration.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default function Landing() {
  useReveal();
  useSectionFade();
  useParallax();
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Checked />
        <Promises />
        <PasteList />
        <Changes />
        <Ilmu />
        <NoBank />
        <MoneyPage />
        <WhoFor />
        <Close />
      </main>
      <Footer />
    </>
  );
}
