import Link from "next/link";
import { requireTeam } from "@/lib/session";
import { Progress } from "@/components/Charts";
import { mmss, score, shortDate } from "@/lib/util";

export const metadata = { title: "Feedback" };

export default async function Reports() {
  const s = await requireTeam("/reports");
  const { data } = await s.sb.from("simulations").select("id, mode, overall, metrics, report, created_at").eq("owner_id", s.user.id).order("created_at", { ascending: false }).limit(100);
  const rows = (data ?? []) as any[];
  return (
    <>
      <div className="head"><div><h1>Feedback</h1><p className="sub">Every practice session with its score. Only your team can see these reports.</p></div><Link className="btn pri" href="/simulate">New simulation</Link></div>
      {rows.length ? (
        <>
          <div className="panel"><Progress points={rows.slice().reverse().map((r) => ({ label: shortDate(r.created_at), value: score(r.overall) }))} /></div>
          <div className="panel scroll mt">
            <table>
              <thead><tr><th>Date</th><th>Format</th><th>Score</th><th>Presentation</th><th>Words / min</th><th></th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>{shortDate(r.created_at)}</td>
                    <td>{r.mode === "pit" ? "Pit" : "Structured"}</td>
                    <td><b>{score(r.overall)}</b>{r.report?.estimate ? <span className="note"> est.</span> : null}</td>
                    <td>{mmss(r.metrics?.presSec ?? 0)}</td>
                    <td>{r.metrics?.wpm ?? "—"}</td>
                    <td><Link href={`/reports/${r.id}`}>Open</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="empty">No sessions yet. Run your first simulation to get a report.<Link className="btn pri" href="/simulate">Start a simulation</Link></div>
      )}
    </>
  );
}
