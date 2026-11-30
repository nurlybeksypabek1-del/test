import Link from "next/link";
import { LogoMark } from "./Logo";
import { SITE, contactChannels } from "@/lib/site";

export function Footer() {
  const channels = contactChannels();
  return (
    <footer className="foot">
      <div className="wrap">
        <div style={{ display: "grid", gap: 10 }}>
          <span className="logo"><LogoMark size={26} />{SITE.name}</span>
          <p>{SITE.tagline} An independent, privacy-focused judging practice platform for the global FTC community.</p>
          <p className="note">Not affiliated with or endorsed by FIRST®. FIRST® and FIRST® Tech Challenge are trademarks of FIRST.</p>
        </div>
        <div>
          <h4>Platform</h4>
          <Link href="/login?mode=signup">Register your team</Link>
          <Link href="/experts">International experts</Link>
          <Link href="/experts#apply">Become an expert</Link>
        </div>
        <div>
          <h4>Trust</h4>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms of use</Link>
          <Link href="/contact?kind=privacy">Data request</Link>
        </div>
        <div>
          <h4>Contact</h4>
          {channels.length ? channels.slice(0, 5).map((c) => (
            <a key={c.key} href={c.href} target={c.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">{c.value}</a>
          )) : <Link href="/contact">Contact form</Link>}
          <Link href="/contact">Write to us</Link>
        </div>
      </div>
      <div className="wrap note" style={{ paddingBottom: 24 }}>© {new Date().getFullYear()} {SITE.name}</div>
    </footer>
  );
}
