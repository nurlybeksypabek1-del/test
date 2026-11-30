import Link from "next/link";
import { requireTeam } from "@/lib/session";
import { deleteMyAccount, updateTeam } from "@/app/actions";
import { privacyEmail } from "@/lib/site";

export const metadata = { title: "Privacy & account" };

export default async function Account({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const s = await requireTeam("/account");
  const sp = await searchParams;
  const mail = privacyEmail();
  return (
    <>
      <div className="head"><div><h1>Privacy &amp; account</h1><p className="sub">Your team&apos;s data is closed by default. Here you can change team details or delete everything.</p></div><Link className="btn" href="/privacy">Full privacy policy</Link></div>
      <div className="grid g2" style={{ alignItems: "start" }}>
        <form className="panel grid" action={updateTeam}>
          <h3>Team details</h3>
          <div><label htmlFor="name">Team name</label><input type="text" id="name" name="name" defaultValue={s.team.name} required maxLength={80} /></div>
          <div className="grid g2">
            <div><label htmlFor="country">Country</label><input type="text" id="country" name="country" defaultValue={s.team.country} required maxLength={80} /></div>
            <div><label htmlFor="city">Region / city</label><input type="text" id="city" name="city" defaultValue={s.team.city ?? ""} maxLength={80} /></div>
          </div>
          <p className="note">FTC team number: #{s.team.ftc_number}. Signed in as {s.user.email}.</p>
          <button className="btn pri" type="submit" style={{ justifySelf: "start" }}>Save</button>
          {sp.ok === "team" && <p className="okmsg">Saved.</p>}
          {sp.error === "team" && <p className="err">Could not save. Check the fields.</p>}
        </form>
        <div className="panel grid">
          <h3>Who can see what</h3>
          <ul className="clean">
            <li>Portfolio, transcripts, reports and assistant chat: only your team</li>
            <li>Questions to experts: your team and the expert you chose, with only the attachments you picked</li>
            <li>Administrators: anonymous totals only (number of teams, sessions, questions)</li>
            <li>AI processing happens only when you press Analyze, finish a session or send a chat message. Your data is not used to train AI models.</li>
          </ul>
          {mail && <p className="note">Data requests: <a href={`mailto:${mail}`}>{mail}</a></p>}
        </div>
      </div>
      <form className="panel grid mt" action={deleteMyAccount} style={{ borderColor: "#5a2430" }}>
        <h3>Delete account and all data</h3>
        <p className="muted">Removes your team profile, uploaded portfolios, all simulations and reports, assistant history and expert questions. This cannot be undone.</p>
        <div style={{ maxWidth: 360 }}><label htmlFor="confirm">Type DELETE to confirm</label><input type="text" id="confirm" name="confirm" autoComplete="off" required pattern="DELETE" /></div>
        <button className="btn rec" type="submit" style={{ justifySelf: "start" }}>Delete everything</button>
        {sp.error === "delete" && <p className="err">Deletion failed. Try again or contact us.</p>}
      </form>
    </>
  );
}
