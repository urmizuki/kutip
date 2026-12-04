import { useEffect, useState } from "react";

/* Launch splash, once per visit. Beats (timed at 30fps from a reference clip, drawn as Kutip's own):
   0–0.6s  the ticked coin shrinks from full size to 60%, fast then settling
   0.13–0.6s  the list bubble, coin stack and floor fade up behind it
   0.5–0.8s  the wordmark fades in on top
   1.25s  everything fades out into the app (tap to skip). */

const SEEN = "kutip.splash.seen";
const TOTAL_MS = 1500;

export default function Splash() {
  const [show, setShow] = useState(() => {
    try { return !sessionStorage.getItem(SEEN); } catch { return false; }
  });

  useEffect(() => {
    if (!show) return;
    try { sessionStorage.setItem(SEEN, "1"); } catch { /* private mode: show it every time */ }
    const quick = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = window.setTimeout(() => setShow(false), quick ? 500 : TOTAL_MS);
    return () => window.clearTimeout(t);
  }, [show]);

  if (!show) return null;
  return (
    <div className="k-splash" onClick={() => setShow(false)} role="presentation">
      <svg className="k-splash-word" viewBox="0 0 132 36" aria-label="Kutip" role="img">
        <circle cx="18" cy="18" r="16" fill="#f2b632" />
        <path d="M11.5 18.6l4.3 4.3 8.6-9.4" fill="none" stroke="#fffaf0" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        <text x="40" y="26" fontFamily="IBM Plex Sans, sans-serif" fontWeight="600" fontSize="24" letterSpacing="-0.6" fill="#fbf8f2">kutip</text>
      </svg>

      <div className="k-splash-stage">
        {/* the floor: a lit ellipse with two faint lines running away from the coin */}
        <svg className="k-splash-back" viewBox="0 0 360 300" aria-hidden="true">
          <defs>
            <radialGradient id="sp-floor" cx="50%" cy="50%" r="50%">
              <stop offset="0" stopColor="#f2b632" stopOpacity="0.16" />
              <stop offset="1" stopColor="#f2b632" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="180" cy="232" rx="170" ry="46" fill="url(#sp-floor)" />
          <path d="M180 236 20 300M180 236 340 300" stroke="#fbf8f2" strokeOpacity="0.06" strokeWidth="1.5" />

          {/* left: the WhatsApp chain list, dim */}
          <g transform="translate(26 112) rotate(-8)" opacity="0.55">
            <path d="M8 0h76a12 12 0 0 1 12 12v74a12 12 0 0 1-12 12H20A12 12 0 0 1 8 86V8L0 0z" fill="#21382d" />
            <rect x="20" y="14" width="50" height="6" rx="3" fill="#eef5ef" opacity="0.7" />
            {[32, 46, 60, 74].map((y, i) => (
              <g key={y}>
                <rect x="20" y={y} width={[40, 50, 34, 44][i]} height="5" rx="2.5" fill="#eef5ef" opacity="0.35" />
                {i !== 2 ? <rect x={[64, 74, 58, 68][i]} y={y - 2} width="9" height="9" rx="2.5" fill="#4cc38a" opacity="0.8" /> : null}
              </g>
            ))}
          </g>

          {/* right: a stack of coins, dim */}
          <g transform="translate(262 150)" opacity="0.5">
            {[0, 1, 2, 3].map((i) => (
              <g key={i} transform={`translate(0 ${60 - i * 16})`}>
                <ellipse cx="36" cy="10" rx="36" ry="10" fill="#8a6418" />
                <rect x="0" y="0" width="72" height="10" fill="#8a6418" />
                <ellipse cx="36" cy="0" rx="36" ry="10" fill="#c99227" />
              </g>
            ))}
          </g>
        </svg>

        {/* the hero: Kutip's ticked coin */}
        <svg className="k-splash-coin" viewBox="-60 -60 120 128" aria-hidden="true">
          <defs>
            <linearGradient id="sp-coin" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ffd56e" />
              <stop offset="1" stopColor="#de9819" />
            </linearGradient>
          </defs>
          <ellipse cx="0" cy="62" rx="40" ry="6" fill="#000" opacity="0.4" />
          <circle r="54" fill="#b87a14" transform="translate(0 4)" />
          <circle r="54" fill="url(#sp-coin)" />
          <circle r="43" fill="none" stroke="#c4831a" strokeWidth="2.4" opacity="0.75" />
          <path d="M-20 2l13 13 27-29" fill="none" stroke="#fffaf0" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M-36 -28a46 46 0 0 1 30-20" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.45" />
        </svg>
      </div>
    </div>
  );
}
