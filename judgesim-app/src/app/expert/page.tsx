import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { requireUser } from "@/lib/session";
import { answerQuestion } from "@/app/actions";
import { shortDate } from "@/lib/util";

export const dynamic = "force-dynamic";
export const metadata = { title: "Expert inbox" };

export default async function ExpertInbox({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const s = await requireUser("/expert");
  if (s.role !== "expert" && s.role !== "admin") redirect("/dashboard");
  const sp = await searchParams;
  const { data: me } = await s.sb.from("experts").select("id, slug, display_name").eq("user_id", s.user.id).maybeSingle();
  const { data: qs } = me
    ? await s.sb.from("expert_questions").select("id, team_label, question, attachments, answer, answered_at, created_at").eq("expert_id", me.id).order("answer", { ascending: true, nullsFirst: true }).order("created_at", { ascending: false }).limit(200)
    : { data: [] };
  const list = (qs ?? []) as any[];
  const open = list.filter((q) => !q.answer).length;
  return (
    <AppShell label={me?.display_name ?? "Expert"} nav={[{ href: "/expert", label: "Inbox" }, ...(me ? [{ href: `/experts/${me.slug}`, label: "Public profile" }] : [])]}>
      <div className="head"><div><h1>Expert inbox</h1><p className="sub">Questions addressed to you. You see only what each team chose to share; anonymous questions hide the team name.</p></div><span className="pill">{open} waiting</span></div>
      {!me && <div className="empty">Your account is not linked to an expert profile yet. Ask the platform team to link it.<Link className="btn" href="/contact">Contact</Link></div>}
      {sp.ok && <p className="okmsg" style={{ marginBottom: 12 }}>Answer sent.</p>}
      {sp.error && <p className="err" style={{ marginBottom: 12 }}>Could not send the answer.</p>}
      <div className="grid">
        {list.map((q) => (
          <div className="panel grid" key={q.id}>
            <div className="row between"><b>{q.team_label ?? "Anonymous FTC team"}</b><span className={`pill${q.answer ? " ok" : ""}`}>{q.answer ? `Answered ${shortDate(q.answered_at)}` : `Asked ${shortDate(q.created_at)}`}</span></div>
            <p style={{ whiteSpace: "pre-wrap" }}>{q.question}</p>
            {(q.attachments ?? []).map((a: any, i: number) => (
              <details key={i} className="panel" style={{ background: "var(--field)" }}><summary className="small">{a.title}</summary><p className="muted small" style={{ whiteSpace: "pre-wrap", marginTop: 8 }}>{a.text}</p></details>
            ))}
            {q.answer ? <div className="answer">{q.answer}</div> : (
              <form className="grid" action={answerQuestion}>
                <input type="hidden" name="id" value={q.id} />
                <label htmlFor={`a-${q.id}`}>Your answer</label>
                <textarea id={`a-${q.id}`} name="answer" rows={5} required minLength={2} maxLength={8000} />
                <button className="btn pri" type="submit" style={{ justifySelf: "start" }}>Send answer</button>
              </form>
            )}
          </div>
        ))}
        {me && !list.length && <div className="empty">No questions yet. They will appear here as teams write to you.</div>}
      </div>
    </AppShell>
  );
}
