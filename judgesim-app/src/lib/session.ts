import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";

export type Team = { id: string; owner_id: string; name: string; ftc_number: string; country: string; city: string | null };

export async function getSession() {
  const sb = await createClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { sb, user: null, role: null as string | null, team: null as Team | null };
  const [{ data: profile }, { data: team }] = await Promise.all([
    sb.from("profiles").select("role").eq("id", user.id).maybeSingle(),
    sb.from("teams").select("id, owner_id, name, ftc_number, country, city").eq("owner_id", user.id).maybeSingle(),
  ]);
  return { sb, user, role: (profile?.role as string) ?? "team", team: (team as Team) ?? null };
}

export async function requireUser(next = "/dashboard") {
  const s = await getSession();
  if (!s.user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return s as typeof s & { user: NonNullable<typeof s.user> };
}

export async function requireTeam(next = "/dashboard") {
  const s = await requireUser(next);
  if (!s.team) redirect(s.role === "expert" ? "/expert" : s.role === "admin" ? "/admin" : "/onboarding");
  return s as typeof s & { team: Team };
}

export async function portfolioNotes(sb: Awaited<ReturnType<typeof createClient>>, uid: string) {
  const { data } = await sb
    .from("portfolios")
    .select("file_name, excerpt, analysis")
    .eq("owner_id", uid)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return "No portfolio uploaded.";
  const a: any = data.analysis || {};
  return `Summary: ${a.summary ?? ""}\nGaps: ${(a.gaps ?? []).join("; ")}\nLikely questions: ${(a.questions ?? []).slice(0, 8).join(" | ")}\nExcerpt: ${(data.excerpt ?? "").slice(0, 5000)}`;
}
