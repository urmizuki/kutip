import { useCallback, useEffect, useState, type MouseEvent, type ReactNode } from "react";

const ROUTES = ["/app", "/app/paste", "/app/warnings", "/app/history", "/app/money"] as const;
export type Route = (typeof ROUTES)[number];

// Any /app/* address works after a refresh; anything unexpected falls back to home.
export function routeFor(pathname: string): Route {
  const p = pathname.replace(/\/+$/, "") || "/app";
  return (ROUTES as readonly string[]).includes(p) ? (p as Route) : "/app";
}

export function navigate(to: string) {
  if (to === window.location.pathname) return;
  history.pushState(null, "", to + window.location.search);
  window.dispatchEvent(new PopStateEvent("popstate"));
  window.scrollTo(0, 0);
}

export function usePath() {
  const [pathname, setPathname] = useState(window.location.pathname);
  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  return pathname;
}

export function Link({ to, children, className = "", ...rest }: {
  to: string;
  children: ReactNode;
  className?: string;
  "aria-current"?: "page";
  "aria-label"?: string;
  title?: string;
}) {
  const onClick = useCallback((event: MouseEvent<HTMLAnchorElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(to);
  }, [to]);

  return (
    <a href={to} onClick={onClick} className={className} {...rest}>
      {children}
    </a>
  );
}

/* The app's look: ?rx=lejar|wise|malam, remembered on this device. */
export const LOOKS = ["lejar", "wise", "malam"] as const;
export type Look = (typeof LOOKS)[number];

export function currentLook(): Look {
  const q = new URLSearchParams(window.location.search).get("rx");
  if (q && (LOOKS as readonly string[]).includes(q)) {
    try { localStorage.setItem("kutip.rx", q); } catch { /* private mode */ }
    return q as Look;
  }
  const saved = (() => { try { return localStorage.getItem("kutip.rx"); } catch { return null; } })();
  return saved && (LOOKS as readonly string[]).includes(saved) ? (saved as Look) : "lejar";
}
