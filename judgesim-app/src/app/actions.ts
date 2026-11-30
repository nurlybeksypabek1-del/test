"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getSession, requireTeam, requireUser } from "@/lib/session";

const str = (f: FormData, k: string, max = 500) => String(f.get(k) ?? "").trim().slice(0, max);
const lines = (v: string) => v.split(/\n|,/).map((x) => x.trim()).filter(Boolean).slice(0, 12);
const httpsOrNull = (v: string) => (v && /^https:\/\/[^\s]+$/i.test(v) ? v : null);
const emailOrNull = (v: string) => (v && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? v : null);

// ---------- team ----------
export async function createTeam(f: FormData) {
  const s = await requireUser("/onboarding");
  const row = {
    owner_id: s.user.id,
    name: str(f, "name", 80),
    ftc_number: str(f, "ftc_number", 6),
    country: str(f, "country", 80),
    city: str(f, "city", 80) || null,
    consent_ai: f.get("consent_ai") === "on",
    consent_guardian: f.get("consent_guardian") === "on",
  };
  if (!row.name || !/^[0-9]{1,6}$/.test(row.ftc_number) || !row.country || !row.consent_ai || !row.consent_guardian) redirect("/onboarding?error=1");
  const { error } = await s.sb.from("teams").insert(row);
  if (error) redirect("/onboarding?error=1");
  redirect("/dashboard");
}

export async function updateTeam(f: FormData) {
  const s = await requireTeam("/account");
  const { error } = await s.sb
    .from("teams")
    .update({ name: str(f, "name", 80), country: str(f, "country", 80), city: str(f, "city", 80) || null })
    .eq("owner_id", s.user.id);
  redirect(error ? "/account?error=team" : "/account?ok=team");
}

