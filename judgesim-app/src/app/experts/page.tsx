import { PublicHeader } from "@/components/PublicHeader";
import { Footer } from "@/components/Footer";
import { ExpertCard, type Expert } from "@/components/ExpertCard";
import { ContactForm } from "@/components/ContactForm";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "International experts" };

export default async function ExpertsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams;
  let experts: Expert[] = [];
  try {
    const sb = await createClient();
    const { data } = await sb.from("experts").select("*").eq("is_published", true).order("sort_order");
    experts = (data as Expert[]) ?? [];
  } catch {}
  const examples = experts.some((e) => e.is_example);
  const mail = process.env.NEXT_PUBLIC_EXPERTS_EMAIL;
  return (
    <>
      <PublicHeader />
      <main className="wrap" style={{ paddingTop: 32 }}>
        <div className="head">
          <div>
            <h1>International experts</h1>
            <p className="sub">Members of strong World Championship teams and experienced judges. Choose an expert, write your question and decide yourself what to share. Only you and that expert can read the conversation.</p>
          </div>
        </div>
        {examples && <p className="pill warn" style={{ marginBottom: 16 }}>Some profiles are examples while verified experts join</p>}
        {experts.length ? <div className="experts">{experts.map((e) => <ExpertCard key={e.id} e={e} />)}</div> : <div className="empty">Expert profiles appear here once they are published.</div>}
        <section className="grid g2 sec" style={{ alignItems: "start" }}>
          <div style={{ display: "grid", gap: 12 }}>
            <h2>Become an expert</h2>
            <p className="sub">Have you judged FTC events, or competed at the World Championship? Help teams around the world prepare. You choose which questions to answer and what contact details appear on your profile.</p>
            <ul className="clean"><li>A verified public profile with the contacts you choose</li><li>A private inbox of questions addressed to you</li><li>No access to teams&apos; materials unless they attach them</li></ul>
            {mail && <p className="note">Or write directly: <a href={`mailto:${mail}`}>{mail}</a></p>}
          </div>
          <ContactForm kind="expert_application" title="Apply to join the panel" intro="Tell us about your judging or competition experience. We verify every expert before publishing a profile." withLinks ok={sp.ok === "contact"} error={sp.error === "contact"} />
        </section>
      </main>
      <Footer />
    </>
  );
}
