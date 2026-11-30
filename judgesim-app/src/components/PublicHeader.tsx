import Link from "next/link";
import { Logo } from "./Logo";
import { getSession } from "@/lib/session";

export async function PublicHeader() {
  let signedIn = false;
  try {
    signedIn = Boolean((await getSession()).user);
  } catch {
    signedIn = false;
  }
  return (
    <header className="pub-head">
      <div className="wrap">
        <Logo />
        <nav className="pub-nav" aria-label="Main">
          <Link href="/experts">Experts</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/contact">Contact</Link>
          {signedIn ? (
            <Link className="btn pri sm" href="/dashboard">Dashboard</Link>
          ) : (
            <>
              <Link href="/login">Sign in</Link>
              <Link className="btn pri sm" href="/login?mode=signup">Register team</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
