export const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
export const score = (v: unknown) => clamp(Math.round(Number(v) || 0), 0, 100);
export const strings = (v: unknown, max = 12): string[] =>
  Array.isArray(v) ? v.map((x) => (typeof x === "string" ? x : x && typeof x === "object" ? String((x as any).text ?? (x as any).question ?? "") : String(x))).filter(Boolean).slice(0, max) : [];
export const mmss = (s: number) => {
  s = Math.max(0, Math.round(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
export const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
export const avg = (o: Record<string, unknown> | null | undefined) => {
  if (!o) return 0;
  const v = Object.values(o).map(Number).filter((n) => !Number.isNaN(n));
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0;
};
export const words = (t: string) => (t.match(/\S+/g) || []).length;
const FILLERS = /\b(um+|uh+|erm|uhm|you know|basically|kind of|sort of|i mean|literally|like,|ну|типа|короче|это самое)/gi;
export const fillerCount = (t: string) => (t.match(FILLERS) || []).length;
