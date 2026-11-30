import { redirect } from "next/navigation";
import { PublicHeader } from "@/components/PublicHeader";
import { requireUser } from "@/lib/session";
import { createTeam } from "@/app/actions";

export const metadata = { title: "Register your team" };

export default async function Onboarding({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const s = await requireUser("/onboarding");
  if (s.team) redirect("/dashboard");
  if (s.role === "expert") redirect("/expert");
  const { error } = await searchParams;
  return (
    <>
      <PublicHeader />
      <main className="wrap">
        <div className="grid g2" style={{ margin: "48px 0", alignItems: "start", gap: 32 }}>
          <div style={{ display: "grid", gap: 14 }}>
            <h1>Register your team</h1>
            <p className="sub">Team details are stored in your team&apos;s private space. There is no public list of teams, no public ranking, and nobody else can open your account.</p>
            <ul className="clean">
              <li>No other team can see your portfolio, recordings or reports</li>
              <li>Experts see only the questions you send them</li>
              <li>Administrators see anonymous totals only</li>
              <li>Delete everything at any time from Privacy &amp; account</li>
            </ul>
          </div>
          <form className="panel grid" action={createTeam}>
            <div className="grid g2">
              <div><label htmlFor="name">Team name</label><input type="text" id="name" name="name" required maxLength={80} /></div>
              <div><label htmlFor="ftc">FTC team number</label><input type="text" inputMode="numeric" pattern="[0-9]{1,6}" id="ftc" name="ftc_number" required /></div>
            </div>
            <div className="grid g2">
              <div><label htmlFor="country">Country</label><input type="text" id="country" name="country" required maxLength={80} /></div>
              <div><label htmlFor="city">Region / city</label><input type="text" id="city" name="city" maxLength={80} /></div>
            </div>
            <label className="check"><input type="checkbox" name="consent_ai" required />We agree that our portfolio text, session transcripts and, if we turn it on, camera stills are processed by AI to generate feedback. They are not used to train AI models.</label>
            <label className="check"><input type="checkbox" name="consent_guardian" required />Where team members are under 18, a parent or guardian has agreed to recorded practice sessions.</label>
            <button className="btn pri" type="submit">Create private team space</button>
            {error && <p className="err" role="alert">Please check the fields and try again.</p>}
          </form>
        </div>
      </main>
    </>
  );
}
