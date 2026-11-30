import Link from "next/link";

export type Expert = {
  id: string; slug: string; display_name: string; headline: string; country: string | null; languages: string[]; focus: string[];
  bio: string; achievements: string[]; photo_url: string | null; contact_email: string | null; website_url: string | null;
  linkedin_url: string | null; telegram_url: string | null; instagram_url: string | null; accepts_questions: boolean;
  is_published: boolean; is_example: boolean; sort_order: number; user_id: string | null;
};

const COLORS = ["#4F7CFF", "#A07FFF", "#3FA7C9", "#E3707E", "#5BA37A", "#C98A3F"];
export const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "EX";
export const colorFor = (s: string) => COLORS[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];

export function Avatar({ e }: { e: Pick<Expert, "display_name" | "photo_url" | "slug"> }) {
  if (e.photo_url && e.photo_url.startsWith("https://"))
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="ava" src={e.photo_url} alt="" />;
  return <div className="ava" style={{ background: colorFor(e.slug) }}>{initials(e.display_name)}</div>;
}

export function ExpertCard({ e }: { e: Expert }) {
  return (
    <Link className="panel ex" href={`/experts/${e.slug}`}>
      <div className="row"><Avatar e={e} /><div><b>{e.display_name}</b><p className="note">{[e.country, e.languages.join(", ")].filter(Boolean).join(" · ")}</p></div></div>
      <p className="muted small">{e.headline}</p>
      <div className="tags">{e.focus.map((f) => <span className="pill" key={f}>{f}</span>)}</div>
      <span className="note">{e.is_example ? "Example profile" : e.accepts_questions ? "Accepting questions" : "Not taking questions right now"}</span>
    </Link>
  );
}
