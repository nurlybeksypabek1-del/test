import Link from "next/link";
import { requireTeam } from "@/lib/session";
import { Progress, Radar, List } from "@/components/Charts";
import { REPORT_AREAS } from "@/lib/criteria";
import { avg, score, shortDate } from "@/lib/util";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const s = await requireTeam();
  const [{ data: sims }, { data: pf }, { data: qs }] = await Promise.all([
    s.sb.from("simulations").select("id, overall, report, created_at").eq("owner_id", s.user.id).order("created_at", { ascending: true }).limit(60),
    s.sb.from("portfolios").select("file_name, pages, analysis, created_at").eq("owner_id", s.user.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    s.sb.from("expert_questions").select("id, question, answer, answered_at, created_at, experts(display_name, slug)").eq("team_owner_id", s.user.id).order("created_at", { ascending: false }).limit(5),
  ]);
  const list = sims ?? [];
  const last: any = list[list.length - 1];
  const best = list.reduce((m: number, x: any) => Math.max(m, x.overall ?? 0), 0);
  const pa: any = pf?.analysis;
  const recs = last?.report?.recommendations ?? pa?.recommendations ?? [];
  const stats: [string | number, string][] = [
    [list.length, "Simulations"],
    [last ? score(last.overall) : "—", "Latest score"],
    [best || "—", "Best score"],
    [pa ? Math.round(avg(pa.scores)) : "—", "Portfolio score"],
  ];
  return (
    <>
      <div className="head">
        <div>
          <h1>{s.team.name}</h1>
          <p className="sub">FTC #{s.team.ftc_number} · {[s.team.city, s.team.country].filter(Boolean).join(", ")}</p>
        </div>
        <div className="row"><Link className="btn" href="/portfolio">Portfolio</Link><Link className="btn pri" href="/simulate">New simulation</Link></div>
      </div>
      {!pf && !list.length && (
        <div className="panel grid g2" style={{ marginBottom: 16, alignItems: "center" }}>
          <div><h3>Start in two steps</h3><p className="muted small" style={{ marginTop: 6 }}>Upload the portfolio you will submit, then run your first simulation. Questions get sharper once the AI has read your portfolio.</p></div>
          <div className="row"><Link className="btn pri" href="/portfolio">1. Upload portfolio</Link><Link className="btn" href="/simulate">2. Run simulation</Link></div>
        </div>
      )}
      <div className="grid g4">{stats.map(([b, t]) => <div className="panel stat" key={t}><b>{b}</b><span>{t}</span></div>)}</div>
      <div className="grid g2 mt">
        <div className="panel"><div className="row between"><h3>Progress</h3><span className="note">Overall score per simulation</span></div>
          <div style={{ marginTop: 12 }}><Progress points={list.map((x: any) => ({ label: shortDate(x.created_at), value: score(x.overall) }))} /></div></div>
        <div className="panel"><div className="row between"><h3>Latest session</h3>{last && <Link className="note" href={`/reports/${last.id}`}>Open report</Link>}</div>
          <div style={{ marginTop: 12 }}><Radar scores={last?.report?.scores ?? null} areas={REPORT_AREAS} /></div></div>
      </div>
      <div className="grid g2 mt">
        <div className="panel"><h3>What to work on next</h3><div style={{ marginTop: 14 }}><List items={recs.slice(0, 5)} /></div></div>
        <div className="panel"><div className="row between"><h3>Expert answers</h3><Link className="note" href="/experts">Ask an expert</Link></div>
          <div style={{ marginTop: 8 }}>
            {(qs ?? []).length ? (qs as any[]).map((q) => (
              <div className="q-item" key={q.id}>
                <div className="row between"><b className="small">{q.experts?.display_name ?? "Expert"}</b><span className={`pill${q.answer ? " ok" : ""}`}>{q.answer ? "Answered" : "Waiting"}</span></div>
                <p className="muted small">{q.question}</p>
                {q.answer && <div className="answer small">{q.answer}</div>}
              </div>
            )) : <p className="muted">No questions yet. Experts&apos; answers appear here.</p>}
          </div>
        </div>
      </div>
    </>
  );
}
