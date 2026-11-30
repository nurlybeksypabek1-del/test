import { PublicHeader } from "@/components/PublicHeader";
import { Footer } from "@/components/Footer";
import { privacyEmail, SITE } from "@/lib/site";

export const metadata = { title: "Privacy" };

const ROWS: [string, string, string, string][] = [
  ["Portfolio", "y", "n", "n"],
  ["Practice session transcripts", "y", "n", "n"],
  ["Camera still frames (opt-in)", "Sent to AI only, never stored", "n", "n"],
  ["AI reports", "y", "n", "n"],
  ["Assistant chat", "y", "n", "n"],
  ["Question to an expert", "y", "Only the one addressed to them", "n"],
  ["Attachments to a question", "y", "Only what the team attached", "n"],
  ["Public expert profiles", "y", "y", "y"],
  ["Anonymous platform totals", "n", "n", "y"],
];
const cell = (v: string) => (v === "y" ? <td className="y">Yes</td> : v === "n" ? <td className="n">No</td> : <td>{v}</td>);

export default function Privacy() {
  const mail = privacyEmail();
  return (
    <>
      <PublicHeader />
      <main className="wrap" style={{ paddingTop: 32 }}>
        <div className="prose">
          <h1>Privacy</h1>
          <p className="sub">{SITE.name} is built so that each team controls its own materials. Everything is closed by default, and access follows the role. This page explains what we store, who can see it and how to delete it.</p>
        </div>
        <div className="panel scroll mt">
          <table>
            <thead><tr><th>Information</th><th>Your team</th><th>Expert</th><th>Administrator</th></tr></thead>
            <tbody>{ROWS.map((r) => <tr key={r[0]}><td>{r[0]}</td>{cell(r[1])}{cell(r[2])}{cell(r[3])}</tr>)}</tbody>
          </table>
        </div>
        <div className="prose sec">
          <h2>What we store</h2>
          <p>Your team name, FTC team number, country and region; your sign-in email; the portfolios you upload; transcripts and AI reports from practice sessions; your assistant conversation; and questions you send to experts.</p>
          <h2>How access is enforced</h2>
          <p>Access rules live in the database (row-level security), not only in the interface. A team account can read only rows it owns. Experts can read only questions addressed to them. Administrators can read expert profiles, contact-form messages and anonymous totals, and nothing from team accounts. Uploaded portfolios sit in private storage that only the owning team can read.</p>
          <h2>AI processing</h2>
          <p>Portfolio text, session transcripts and, if you turn it on, up to four camera still frames are sent to our AI provider only when you press Analyze, finish a session or send a chat message. Camera frames are not stored. By default, data sent through the provider&apos;s commercial API is not used to train its models. We do not use your materials to train AI.</p>
          <h2>Camera and microphone</h2>
          <p>Speech is converted to text by your browser. The camera preview stays on your device; video is never recorded or uploaded. Still frames leave your device only if you tick the camera feedback box before a session.</p>
          <h2>Minors</h2>
          <p>Many FTC students are under 18. Teams confirm at registration that a parent or guardian has agreed to recorded practice where this is required. Do not upload information you do not have permission to share.</p>
          <h2>Deleting your data</h2>
          <p>Signed-in teams can delete their account and every related record at any time from Privacy &amp; account. Deletion removes your rows and uploaded files immediately. Backups held by our hosting providers expire on their normal schedule.</p>
          <h2>Contact</h2>
          <p>{mail ? <>Privacy questions and data requests: <a href={`mailto:${mail}`}>{mail}</a>.</> : <>Use the contact form and choose &quot;Privacy request&quot;.</>}</p>
          <p className="note">Last updated {new Date().getFullYear()}. Have this text reviewed for the laws of the countries you operate in before launch.</p>
        </div>
      </main>
      <Footer />
    </>
  );
}
