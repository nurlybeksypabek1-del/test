import { requireTeam } from "@/lib/session";
import { Bars, List } from "@/components/Charts";
import { PORTFOLIO_AREAS, PORTFOLIO_PAGE_LIMIT } from "@/lib/criteria";
import { shortDate } from "@/lib/util";
import { Uploader } from "./Uploader";

export const metadata = { title: "Portfolio" };

export default async function PortfolioPage() {
  const s = await requireTeam("/portfolio");
  const { data: rows } = await s.sb.from("portfolios").select("id, file_name, pages, words, analysis, created_at").eq("owner_id", s.user.id).order("created_at", { ascending: false }).limit(10);
  const p: any = rows?.[0];
  const a: any = p?.analysis;
  return (
    <>
      <div className="head">
        <div>
          <h1>Portfolio analyzer</h1>
          <p className="sub">Judges read up to {PORTFOLIO_PAGE_LIMIT} pages of content plus a cover. Upload the PDF you will submit; the AI reviews it the way a judge would and prepares the questions you are likely to hear.</p>
        </div>
      </div>
      <div className="grid g2" style={{ alignItems: "start" }}>
        <div className="grid">
          <Uploader uid={s.user.id} />
          {p && (
            <div className="panel">
              <div className="row between"><b>{p.file_name}</b><span className={`pill${p.pages > PORTFOLIO_PAGE_LIMIT ? " warn" : ""}`}>{p.pages ? `${p.pages} pages` : "text"}</span></div>
              <p className="note" style={{ marginTop: 8 }}>
                {p.pages > PORTFOLIO_PAGE_LIMIT ? `Judges consider only the first ${PORTFOLIO_PAGE_LIMIT} pages of content plus a cover. Trim before you submit.` : `Within the ${PORTFOLIO_PAGE_LIMIT}-page content limit.`} About {p.words ?? 0} words · reviewed {shortDate(p.created_at)}.
              </p>
            </div>
          )}
        </div>
        <div className="panel">
          <div className="row between"><h3>Judge&apos;s view by area</h3>{p && <span className="note">{shortDate(p.created_at)}</span>}</div>
          {a ? (
            <>
              <div style={{ marginTop: 16 }}><Bars rows={PORTFOLIO_AREAS.map(([k, t]) => ({ label: t, value: a.scores?.[k] }))} /></div>
              <p className="sub small" style={{ marginTop: 16 }}>{a.summary}</p>
            </>
          ) : (
            <div className="empty" style={{ marginTop: 16 }}>No portfolio reviewed yet. Upload the PDF on the left.</div>
          )}
        </div>
      </div>
      {a && (
        <>
          <div className="grid g3 mt">
            <div className="panel"><h3>Strengths</h3><div style={{ marginTop: 14 }}><List items={a.strengths} /></div></div>
            <div className="panel"><h3>Gaps judges will notice</h3><div style={{ marginTop: 14 }}><List items={a.gaps} kind="r" /></div></div>
            <div className="panel"><h3>Fix before you submit</h3><div style={{ marginTop: 14 }}><List items={a.recommendations} kind="v" /></div></div>
          </div>
          <div className="grid g2 mt">
            <div className="panel"><h3>Questions judges are likely to ask</h3><ol className="qlist" style={{ marginTop: 14 }}>{(a.questions ?? []).map((q: string, i: number) => <li key={i}>{q}</li>)}</ol></div>
            <div className="panel"><h3>Award fit</h3><p className="note" style={{ marginTop: 4 }}>How strongly the portfolio supports each judged award.</p>
              <div style={{ marginTop: 14 }}><Bars violet rows={(a.awards ?? []).map((w: any) => ({ label: w.award, value: w.fit, note: w.why }))} /></div></div>
          </div>
        </>
      )}
    </>
  );
}
