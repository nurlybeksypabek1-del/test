import "server-only";
import Anthropic from "@anthropic-ai/sdk";

export const MODEL = process.env.AI_MODEL || "claude-sonnet-5-5";
export const MODEL_FAST = process.env.AI_MODEL_FAST || "claude-haiku-5-5";

let client: Anthropic | null = null;
export const aiConfigured = () => Boolean(process.env.ANTHROPIC_API_KEY);
export function ai() {
  if (!aiConfigured()) throw new Error("AI_NOT_CONFIGURED");
  return (client ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY }));
}

export type ImageInput = { data: string; mediaType: "image/jpeg" | "image/png" | "image/webp" };

export async function askText(prompt: string, opts: { fast?: boolean; images?: ImageInput[]; maxTokens?: number } = {}) {
  const content: Anthropic.ContentBlockParam[] = [
    ...(opts.images ?? []).map(
      (i): Anthropic.ImageBlockParam => ({ type: "image", source: { type: "base64", media_type: i.mediaType, data: i.data } }),
    ),
    { type: "text", text: prompt },
  ];
  const res = await ai().messages.create({
    model: opts.fast ? MODEL_FAST : MODEL,
    max_tokens: opts.maxTokens ?? 2500,
    messages: [{ role: "user", content }],
  });
  return res.content.map((b) => (b.type === "text" ? b.text : "")).join("");
}

export async function askJSON<T>(prompt: string, opts: Parameters<typeof askText>[1] = {}): Promise<T> {
  return parseJSON<T>(await askText(prompt + "\n\nReply with the JSON only, no other text.", opts));
}

export function parseJSON<T>(t: string): T {
  try {
    return JSON.parse(t) as T;
  } catch {}
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) {
    try {
      return JSON.parse(fence[1]) as T;
    } catch {}
  }
  const a = t.indexOf("{");
  const b = t.lastIndexOf("}");
  if (a >= 0 && b > a) return JSON.parse(t.slice(a, b + 1)) as T;
  throw new Error("BAD_JSON");
}
