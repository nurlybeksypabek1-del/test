import { NextResponse } from "next/server";
import { extractText, getDocumentProxy } from "unpdf";
import { createClient } from "@/lib/supabase/server";
import { aiConfigured, askJSON } from "@/lib/ai";
import { portfolioPrompt } from "@/lib/prompts";
import { AWARDS, FALLBACK_QUESTIONS, PORTFOLIO_PAGE_LIMIT } from "@/lib/criteria";
import { score, strings, words } from "@/lib/util";

export const runtime = "nodejs";
export const maxDuration = 120;

const KEYS: Record<string, RegExp> = {
  process: /iterat|prototyp|test|brainstorm|decision|requirement|design process|cad/gi,
  technical: /torque|gear|ratio|motor|servo|encoder|calculat|stress|weight|rpm/gi,
  innovation: /innovat|unique|novel|custom|first time|invent/gi,
  outreach: /outreach|community|workshop|mentor|sponsor|volunteer|school|event|demo/gi,
  control: /autonom|sensor|pid|odometr|vision|apriltag|code|software|locali[sz]|camera/gi,
};

function offline(text: string, pages: number) {
  const scores: Record<string, number> = {};
  for (const k in KEYS) scores[k] = Math.min(92, 30 + (text.match(KEYS[k]) || []).length * 4);
  scores.structure = pages && pages <= PORTFOLIO_PAGE_LIMIT ? 72 : 48;
  return {
    summary: "Quick keyword check (AI is not configured on this server): it shows which areas the portfolio talks about, not how well.",
    scores, strengths: [], gaps: [], recommendations: pages > PORTFOLIO_PAGE_LIMIT ? [`Trim to ${PORTFOLIO_PAGE_LIMIT} pages of content plus a cover`] : [],
    questions: FALLBACK_QUESTIONS.map((q) => q.question), awards: [], estimate: true,
  };
}

export async function POST(req: Request) {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  const { path, fileName } = await req.json().catch(() => ({}));
  if (typeof path !== "string" || !path.startsWith(`${user.id}/`) || !path.endsWith(".pdf")) return NextResponse.json({ error: "Invalid file." }, { status: 400 });

  const dl = await sb.storage.from("portfolios").download(path);
  if (dl.error || !dl.data) return NextResponse.json({ error: "Could not read the uploaded file." }, { status: 400 });

  let text = "", pages = 0;
  try {
    const pdf = await getDocumentProxy(new Uint8Array(await dl.data.arrayBuffer()));
    const out = await extractText(pdf, { mergePages: false });
    pages = out.totalPages;
    text = out.text.map((t, i) => `[Page ${i + 1}]\n${t}`).join("\n");
  } catch {
    return NextResponse.json({ error: "This PDF could not be read. Export it again from your editor and retry." }, { status: 400 });
  }
  if (words(text) < 80) return NextResponse.json({ error: "We could not find text in this PDF. Export it with selectable text (not scanned images)." }, { status: 400 });

  let analysis: any;
  if (!aiConfigured()) analysis = offline(text, pages);
  else {
    try {
      const o: any = await askJSON(portfolioPrompt(text, pages), { maxTokens: 3000 });
      analysis = {
        summary: String(o.summary ?? ""),
        scores: Object.fromEntries(["process", "technical", "innovation", "outreach", "control", "structure"].map((k) => [k, score(o.scores?.[k])])),
        strengths: strings(o.strengths), gaps: strings(o.gaps), recommendations: strings(o.recommendations), questions: strings(o.questions, 10),
        awards: (Array.isArray(o.awards) ? o.awards : []).slice(0, 6).map((w: any) => ({ award: AWARDS.includes(w.award) ? w.award : String(w.award ?? ""), fit: score(w.fit), why: String(w.why ?? "").slice(0, 120) })),
      };
    } catch {
      return NextResponse.json({ error: "The AI review failed. Try again in a minute." }, { status: 502 });
    }
  }

  const { error } = await sb.from("portfolios").insert({
    owner_id: user.id, file_path: path, file_name: String(fileName || "portfolio.pdf").slice(0, 200), pages, words: words(text), excerpt: text.slice(0, 12000), analysis,
  });
  if (error) return NextResponse.json({ error: "Could not save the review." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
