import Link from "next/link";
import { PublicHeader } from "@/components/PublicHeader";
import { Footer } from "@/components/Footer";
import { Dial } from "@/components/Charts";
import { ExpertCard, type Expert } from "@/components/ExpertCard";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function featuredExperts(): Promise<Expert[]> {
  try {
    const sb = await createClient();
    const { data } = await sb.from("experts").select("*").eq("is_published", true).order("sort_order").limit(3);
    return (data as Expert[]) ?? [];
  } catch {
    return [];
  }
}

const STEPS = [
  { t: "Upload portfolio", d: "The AI reads your 15 pages the way a judge does and finds what you will be asked about.", icon: (
    <svg viewBox="0 0 44 44"><rect x="9" y="5" width="22" height="30" rx="3" fill="#182149" stroke="#4F7CFF" strokeWidth="2"/><rect x="13" y="9" width="22" height="30" rx="3" fill="#111833" stroke="#86A6FF" strokeWidth="2"/><path d="M17 17h14M17 22h14M17 27h9" stroke="#A9B1D6" strokeWidth="2" strokeLinecap="round"/></svg>) },
  { t: "Present for 5:00", d: "Speak to your camera against the same clock judges use. Your words are transcribed live.", icon: (
    <svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="17" fill="none" stroke="#28336a" strokeWidth="4"/><path d="M22 5a17 17 0 0 1 16.2 22" fill="none" stroke="#4F7CFF" strokeWidth="4" strokeLinecap="round"/><path d="M22 22l7-6" stroke="#EEF1FF" strokeWidth="3" strokeLinecap="round"/></svg>) },
  { t: "Answer the judge", d: "Follow-up questions adapt to what you said and what you documented, and are read aloud.", icon: (
    <svg viewBox="0 0 44 44"><path d="M7 9h24a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H18l-7 6v-6H7a4 4 0 0 1-4-4V13a4 4 0 0 1 4-4z" fill="#182149" stroke="#A07FFF" strokeWidth="2"/><path d="M12 16h14M12 21h9" stroke="#A9B1D6" strokeWidth="2" strokeLinecap="round"/></svg>) },
  { t: "Improve", d: "Scores by category, pace and filler words, and a concrete plan for the next run.", icon: (
    <svg viewBox="0 0 44 44"><path d="M6 36h32" stroke="#28336a" strokeWidth="2"/><rect x="9" y="22" width="6" height="14" rx="2" fill="#28336a"/><rect x="19" y="15" width="6" height="21" rx="2" fill="#86A6FF"/><rect x="29" y="8" width="6" height="28" rx="2" fill="#4F7CFF"/></svg>) },
];

export default async function Home() {
  const experts = await featuredExperts();
  return (
    <>
      <PublicHeader />
      <main>
        <div className="wrap">
          <section className="hero">
            <div style={{ display: "grid", gap: 18 }}>
              <span className="pill">AI judging practice for FIRST Tech Challenge teams</span>
              <h1>Rehearse the judging room before it counts.</h1>
              <p className="sub" style={{ fontSize: 17 }}>
                Upload your Engineering Portfolio, present to an AI judge, answer questions built from your own work, and get a scored
                report with what to fix next. Your materials stay private to your team.
              </p>
              <div className="row">
                <Link className="btn pri" href="/login?mode=signup&next=/simulate">Start simulation</Link>
                <Link className="btn" href="/login?mode=signup">Register your team</Link>
              </div>
            </div>
            <div className="panel" style={{ padding: 12 }}>
              <Dial share={0.5} pres={1} qa={0.62} hand={0.81} center="5:00" label="presentation, then questions" presLabel="Presentation" qaLabel="Judges' questions" />
            </div>
          </section>

          <section className="steps" aria-label="How it works">
            {STEPS.map((s) => (
              <div className="step" key={s.t}>{s.icon}<h3>{s.t}</h3><p className="muted small">{s.d}</p></div>
            ))}
          </section>

          <section>
            <div className="head">
              <div>
                <h2>International expert panel</h2>
                <p className="sub">Ask a question to someone who has sat on the other side of the table. Questions are private between your team and the expert you choose.</p>
              </div>
              <Link className="btn" href="/experts">All experts</Link>
            </div>
            {experts.length ? (
              <div className="experts">{experts.map((e) => <ExpertCard key={e.id} e={e} />)}</div>
            ) : (
              <div className="empty">Expert profiles appear here once they are published.<Link className="btn" href="/experts#apply">Become an expert</Link></div>
            )}
          </section>
        </div>

        <section className="band">
          <div className="wrap grid g2" style={{ alignItems: "center" }}>
            <div style={{ display: "grid", gap: 12 }}>
              <h2>Private by design</h2>
              <p className="sub">There is no public list of teams, no public ranking and no gallery. Access is enforced by the database itself, not only hidden in the interface.</p>
              <Link className="btn" href="/privacy" style={{ justifySelf: "start" }}>How privacy works</Link>
            </div>
            <ul className="clean">
              <li>Your portfolio, recordings, reports and chats are visible only to your team</li>
              <li>Experts see only the questions you send them, and you choose what to attach</li>
              <li>Administrators see anonymous totals, never your materials</li>
              <li>Your data is never used to train AI models, and you can delete everything at any time</li>
            </ul>
          </div>
        </section>

        <section className="wrap sec" style={{ display: "grid", gap: 16, justifyItems: "start" }}>
          <h2>Ready for your next judging session?</h2>
          <p className="sub">Create a private team space in a minute.</p>
          <div className="row"><Link className="btn pri" href="/login?mode=signup">Register your team</Link><Link className="btn" href="/contact">Contact us</Link></div>
        </section>
      </main>
      <Footer />
    </>
  );
}
