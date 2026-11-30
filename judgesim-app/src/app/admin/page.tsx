import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { requireUser } from "@/lib/session";
import { deleteContact, deleteExpert, linkExpert, saveExpert } from "@/app/actions";
import type { Expert } from "@/components/ExpertCard";
import { SEASON_NOTE } from "@/lib/criteria";
import { shortDate } from "@/lib/util";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin" };

function ExpertForm({ e }: { e?: Expert }) {
  const v = (x: string | null | undefined) => x ?? "";
  return (
    <form className="grid" action={saveExpert}>
      {e && <input type="hidden" name="id" value={e.id} />}
      <div className="grid g3">
        <div><label>Name shown</label><input type="text" name="display_name" defaultValue={v(e?.display_name)} required /></div>
        <div><label>URL slug</label><input type="text" name="slug" defaultValue={v(e?.slug)} required placeholder="anna-k" /></div>
        <div><label>Country / region</label><input type="text" name="country" defaultValue={v(e?.country)} /></div>
      </div>
      <div><label>Headline</label><input type="text" name="headline" defaultValue={v(e?.headline)} required placeholder="World Championship judge, 4 seasons" /></div>
      <div className="grid g2">
        <div><label>Languages (comma separated)</label><input type="text" name="languages" defaultValue={e?.languages.join(", ")} /></div>
        <div><label>Focus areas (comma separated)</label><input type="text" name="focus" defaultValue={e?.focus.join(", ")} /></div>
      </div>
      <div><label>Bio</label><textarea name="bio" rows={3} defaultValue={v(e?.bio)} /></div>
      <div><label>Experience (one per line)</label><textarea name="achievements" rows={3} defaultValue={e?.achievements.join("\n")} /></div>
      <div><label>Photo URL (https)</label><input type="url" name="photo_url" defaultValue={v(e?.photo_url)} /></div>
      <p className="note">Public contacts, shown on the profile only when filled and only with the expert&apos;s consent:</p>
      <div className="grid g3">
        <div><label>Email</label><input type="email" name="contact_email" defaultValue={v(e?.contact_email)} /></div>
        <div><label>Website</label><input type="url" name="website_url" defaultValue={v(e?.website_url)} placeholder="https://" /></div>
        <div><label>LinkedIn</label><input type="url" name="linkedin_url" defaultValue={v(e?.linkedin_url)} placeholder="https://linkedin.com/in/…" /></div>
        <div><label>Telegram</label><input type="url" name="telegram_url" defaultValue={v(e?.telegram_url)} placeholder="https://t.me/…" /></div>
        <div><label>Instagram</label><input type="url" name="instagram_url" defaultValue={v(e?.instagram_url)} placeholder="https://instagram.com/…" /></div>
        <div><label>Sort order</label><input type="number" name="sort_order" defaultValue={e?.sort_order ?? 100} /></div>
      </div>
      <div className="row">
        <label className="check"><input type="checkbox" name="is_published" defaultChecked={e?.is_published ?? false} />Published</label>
        <label className="check"><input type="checkbox" name="accepts_questions" defaultChecked={e?.accepts_questions ?? true} />Accepts questions</label>
        <label className="check"><input type="checkbox" name="is_example" defaultChecked={e?.is_example ?? false} />Example profile</label>
      </div>
      <button className="btn pri" type="submit" style={{ justifySelf: "start" }}>{e ? "Save expert" : "Add expert"}</button>
    </form>
  );
}

export default async function Admin({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const s = await requireUser("/admin");
  if (s.role !== "admin") redirect("/dashboard");
  const sp = await searchParams;
  const [{ data: stats }, { data: experts }, { data: inbox }] = await Promise.all([
    s.sb.rpc("admin_stats"),
    s.sb.from("experts").select("*").order("sort_order"),
    s.sb.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(100),
  ]);
  const st = (stats ?? {}) as Record<string, number>;
  const tiles: [string, string][] = [["teams", "Teams"], ["countries", "Countries"], ["simulations", "Simulations"], ["portfolios", "Portfolio reviews"], ["questions", "Expert questions"], ["answered", "Answered"], ["experts", "Published experts"]];
  return (
    <AppShell label="Administrator" nav={[{ href: "/admin", label: "Overview" }]}>
      <div className="head"><div><h1>Administration</h1><p className="sub">Anonymous totals, expert profiles and contact messages. Team materials and private conversations are not accessible here by design.</p></div></div>
      {sp.ok && <p className="okmsg" style={{ marginBottom: 12 }}>Done.</p>}
      {sp.error && <p className="err" style={{ marginBottom: 12 }}>{sp.error === "link" ? "No account with that email. The expert must sign up first." : "Something went wrong: " + sp.error}</p>}
      <div className="grid g4">{tiles.map(([k, t]) => <div className="panel stat" key={k}><b>{st[k] ?? 0}</b><span>{t}</span></div>)}</div>
      <p className="note mt">{SEASON_NOTE} Edit <code>src/lib/criteria.ts</code> each season.</p>

      <h2 className="sec" id="experts">Experts</h2>
      <div className="grid mt">
        {((experts ?? []) as Expert[]).map((e) => (
          <details className="panel" key={e.id}>
            <summary><b>{e.display_name}</b> <span className="note">/{e.slug} · {e.is_published ? "published" : "hidden"}{e.is_example ? " · example" : ""}{e.user_id ? " · account linked" : ""}</span></summary>
            <div className="grid" style={{ marginTop: 14 }}>
              <ExpertForm e={e} />
              <form className="row" action={linkExpert}>
                <input type="hidden" name="id" value={e.id} />
                <input type="email" name="email" placeholder="Expert's sign-up email" required style={{ maxWidth: 320 }} />
                <button className="btn" type="submit">Link account</button>
              </form>
              <form action={deleteExpert}><input type="hidden" name="id" value={e.id} /><button className="btn ghost sm" type="submit">Delete profile</button></form>
            </div>
          </details>
        ))}
        <details className="panel"><summary><b>Add a new expert</b></summary><div style={{ marginTop: 14 }}><ExpertForm /></div></details>
      </div>

      <h2 className="sec" id="inbox">Contact messages</h2>
      <div className="grid mt">
        {((inbox ?? []) as any[]).map((m) => (
          <div className="panel grid" key={m.id}>
            <div className="row between"><b>{m.name} · <a href={`mailto:${m.email}`}>{m.email}</a></b><span className="pill">{m.kind.replace("_", " ")} · {shortDate(m.created_at)}</span></div>
            <p style={{ whiteSpace: "pre-wrap" }}>{m.message}</p>
            {m.links && <p className="note" style={{ overflowWrap: "anywhere" }}>{m.links}</p>}
            <form action={deleteContact}><input type="hidden" name="id" value={m.id} /><button className="btn ghost sm" type="submit">Delete</button></form>
          </div>
        ))}
        {!(inbox ?? []).length && <div className="empty">No messages yet.</div>}
      </div>
    </AppShell>
  );
}
