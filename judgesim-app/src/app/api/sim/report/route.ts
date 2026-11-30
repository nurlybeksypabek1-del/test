import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { aiConfigured, askJSON, type ImageInput } from "@/lib/ai";
import { reportPrompt, type QA } from "@/lib/prompts";
import { FALLBACK_QUESTIONS, PRESENTATION_SECONDS, REPORT_AREAS } from "@/lib/criteria";
import { portfolioNotes } from "@/lib/session";
import { avg, clamp, fillerCount, score, strings, words } from "@/lib/util";

export const runtime = "nodejs";
export const maxDuration = 120;

function estimate(m: { presSec: number; wpm: number; fillers: number; answers: number; avgAns: number; words: number }) {
  const sc: Record<string, number> = {
    structure: clamp(30 + (m.presSec / PRESENTATION_SECONDS) * 55, 20, 88),
    technical: 55, process: 55, outreach: 50,
    answers: clamp(25 + m.avgAns * 0.9, 20, 88),
    delivery: clamp(80 - Math.abs((m.wpm || 120) - 140) / 2 - m.fillers * 1.5, 25, 90),
  };
  for (const k in sc) sc[k] = Math.round(sc[k]);
  return {
    overall: Math.round(avg(sc)), scores: sc,
    summary: "Estimate from timing and word counts only (AI is not configured on this server).",
    strengths: [`You completed the session and answered ${m.answers} question${m.answers === 1 ? "" : "s"}`],
    improvements: [
      ...(m.presSec < 240 ? ["The presentation ended early: plan content for the full 5:00"] : []),
      ...(m.fillers > 10 ? [`${m.fillers} filler words: pause instead`] : []),
      ...(m.avgAns < 30 ? ["Answers were short: add one example or number each time"] : []),
    ],
    recommendations: ["Rehearse with a visible clock", "Prepare one story with a number for each award area"],
    practice: FALLBACK_QUESTIONS.slice(0, 5).map((q) => q.question), delivery: "", camera: "", estimate: true,
  };
}

export async function POST(req: Request) {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const mode = body.mode === "pit" ? "pit" : "structured";
  const presentation = String(body.presentation ?? "").slice(0, 15000);
  const presSec = clamp(Math.round(Number(body.presSec) || 0), 0, PRESENTATION_SECONDS);
  const qa: QA[] = (Array.isArray(body.qa) ? body.qa : []).slice(0, 8).map((x: any) => ({
    question: String(x?.question ?? "").slice(0, 400), award: String(x?.award ?? "").slice(0, 30), answer: String(x?.answer ?? "").slice(0, 4000), sec: Math.max(0, Number(x?.sec) || 0),
  }));
  const frames: ImageInput[] = (Array.isArray(body.frames) ? body.frames : [])
    .filter((f: unknown) => typeof f === "string" && f.length < 400_000 && /^[A-Za-z0-9+/=]+$/.test(f as string))
    .slice(0, 4)
    .map((data: string) => ({ data, mediaType: "image/jpeg" as const }));

  const all = [presentation, ...qa.map((x) => x.answer)].join(" ");
  const ansW = qa.map((x) => words(x.answer));
  const m = {
    presSec, words: words(all), wpm: presSec > 20 ? Math.round(words(presentation) / (presSec / 60)) : 0, fillers: fillerCount(all),
    answers: qa.length, avgAns: ansW.length ? Math.round(ansW.reduce((a, b) => a + b, 0) / ansW.length) : 0,
  };

  let report: any = null;
  if (aiConfigured()) {
    try {
      const notes = await portfolioNotes(sb, user.id);
      const o: any = await askJSON(reportPrompt({ mode, notes, presentation, qa, m, frames: frames.length }), { images: frames, maxTokens: 2500 });
      const scores = Object.fromEntries(REPORT_AREAS.map(([k]) => [k, score(o.scores?.[k])]));
      report = {
        overall: score(o.overall), scores, summary: String(o.summary ?? ""), strengths: strings(o.strengths), improvements: strings(o.improvements),
        recommendations: strings(o.recommendations), practice: strings(o.practice), delivery: String(o.delivery ?? ""), camera: frames.length ? String(o.camera ?? "") : "",
      };
    } catch {
      report = null;
    }
  }
  if (!report) report = estimate(m);

  const { data, error } = await sb
    .from("simulations")
    .insert({ owner_id: user.id, mode, presentation, qa, metrics: m, report, overall: report.overall })
    .select("id")
    .single();
  if (error || !data) return NextResponse.json({ error: "Could not save the session." }, { status: 500 });
  return NextResponse.json({ id: data.id });
}
