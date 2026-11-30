import { Logo } from "./Logo";
import { NavLinks, type NavItem } from "./NavLinks";

const TEAM_NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/portfolio", label: "Portfolio" },
  { href: "/simulate", label: "Simulation" },
  { href: "/reports", label: "Feedback" },
  { href: "/assistant", label: "Assistant" },
  { href: "/experts", label: "Experts" },
  { href: "/account", label: "Privacy & account" },
];

export function AppShell({ label, children, nav = TEAM_NAV }: { label: string; children: React.ReactNode; nav?: NavItem[] }) {
  return (
    <div className="shell">
      <aside className="side">
        <Logo href="/dashboard" />
        <nav className="nav" aria-label="App"><NavLinks items={nav} variant="side" /></nav>
        <div className="sidefoot">
          <span className="pill">{label}</span>
          <p>Private by design. Your materials are visible only to your team.</p>
          <form action="/auth/signout" method="post"><button className="btn sm ghost" type="submit">Sign out</button></form>
        </div>
      </aside>
      <div>
        <header className="top">
          <div className="row between"><Logo href="/dashboard" /><span className="pill">{label}</span></div>
          <nav className="scroll" aria-label="App"><NavLinks items={nav} variant="top" /></nav>
        </header>
        <main className="main">{children}</main>
      </div>
    </div>
  );
}
