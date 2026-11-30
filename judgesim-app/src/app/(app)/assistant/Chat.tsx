"use client";
import { useEffect, useRef, useState } from "react";

type Msg = { role: "user" | "assistant"; content: string };
const CHIPS = ["What will judges ask about our outreach?", "How should we split our 5 minutes?", "Explain our biggest design change in 30 seconds", "How do we answer a question we don't know?"];

export function Chat({ initial }: { initial: Msg[] }) {
  const [msgs, setMsgs] = useState<Msg[]>(initial);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [msgs]);

  async function send(q = text) {
    q = q.trim();
    if (!q || busy) return;
    setText("");
    setBusy(true);
    setMsgs((m) => [...m, { role: "user", content: q }, { role: "assistant", content: "Thinking…" }]);
    try {
      const res = await fetch("/api/assistant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: q }) });
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => ({}))).error || "failed");
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let out = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        out += dec.decode(value, { stream: true });
        const shown = out;
        setMsgs((m) => [...m.slice(0, -1), { role: "assistant", content: shown }]);
      }
    } catch (e: any) {
      setMsgs((m) => [...m.slice(0, -1), { role: "assistant", content: e?.message && e.message !== "failed" ? e.message : "The assistant could not answer. Try again in a minute." }]);
    }
    setBusy(false);
  }

  return (
    <>
      <div className="row" style={{ marginBottom: 12 }}>{CHIPS.map((c) => <button key={c} className="btn sm" type="button" onClick={() => send(c)} disabled={busy}>{c}</button>)}</div>
      <div className="panel chat">
        <div className="log" ref={log} aria-live="polite">
          {!msgs.length && <div className="msg">Hi! Ask me how to present your robot, prepare for a specific award, or answer a tricky judge question.</div>}
          {msgs.map((m, i) => <div key={i} className={`msg${m.role === "user" ? " me" : ""}`}>{m.content}</div>)}
        </div>
        <form className="compose" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <textarea aria-label="Your question" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} placeholder="Ask the assistant" rows={1} maxLength={4000} />
          <button className="btn pri" type="submit" disabled={busy}>Send</button>
        </form>
      </div>
    </>
  );
}
