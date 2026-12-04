import { useCallback, useEffect, useState, type MouseEvent, type ReactNode } from "react";

const ROUTES = ["/app", "/app/warnings", "/app/history", "/app/money"] as const;
export type Route = (typeof ROUTES)[number];

// Vite dev serves the same index.html for any path, so any /app/* address works
// after a refresh; anything unexpected falls back to the paste screen.
export function routeFor(pathname: string): Route {
  return (ROUTES as readonly string[]).includes(pathname) ? (pathname as Route) : "/app";
}

export function navigate(to: string) {
  if (to === window.location.pathname) return;
  history.pushState(null, "", to);
  window.dispatchEvent(new PopStateEvent("popstate"));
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