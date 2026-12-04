import { useEffect, useState } from "react";
import MoneyPage from "../money/MoneyPage";
import { getPastes, resetSample, SAMPLE_MODE } from "./data";
import HistoryPage from "./pages/HistoryPage";
import PastePage from "./pages/PastePage";
import WarningsPage from "./pages/WarningsPage";
import { Link, routeFor, usePath, type Route } from "./router";
import { Badge, Icon, Logo, NavLink } from "./ui";

type Tab = { to: Route; label: string; icon: string };

const TABS: Tab[] = [
  { to: "/app", label: "Paste", icon: "paste" },
  { to: "/app/warnings", label: "Warnings", icon: "alert" },
  { to: "/app/history", label: "History", icon: "history" },
  { to: "/app/money", label: "Money", icon: "money" },
];

export default function App() {
  const pathname = usePath();
  const route = routeFor(pathname);

  return (
    <div className="flex min-h-svh flex-col">
      <TopBar route={route} />
      {SAMPLE_MODE ? <SampleBanner /> : null}
      <main className="mx-auto w-full max-w-[1100px] flex-1 px-4 pb-[calc(env(safe-area-inset-bottom)+76px)] pt-6 md:px-8 md:pb-10">
        {route === "/app" ? <PastePage /> : null}
        {route === "/app/warnings" ? <WarningsPage /> : null}
        {route === "/app/history" ? <HistoryPage /> : null}
        {route === "/app/money" ? <MoneyPage /> : null}
      </main>
      <TabBar route={route} />
    </div>
  );
}

function TopBar({ route }: { route: Route }) {
  return (
    <header className="border-b border-line bg-paper">
      <div className="mx-auto flex w-full max-w-[1100px] items-center gap-3 px-4 py-3 md:px-8">
        <Link to="/" aria-label="Kutip home" className="flex items-center gap-2">
          <Logo className="h-7 w-auto" />
        </Link>
        <span className="rounded-full border border-line bg-white px-2.5 py-0.5 text-[13px] font-semibold text-muted">Bendahari</span>
        <nav className="ml-auto hidden items-center gap-1 md:flex">
          {TABS.map((tab) => (
            <NavLink key={tab.to} to={tab.to} active={route === tab.to}
              className={`relative rounded-[10px] px-3.5 py-2 text-[15px] font-medium ${route === tab.to ? "text-ink" : "text-muted hover:text-ink"}`}>
              <span className="inline-flex items-center gap-2">
                {tab.label}
                {tab.to === "/app/warnings" ? <WarningCount key={route} /> : null}
              </span>
              {route === tab.to ? <span className="absolute inset-x-3.5 -bottom-[13px] h-[3px] rounded-full bg-kunyit" /> : null}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}

function SampleBanner() {
  return (
    <div className="border-b border-kunyit/40 bg-kunyit/15">
      <div className="mx-auto flex w-full max-w-[1100px] items-center gap-3 px-4 py-2 md:px-8">
        <p className="text-[13px] font-medium text-ink">Sample data: the list reader isn't connected yet.</p>
        <button type="button" onClick={resetSample} className="ml-auto text-[13px] font-semibold text-ink underline underline-offset-2">
          Reset sample
        </button>
      </div>
    </div>
  );
}

function TabBar({ route }: { route: Route }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 backdrop-blur md:hidden">
      <ul className="mx-auto grid w-full max-w-md grid-cols-4" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        {TABS.map((tab) => {
          const active = route === tab.to;
          return (
            <li key={tab.to} className="relative">
              <NavLink to={tab.to} active={active}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 ${active ? "text-ink" : "text-muted"}`}>
                {active ? <span className="absolute inset-x-2 top-0 h-[3px] rounded-full bg-kunyit" /> : null}
                <span className="relative">
                  <Icon name={tab.icon} size={20} />
                  {tab.to === "/app/warnings" ? <WarningCount key={route} floating /> : null}
                </span>
                {tab.label}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function WarningCount({ floating = false }: { floating?: boolean }) {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    getPastes()
      .then((pastes) => {
        if (alive) setCount(pastes.at(-1)?.warnings.length ?? 0);
      })
      .catch(() => {
        if (alive) setCount(0);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (count === null || count === 0) return null;
  return (
    <Badge tone="sirih" className={floating ? "absolute -right-3 -top-2 min-w-[18px] justify-center !px-1.5 !py-0 text-[11px] leading-[16px]" : "!px-1.5 !py-0 text-[11px]"}>
      {count}
    </Badge>
  );
}