// ---------- expert questions ----------
export async function askExpert(f: FormData) {
  const s = await requireTeam("/experts");
  const expertId = str(f, "expert_id", 64);
  const slug = str(f, "slug", 64);
  const question = str(f, "question", 4000);
  if (question.length < 5) redirect(`/experts/${slug}?error=question#ask`);
  const attachments: { type: string; title: string; text: string }[] = [];
  if (f.get("attach_portfolio") === "on") {
    const { data } = await s.sb.from("portfolios").select("file_name, pages, analysis").eq("owner_id", s.user.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (data) {
      const a: any = data.analysis ?? {};
      attachments.push({
        type: "portfolio",
        title: `Portfolio review (${data.pages ?? "?"} pages)`,
        text: [a.summary, "Strengths: " + (a.strengths ?? []).join("; "), "Gaps: " + (a.gaps ?? []).join("; ")].filter(Boolean).join("\n"),
      });
    }
  }
  if (f.get("attach_report") === "on") {
    const { data } = await s.sb.from("simulations").select("overall, report, created_at").eq("owner_id", s.user.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (data) {
      const r: any = data.report ?? {};
      attachments.push({
        type: "report",
        title: `Latest practice session (score ${data.overall ?? "?"})`,
        text: [r.summary, "To improve: " + (r.improvements ?? []).join("; ")].filter(Boolean).join("\n"),
      });
    }
  }
  const anonymous = f.get("anonymous") === "on";
  const { error } = await s.sb.from("expert_questions").insert({
    team_owner_id: s.user.id,
    expert_id: expertId,
    team_label: anonymous ? null : `${s.team.name} · FTC #${s.team.ftc_number}`,
    question,
    attachments,
  });
  revalidatePath(`/experts/${slug}`);
  redirect(error ? `/experts/${slug}?error=send#ask` : `/experts/${slug}?ok=sent#ask`);
}

export async function deleteQuestion(f: FormData) {
  const s = await requireTeam("/experts");
  await s.sb.from("expert_questions").delete().eq("id", str(f, "id", 64)).eq("team_owner_id", s.user.id);
  const back = str(f, "back", 200);
  redirect(back.startsWith("/") ? back : "/dashboard");
}

export async function answerQuestion(f: FormData) {
  const s = await requireUser("/expert");
  const { error } = await s.sb.rpc("answer_expert_question", { p_id: str(f, "id", 64), p_answer: str(f, "answer", 8000) });
  revalidatePath("/expert");
  redirect(error ? "/expert?error=answer" : "/expert?ok=answered");
}

// ---------- contact ----------
export async function sendContact(f: FormData) {
  if (str(f, "website")) redirect("/contact?ok=1"); // honeypot: bots fill hidden fields
  const kind = ["general", "expert_application", "privacy", "bug"].includes(str(f, "kind")) ? str(f, "kind") : "general";
  const row = { kind, name: str(f, "name", 120), email: str(f, "email", 200), message: str(f, "message", 5000), links: str(f, "links", 1000) || null };
  const back = kind === "expert_application" ? "/experts" : "/contact";
  if (!row.name || !emailOrNull(row.email) || row.message.length < 5) redirect(`${back}?error=contact#apply`);
  const sb = await createClient();
  const { error } = await sb.from("contact_messages").insert(row);
  redirect(error ? `${back}?error=contact#apply` : `${back}?ok=contact#apply`);
}

// ---------- account ----------
export async function deleteMyAccount(f: FormData) {
  const s = await requireUser("/account");
  if (str(f, "confirm") !== "DELETE") redirect("/account?error=confirm");
  const { data: files } = await s.sb.storage.from("portfolios").list(s.user.id, { limit: 1000 });
  if (files?.length) await s.sb.storage.from("portfolios").remove(files.map((x) => `${s.user.id}/${x.name}`));
  const { error } = await s.sb.rpc("delete_my_account");
  if (error) redirect("/account?error=delete");
  await s.sb.auth.signOut();
  redirect("/?deleted=1");
}

export async function clearChat() {
  const s = await requireTeam("/assistant");
  await s.sb.from("chat_messages").delete().eq("owner_id", s.user.id);
  redirect("/assistant");
}

// ---------- admin ----------
async function requireAdmin() {
  const s = await getSession();
  if (!s.user || s.role !== "admin") redirect("/login?next=/admin");
  return s;
}

export async function saveExpert(f: FormData) {
  const s = await requireAdmin();
  const id = str(f, "id", 64);
  const slug = str(f, "slug", 60).toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
  const row = {
    slug,
    display_name: str(f, "display_name", 120),
    headline: str(f, "headline", 200),
    country: str(f, "country", 80) || null,
    languages: lines(str(f, "languages", 300)),
    focus: lines(str(f, "focus", 300)),
    bio: str(f, "bio", 3000),
    achievements: lines(str(f, "achievements", 2000)),
    photo_url: httpsOrNull(str(f, "photo_url", 500)),
    contact_email: emailOrNull(str(f, "contact_email", 200)),
    website_url: httpsOrNull(str(f, "website_url", 300)),
    linkedin_url: httpsOrNull(str(f, "linkedin_url", 300)),
    telegram_url: httpsOrNull(str(f, "telegram_url", 300)),
    instagram_url: httpsOrNull(str(f, "instagram_url", 300)),
    accepts_questions: f.get("accepts_questions") === "on",
    is_published: f.get("is_published") === "on",
    is_example: f.get("is_example") === "on",
    sort_order: Number(str(f, "sort_order", 6)) || 100,
  };
  if (!row.slug || !row.display_name || !row.headline) redirect("/admin?error=expert#experts");
  const { error } = id ? await s.sb.from("experts").update(row).eq("id", id) : await s.sb.from("experts").insert(row);
  revalidatePath("/experts");
  redirect(error ? `/admin?error=${encodeURIComponent(error.message)}#experts` : "/admin?ok=expert#experts");
}

export async function deleteExpert(f: FormData) {
  const s = await requireAdmin();
  await s.sb.from("experts").delete().eq("id", str(f, "id", 64));
  revalidatePath("/experts");
  redirect("/admin?ok=deleted#experts");
}

export async function linkExpert(f: FormData) {
  const s = await requireAdmin();
  const { data, error } = await s.sb.rpc("link_expert_account", { p_expert: str(f, "id", 64), p_email: str(f, "email", 200) });
  redirect(error || !data ? "/admin?error=link#experts" : "/admin?ok=linked#experts");
}

export async function deleteContact(f: FormData) {
  const s = await requireAdmin();
  await s.sb.from("contact_messages").delete().eq("id", str(f, "id", 64));
  redirect("/admin#inbox");
}
