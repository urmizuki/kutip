import { lazy, Suspense, useEffect } from "react";
import MoneyPage from "../money/MoneyPage";
import "./app.css";
import { refreshKutipan, SAMPLE_MODE, useMe, usePastes, usePrefetchAll, type Me } from "./data";
import { AccountButton } from "./Account";
import Login from "./Login";
import AdminPage from "./pages/AdminPage";
import { refreshMoney } from "./money";
import Splash from "./Splash";
import { KutipanSidebar } from "./Kutipan";
import HistoryPage from "./pages/HistoryPage";
import HomePage from "./pages/HomePage";
import PastePage from "./pages/PastePage";
import WarningsPage from "./pages/WarningsPage";
import { Link, routeFor, usePath, type Route } from "./router";
import { Icon, Logo } from "./ui";

// dev only: `vite build` drops this import entirely
const TweakPanel = import.meta.env.DEV ? lazy(() => import("./TweakPanel")) : null;
const DataToggle = import.meta.env.DEV ? lazy(() => import("./dev/DataToggle")) : null;

const TABS: { to: Route; label: string; short: string; icon: string }[] = [
  { to: "/app", label: "Home", short: "Home", icon: "home" },
  { to: "/app/paste", label: "Paste a list", short: "Paste", icon: "paste" },
  { to: "/app/warnings", label: "Warnings", short: "Warnings", icon: "alert" },
  { to: "/app/history", label: "History", short: "History", icon: "history" },
  { to: "/app/money", label: "Money", short: "Money", icon: "money" },
];

export default function App() {
  const route = routeFor(usePath());
  const { me, setMe } = useMe();
  const { pastes } = usePastes();
  usePrefetchAll(); // live mode: load every kutipan's pastes for the cards, Club money and Activity
  const warnings = pastes && pastes.length > 1 ? pastes[pastes.length - 1].warnings.length : 0;

  useEffect(() => {
    document.title = `${TABS.find((t) => t.to === route)?.label ?? (route === "/app/admin" ? "Admin" : "Home")} · Kutip`;
  }, [route]);

  // signed in: load this account's kutipan and money
  const meId = me && me !== "loading" ? me.id : null;
  useEffect(() => { if (meId) { void refreshKutipan(); void refreshMoney(); } }, [meId]);

  // live mode needs an account; sample and dev data don't
  if (me === "loading") return <div className="k-app grid place-items-center"><Logo className="h-9 w-auto opacity-70" /></div>;
  if (me === null && !SAMPLE_MODE && !isDevDataset()) return <div className="k-app"><Login onIn={(m: Me) => setMe(m)} /></div>;
  const account = me;

  return (
    <div className="k-app md:flex">
      <Sidebar route={route} warnings={warnings} me={account} />
      <div className="min-w-0 flex-1">
        <TopBar me={account} />
        {/* key: each screen rises in again when you switch */}
        <main key={route} className="mx-auto w-full max-w-[760px] px-4 pb-[calc(env(safe-area-inset-bottom)+88px)] pt-5 md:px-10 md:pb-16 md:pt-12">
          {route === "/app" ? <HomePage /> : null}
          {route === "/app/paste" ? <PastePage /> : null}
          {route === "/app/warnings" ? <WarningsPage /> : null}
          {route === "/app/history" ? <HistoryPage /> : null}
          {route === "/app/money" ? <MoneyPage /> : null}
          {route === "/app/admin" ? <AdminPage me={account} /> : null}
        </main>
      </div>
      <TabBar route={route} warnings={warnings} />
      <Splash />
      {TweakPanel ? <Suspense fallback={null}><TweakPanel /></Suspense> : null}
      {DataToggle ? <Suspense fallback={null}><DataToggle /></Suspense> : null}
    </div>
  );
}

function SampleChip() {
  if (!SAMPLE_MODE) return null;
  return (
    <Link to="/app/history" title="Showing sample data until the list reader is connected. Reset it in History."
      className="a-pill a-pill-muted inline-flex min-h-8 items-center gap-1.5"><span className="size-1.5 rounded-full" style={{ background: "var(--accent)" }} />Sample data</Link>
  );
}

function Count({ n }: { n: number }) {
  if (n === 0) return null;
  return <span className="a-count grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[11px] font-bold leading-none">{n}</span>;
}

/* desktop: a left rail like a banking dashboard */
function Sidebar({ route, warnings, me }: { route: Route; warnings: number; me: Me | null }) {
  return (
    <aside className="a-side sticky top-0 hidden h-svh w-[248px] shrink-0 flex-col px-4 py-7 md:flex">
      <Link to="/" aria-label="Kutip home page" className="px-3.5"><Logo className="h-8 w-auto" /></Link>
      <nav className="mt-9 flex flex-col gap-1">
        {TABS.map((t) => (
          <Link key={t.to} to={t.to} aria-current={route === t.to ? "page" : undefined} className="a-nav">
            <Icon name={t.icon} size={19} />
            <span className="flex-1">{t.label}</span>
            {t.to === "/app/warnings" ? <Count n={warnings} /> : null}
          </Link>
        ))}
        {me?.role === "admin" ? (
          <Link to="/app/admin" aria-current={route === "/app/admin" ? "page" : undefined} className="a-nav">
            <Icon name="shield" size={19} />
            <span className="flex-1">Admin</span>
          </Link>
        ) : null}
      </nav>
      <KutipanSidebar />
      <div className="mt-auto">
        {me ? <AccountButton me={me} wide /> : (
          <div className="px-3.5">
            <SampleChip />
            <p className="a-muted mt-3 text-[13px] leading-snug">Only the bendahari uses Kutip. Members keep the WhatsApp list.</p>
          </div>
        )}
      </div>
    </aside>
  );
}

/* phones: logo on top, tabs at the bottom */
function TopBar({ me }: { me: Me | null }) {
  return (
    <header className="flex items-center gap-3 px-4 pt-4 md:hidden" style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 16px)" }}>
      <Link to="/" aria-label="Kutip home page"><Logo className="h-7 w-auto" /></Link>
      <div className="ml-auto flex items-center gap-2"><SampleChip />{me ? <AccountButton me={me} /> : null}</div>
    </header>
  );
}

function TabBar({ route, warnings }: { route: Route; warnings: number }) {
  return (
    <nav className="a-tabbar fixed inset-x-0 bottom-0 z-40 md:hidden" aria-label="Kutip">
      <ul className="mx-auto grid max-w-md grid-cols-5" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        {TABS.map((t) => (
          <li key={t.to}>
            <Link to={t.to} aria-current={route === t.to ? "page" : undefined}
              className="a-tab flex min-h-[64px] flex-col items-center justify-center gap-1 text-[12px] font-semibold">
              <span className="a-tab-pill relative grid h-8 w-14 place-items-center rounded-full">
                <Icon name={t.icon} size={20} />
                {t.to === "/app/warnings" && warnings > 0 ? <span className="absolute -top-1 right-1.5"><Count n={warnings} /></span> : null}
              </span>
              {t.short}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/* dev only: ?data=worst|empty|one runs without an account */
function isDevDataset() {
  return import.meta.env.DEV && new URLSearchParams(location.search).has("data");
}
