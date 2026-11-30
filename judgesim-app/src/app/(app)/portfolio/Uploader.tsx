"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const MAX = 30 * 1024 * 1024;

export function Uploader({ uid }: { uid: string }) {
  const [over, setOver] = useState(false);
  const [state, setState] = useState<{ busy?: string; err?: string }>({});
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();

  async function handle(file: File) {
    if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") return setState({ err: "Please choose a PDF file." });
    if (file.size > MAX) return setState({ err: "The file is larger than 30 MB. Export a lighter PDF and try again." });
    setState({ busy: "Uploading to your private storage…" });
    const path = `${uid}/${crypto.randomUUID()}.pdf`;
    const sb = createClient();
    const up = await sb.storage.from("portfolios").upload(path, file, { contentType: "application/pdf", upsert: false });
    if (up.error) return setState({ err: "Upload failed. Check your connection and try again." });
    setState({ busy: "The AI judge is reading your portfolio. This takes up to a minute…" });
    const res = await fetch("/api/portfolio/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path, fileName: file.name.slice(0, 200) }) });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return setState({ err: body.error || "The review failed. Try again in a minute." });
    setState({});
    router.refresh();
  }

  return (
    <div className="grid">
      <label
        className={`drop${over ? " over" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) handle(f); }}
      >
        <svg width="54" height="54" viewBox="0 0 54 54" aria-hidden="true"><rect x="12" y="6" width="30" height="40" rx="4" fill="#182149" stroke="#4F7CFF" strokeWidth="2" /><path d="M27 34V18m0 0-6 6m6-6 6 6" stroke="#EEF1FF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <b>{state.busy ? "Working…" : "Drop your Engineering Portfolio (PDF)"}</b>
        <span className="note">or click to choose a file · up to 30 MB · private to your team</span>
        <input ref={input} type="file" accept="application/pdf,.pdf" hidden disabled={Boolean(state.busy)} onChange={(e) => { const f = e.target.files?.[0]; if (f) handle(f); e.target.value = ""; }} />
      </label>
      {state.busy && <p className="note" role="status">{state.busy}</p>}
      {state.err && <p className="err" role="alert">{state.err}</p>}
    </div>
  );
}
