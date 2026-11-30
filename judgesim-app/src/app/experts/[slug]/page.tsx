import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicHeader } from "@/components/PublicHeader";
import { Footer } from "@/components/Footer";
import { Avatar, type Expert } from "@/components/ExpertCard";
import { getSession } from "@/lib/session";
import { askExpert, deleteQuestion } from "@/app/actions";
import { shortDate } from "@/lib/util";

export const dynamic = "force-dynamic";

export default async function ExpertProfile({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { slug } = await params;
  const sp = await searchParams;
  if (!/^[a-z0-9-]{2,60}$/.test(slug)) notFound();
  const s = await getSession();
  const { data } = await s.sb.from("experts").select("*").eq("slug", slug).maybeSingle();
  if (!data) notFound();
  const e = data as Expert;
  const mine = s.team
    ? (((await s.sb.from("expert_questions").select("id, question, answer, answered_at, created_at, team_label, attachments").eq("expert_id", e.id).eq("team_owner_id", s.user!.id).order("created_at", { ascending: false })).data ?? []) as any[])
    : [];
  const contacts: [string, string, string][] = [];
  if (e.contact_email) contacts.push(["Email", e.contact_email, `mailto:${e.contact_email}`]);
  if (e.website_url) contacts.push(["Website", e.website_url.replace(/^https:\/\//, ""), e.website_url]);
  if (e.linkedin_url) contacts.push(["LinkedIn", e.linkedin_url.replace(/^https:\/\/(www\.)?/, ""), e.linkedin_url]);
  if (e.telegram_url) contacts.push(["Telegram", e.telegram_url.replace(/^https:\/\//, ""), e.telegram_url]);
  if (e.instagram_url) contacts.push(["Instagram", e.instagram_url.replace(/^https:\/\/(www\.)?/, ""), e.instagram_url]);

  return (
    <>
      <PublicHeader />
      <main className="wrap" style={{ paddingTop: 32 }}>
        <Link className="note" href="/experts">← All experts</Link>
        <div className="grid g2" style={{ marginTop: 16, alignItems: "start" }}>
          <div className="panel grid">
            <div className="row"><Avatar e={e} /><div><h1 style={{ fontSize: 34 }}>{e.display_name}</h1><p className="muted">{e.headline}</p></div></div>
            {e.is_example && <p className="pill warn">Example profile: a verified expert will replace it</p>}
            <p className="note">{[e.country, e.languages.join(", ")].filter(Boolean).join(" · ")}</p>
            <div className="tags">{e.focus.map((f) => <span className="pill" key={f}>{f}</span>)}</div>
            {e.bio && <p>{e.bio}</p>}
            {e.achievements.length > 0 && (<><h3>Experience</h3><ul className="clean">{e.achievements.map((a, i) => <li key={i}>{a}</li>)}</ul></>)}
          </div>
          <div className="grid">
            <div className="panel grid">
              <h3>Contact</h3>
              {contacts.length ? (
                <div className="contacts">
                  {contacts.map(([label, value, href]) => (
                    <a className="contact" key={label} href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer"><span>{label}</span><b>{value}</b></a>
                  ))}
                </div>
              ) : (
                <p className="muted small">This expert has not published direct contacts yet. Use the private question form below.</p>
              )}
            </div>
            <div className="panel grid" id="ask">
              <h3>Ask {e.display_name} a private question</h3>
              {!s.user ? (
                <><p className="muted small">Sign in with your team account to ask a question.</p><Link className="btn pri" href={`/login?next=/experts/${e.slug}`} style={{ justifySelf: "start" }}>Sign in</Link></>
              ) : !s.team ? (
                <p className="muted small">Only team accounts can send questions.</p>
              ) : !e.accepts_questions || e.is_example ? (
                <p className="muted small">{e.is_example ? "Questions open once a verified expert takes over this profile." : "This expert is not taking questions right now."}</p>
              ) : (
                <form className="grid" action={askExpert}>
                  <input type="hidden" name="expert_id" value={e.id} />
                  <input type="hidden" name="slug" value={e.slug} />
                  <div><label htmlFor="q">Your question</label><textarea id="q" name="question" rows={5} required minLength={5} maxLength={4000} placeholder="For example: how much of our 5 minutes should go to outreach?" /></div>
                  <label className="check"><input type="checkbox" name="attach_portfolio" />Attach our portfolio review summary</label>
                  <label className="check"><input type="checkbox" name="attach_report" />Attach our latest practice report</label>
                  <label className="check"><input type="checkbox" name="anonymous" defaultChecked />Ask anonymously: hide our team name and number</label>
                  <button className="btn pri" type="submit" style={{ justifySelf: "start" }}>Send question</button>
                  {sp.ok === "sent" && <p className="okmsg">Sent. The answer will appear here and on your dashboard.</p>}
                  {sp.error && <p className="err">Could not send. Write at least a short sentence and try again.</p>}
                </form>
              )}
            </div>
            {mine.length > 0 && (
              <div className="panel">
                <h3>Your questions to {e.display_name}</h3>
                {mine.map((q) => (
                  <div className="q-item" key={q.id}>
                    <div className="row between"><span className="note">{shortDate(q.created_at)} · {q.team_label ? "Named" : "Anonymous"}</span><span className={`pill${q.answer ? " ok" : ""}`}>{q.answer ? "Answered" : "Waiting"}</span></div>
                    <p className="small">{q.question}</p>
                    {q.answer && <div className="answer small">{q.answer}</div>}
                    <form action={deleteQuestion}><input type="hidden" name="id" value={q.id} /><input type="hidden" name="back" value={`/experts/${e.slug}`} /><button className="btn sm ghost" type="submit">Delete</button></form>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
