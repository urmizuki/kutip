import { useId } from "react";

/* Kutip's logo: the k-tick mark (a k whose arm is the tick, on a kunyit square) and the
   hand-drawn "kutip" wordmark whose i-dot is a coin. One file, used by the landing page,
   the app and the splash; public/favicon.svg is the same mark. */

const DARK = "#17140f";

function Gold({ id }: { id: string }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#ffd068" />
      <stop offset="1" stopColor="#e3960f" />
    </linearGradient>
  );
}

// useId gives ":r1:"; colons break url(#...), so keep letters and digits only
function useGradientId() {
  return "kg" + useId().replace(/[^a-zA-Z0-9]/g, "");
}

function MarkShapes({ fill }: { fill: string }) {
  return (
    <>
      <rect x="1" y="1" width="38" height="38" rx="11" fill={fill} />
      <path d="M13 8.5v23M14 22l5 5L30 12" fill="none" stroke={DARK} strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

/* The mark alone (square). */
export function Mark({ className = "", title = "Kutip" }: { className?: string; title?: string }) {
  const g = useGradientId();
  return (
    <svg viewBox="0 0 40 40" className={className} role="img" aria-label={title}>
      <defs><Gold id={g} /></defs>
      <MarkShapes fill={`url(#${g})`} />
    </svg>
  );
}

/* Mark and wordmark. The letters take currentColor, so set the text colour around it. */
export function Logo({ className = "" }: { className?: string }) {
  const g = useGradientId();
  return (
    <svg viewBox="0 0 146 45" className={className} role="img" aria-label="Kutip">
      <defs><Gold id={g} /></defs>
      <MarkShapes fill={`url(#${g})`} />
      <g transform="translate(51 -4) scale(0.92)" fill="none" stroke="currentColor" strokeWidth="5.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 7v33M17 20 6.5 30.5M10.5 27 18 40" />
        <path d="M27 20v11.5a7 7 0 0 0 14 0V20M41 20v20" />
        <path d="M51 9v24.5a6.5 6.5 0 0 0 6.5 6.5H58M46 20h11" />
        <path d="M67 20v20" />
        <path d="M77 20v30" />
        <circle cx="85.5" cy="30" r="8.6" />
        <circle cx="67" cy="9.6" r="4.4" fill={`url(#${g})`} stroke="none" />
      </g>
    </svg>
  );
}
