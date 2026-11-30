import { PublicHeader } from "@/components/PublicHeader";
import { Footer } from "@/components/Footer";
import { ContactForm } from "@/components/ContactForm";
import { contactChannels } from "@/lib/site";

export const metadata = { title: "Contact" };

export default async function Contact({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string; kind?: string }> }) {
  const sp = await searchParams;
  const channels = contactChannels();
  const kind = ["privacy", "bug", "expert_application"].includes(sp.kind ?? "") ? sp.kind! : "general";
  return (
    <>
      <PublicHeader />
      <main className="wrap" style={{ paddingTop: 32 }}>
        <div className="head"><div><h1>Contact</h1><p className="sub">Questions about the platform, joining as an expert or judge, partnerships, or a data request. We reply by email.</p></div></div>
        <div className="grid g2" style={{ alignItems: "start" }}>
          <div className="panel grid">
            <h3>Reach us directly</h3>
            {channels.length ? (
              <div className="contacts">
                {channels.map((c) => (
                  <a className="contact" key={c.key} href={c.href} target={c.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer"><span>{c.label}</span><b>{c.value}</b></a>
                ))}
              </div>
            ) : (
              <p className="muted small">Direct channels will be listed here. Until then, use the form.</p>
            )}
            <p className="note">Judges and World Championship team members: you can also apply on the <a href="/experts#apply">Experts page</a>.</p>
          </div>
          <ContactForm kind={kind} title="Send a message" ok={sp.ok === "contact"} error={sp.error === "contact"} />
        </div>
      </main>
      <Footer />
    </>
  );
}
