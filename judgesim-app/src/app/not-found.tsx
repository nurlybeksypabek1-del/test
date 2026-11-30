import Link from "next/link";
export default function NotFound() {
  return (
    <main className="wrap" style={{ padding: "80px 16px", display: "grid", gap: 16, justifyItems: "start" }}>
      <h1>Page not found</h1>
      <p className="muted">The page may have moved, or it belongs to another team&apos;s private space.</p>
      <Link className="btn pri" href="/">Back to home</Link>
    </main>
  );
}
