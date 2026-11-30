import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { aiConfigured, askJSON } from "@/lib/ai";
import { questionPrompt, type QA } from "@/lib/prompts";
import { AWARDS, FALLBACK_QUESTIONS } from "@/lib/criteria";
import { portfolioNotes } from "@/lib/session";

export const runtime = "nodejs";
export const maxDuration = 60;

const cleanQA = (v: unknown): QA[] =>
  (Array.isArray(v) ? v : []).slice(0, 8).map((x: any) => ({
    question: String(x?.question ?? "").slice(0, 400),
    award: String(x?.award ?? "").slice(0, 30),
    answer: String(x?.answer ?? "").slice(0, 4000),
    sec: Number(x?.sec) || 0,
  }));

export async function POST(req: Request) {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const mode = body.mode === "pit" ? "pit" : "structured";
  const qa = cleanQA(body.qa);
  const presentation = String(body.presentation ?? "").slice(0, 12000);
  const asked = new Set(qa.map((x) => x.question));

  const { data: pf } = await sb.from("portfolios").select("analysis").eq("owner_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
  const fallback = () => {
    const pool = [...((pf?.analysis as any)?.questions ?? []).map((q: string) => ({ question: q, award: "Judge" })), ...FALLBACK_QUESTIONS];
    return pool.find((q) => !asked.has(q.question)) ?? FALLBACK_QUESTIONS[0];
  };
  if (!aiConfigured()) return NextResponse.json(fallback());

  try {
    const { data: team } = await sb.from("teams").select("name").eq("owner_id", user.id).maybeSingle();
    const notes = await portfolioNotes(sb, user.id);
    const o: any = await askJSON(questionPrompt({ mode, team: team?.name ?? "team", notes, presentation, qa }), { fast: true, maxTokens: 400 });
    if (!o?.question) return NextResponse.json(fallback());
    return NextResponse.json({
      question: String(o.question).slice(0, 300),
      award: (AWARDS as readonly string[]).includes(o.award) ? o.award : "Judge",
      focus: String(o.focus ?? "").slice(0, 60),
    });
  } catch {
    return NextResponse.json(fallback());
  }
}
