import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ai, aiConfigured, MODEL } from "@/lib/ai";
import { assistantRules } from "@/lib/prompts";
import { portfolioNotes } from "@/lib/session";

export const runtime = "nodejs";
export const maxDuration = 90;

export async function POST(req: Request) {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  if (!aiConfigured()) return NextResponse.json({ error: "The assistant is not configured on this server yet." }, { status: 503 });
  const { message } = await req.json().catch(() => ({}));
  const q = String(message ?? "").trim().slice(0, 4000);
  if (!q) return NextResponse.json({ error: "Empty message." }, { status: 400 });

  const [{ data: hist }, notes, { data: last }] = await Promise.all([
    sb.from("chat_messages").select("role, content").eq("owner_id", user.id).order("created_at", { ascending: false }).limit(16),
    portfolioNotes(sb, user.id),
    sb.from("simulations").select("overall, report").eq("owner_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const r: any = last?.report;
  const latest = r ? `Score ${last?.overall}. ${r.summary ?? ""} To improve: ${(r.improvements ?? []).join("; ")}` : "none yet";
  const past = ((hist ?? []) as { role: "user" | "assistant"; content: string }[]).reverse();
  await sb.from("chat_messages").insert({ owner_id: user.id, role: "user", content: q });

  // Alternate roles strictly: merge neighbours from the same side, start on a user turn.
  const messages: { role: "user" | "assistant"; content: string }[] = [];
  for (const m of [...past, { role: "user" as const, content: q }]) {
    const prev = messages[messages.length - 1];
    if (prev && prev.role === m.role) prev.content += "\n\n" + m.content;
    else messages.push({ ...m });
  }
  while (messages[0]?.role === "assistant") messages.shift();

  const stream = await ai().messages.create({ model: MODEL, max_tokens: 1200, system: assistantRules(notes, latest), messages, stream: true });
  const enc = new TextEncoder();
  let full = "";
  const body = new ReadableStream({
    async start(controller) {
      try {
        for await (const ev of stream) {
          if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") {
            full += ev.delta.text;
            controller.enqueue(enc.encode(ev.delta.text));
          }
        }
      } catch {
        controller.enqueue(enc.encode(full ? "\n\n(The answer was interrupted.)" : "The assistant could not answer. Try again."));
      }
      if (full) await sb.from("chat_messages").insert({ owner_id: user.id, role: "assistant", content: full.slice(0, 20000) });
      controller.close();
    },
  });
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
