"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Dial } from "@/components/Charts";
import { mmss } from "@/lib/util";

type Phase = "idle" | "present" | "qa" | "report";
type Q = { question: string; award: string; focus?: string };
type Answered = Q & { answer: string; sec: number };

const PRES = 300;
const LANGS = [["en-US", "English"], ["ru-RU", "Русский"], ["kk-KZ", "Қазақша"]] as const;

export function Simulator({ hasPortfolio }: { hasPortfolio: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<"structured" | "pit">("structured");
  const [phase, setPhase] = useState<Phase>("idle");
  const [now, setNow] = useState(0);
  const [t0, setT0] = useState(0);
  const [tq, setTq] = useState(0);
  const [box, setBox] = useState("");
  const [partial, setPartial] = useState("");
  const [qa, setQa] = useState<Answered[]>([]);
  const [cur, setCur] = useState<Q | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [voiceOn, setVoiceOn] = useState(true);
  const [lang, setLang] = useState<string>("en-US");
  const [listening, setListening] = useState(false);
  const [camOn, setCamOn] = useState(false);
  const [camFeedback, setCamFeedback] = useState(false);
  const [support, setSupport] = useState({ speech: false, tts: false, cam: false });

  const pres = useRef({ text: "", sec: 0 });
  const qStart = useRef(0);
  const rec = useRef<any>(null);
  const wantListen = useRef(false);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const frames = useRef<string[]>([]);
  const shots = useRef<Set<number>>(new Set());
  const nQ = mode === "pit" ? 2 : 5;

  useEffect(() => {
    const w = window as any;
    setSupport({ speech: Boolean(w.SpeechRecognition || w.webkitSpeechRecognition), tts: "speechSynthesis" in window, cam: Boolean(navigator.mediaDevices?.getUserMedia) });
    return () => {
      wantListen.current = false;
      try { rec.current?.stop(); } catch {}
      stream.current?.getTracks().forEach((t) => t.stop());
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    if (phase !== "present" && phase !== "qa") return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [phase]);

  // ---------- speech to text ----------
  const stopMic = useCallback(() => {
    wantListen.current = false;
    try { rec.current?.stop(); } catch {}
    setListening(false);
    setPartial("");
  }, []);

  function startMic() {
    const w = window as any;
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) return;
    const r = new SR();
    r.lang = lang;
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e: any) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) setBox((b) => (b && !/\s$/.test(b) ? b + " " : b) + t.trim());
        else interim += t;
      }
      setPartial(interim);
    };
    r.onerror = (e: any) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        wantListen.current = false;
        setErr("Microphone access was blocked. Allow it in the browser's address bar, or type instead.");
      }
    };
    r.onend = () => {
      if (wantListen.current) { try { r.start(); } catch {} } else setListening(false);
    };
    rec.current = r;
    wantListen.current = true;
    try { r.start(); setListening(true); setErr(""); } catch {}
  }

  // ---------- camera ----------
  async function toggleCam() {
    if (camOn) {
      stream.current?.getTracks().forEach((t) => t.stop());
      stream.current = null;
      setCamOn(false);
      setCamFeedback(false);
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
      stream.current = s;
      setCamOn(true);
      requestAnimationFrame(() => { if (video.current) { video.current.srcObject = s; video.current.play().catch(() => {}); } });
    } catch {
      setErr("Camera access was blocked. You can practise without it.");
    }
  }

  function grabFrame() {
    const v = video.current;
    if (!v || !v.videoWidth || frames.current.length >= 4) return;
    const c = document.createElement("canvas");
    c.width = 480;
    c.height = Math.round((480 * v.videoHeight) / v.videoWidth);
    c.getContext("2d")?.drawImage(v, 0, 0, c.width, c.height);
    frames.current.push(c.toDataURL("image/jpeg", 0.7).split(",")[1]);
  }

  // ---------- flow ----------
  function say(t: string) {
    if (!voiceOn || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t);
    u.lang = "en-US";
    u.rate = 0.98;
    window.speechSynthesis.speak(u);
  }

  function startPresentation(skip = false) {
    setQa([]); setCur(null); setBox(""); setErr("");
    frames.current = []; shots.current = new Set();
    const t = Date.now();
    setT0(t); setNow(t);
    if (skip) { pres.current = { text: "", sec: 0 }; goQA(""); return; }
    setPhase("present");
  }

  const elapsed = phase === "present" ? (now - t0) / 1000 : 0;
  useEffect(() => {
    if (phase !== "present") return;
    if (camOn && camFeedback) for (const mark of [0.15, 0.5, 0.85]) {
      if (elapsed >= PRES * mark && !shots.current.has(mark)) { shots.current.add(mark); grabFrame(); }
    }
    if (elapsed >= PRES) endPresentation(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsed, phase]);

  function endPresentation(timeUp = false) {
    if (camOn && camFeedback && frames.current.length === 0) grabFrame();
    stopMic();
    const text = (box + (partial ? " " + partial : "")).trim();
    pres.current = { text, sec: Math.min(PRES, Math.round((Date.now() - t0) / 1000)) };
    if (timeUp) setErr("Time. The judges stop the presentation here.");
    goQA(text);
  }

  function goQA(presText: string) {
    setBox(""); setPhase("qa"); setTq(Date.now());
    ask([], presText);
  }

  async function ask(done: Answered[], presText = pres.current.text) {
    setBusy(true); setCur(null);
    try {
      const res = await fetch("/api/sim/question", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode, presentation: presText, qa: done }) });
      const q = (await res.json()) as Q;
      setCur(q); qStart.current = Date.now(); say(q.question);
    } catch {
      setErr("Could not reach the judge. Check your connection.");
    }
    setBusy(false);
  }

  function submitAnswer() {
    if (!cur) return;
    stopMic();
    const item: Answered = { ...cur, answer: (box + (partial ? " " + partial : "")).trim(), sec: Math.round((Date.now() - qStart.current) / 1000) };
    const done = [...qa, item];
    setQa(done); setBox("");
    if (done.length >= nQ) finish(done);
    else ask(done);
  }

  async function finish(done = qa) {
    stopMic();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    let all = done;
    if (cur && box.trim() && !done.some((d) => d.question === cur.question)) all = [...done, { ...cur, answer: box.trim(), sec: Math.round((Date.now() - qStart.current) / 1000) }];
    setPhase("report"); setBusy(true);
    const res = await fetch("/api/sim/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode, presentation: pres.current.text, presSec: pres.current.sec, qa: all, frames: camFeedback ? frames.current : [] }),
    });
    const body = await res.json().catch(() => ({}));
    stream.current?.getTracks().forEach((t) => t.stop());
    if (res.ok && body.id) router.push(`/reports/${body.id}`);
    else { setBusy(false); setPhase("qa"); setErr(body.error || "Could not build the report. Try again."); }
  }

  // ---------- view ----------
  const share = mode === "pit" ? 0.45 : 0.5;
  let dial = { pres: 0, qa: 0, hand: null as number | null, center: mode === "pit" ? "Pit" : "5:00", label: "ready", live: false };
  if (phase === "present") dial = { pres: elapsed / PRES, qa: 0, hand: share * Math.min(1, elapsed / PRES), center: mmss(PRES - elapsed), label: "left to present", live: true };
  if (phase === "qa") dial = { pres: 1, qa: qa.length / nQ, hand: share + (1 - share) * (qa.length / nQ), center: mmss((now - tq) / 1000), label: `question ${Math.min(qa.length + 1, nQ)} of ${nQ}`, live: true };
  if (phase === "report") dial = { pres: 1, qa: 1, hand: null, center: "Done", label: "scoring your session", live: false };
  const phaseLabel = { idle: "Ready", present: "Presenting", qa: "Judges' questions", report: "Scoring" }[phase];

  return (
    <>
      <div className="head">
        <div>
          <h1>Judging simulation</h1>
          <p className="sub">Choose a format, then present as you would to a real panel. The AI judge uses your portfolio and what you say to decide what to ask.</p>
        </div>
        <span className={`pill${phase === "present" || phase === "qa" ? " live" : ""}`}>{phaseLabel}</span>
      </div>
      <div className="mode" role="radiogroup" aria-label="Interview format">
        {([["structured", "Structured interview", "Up to 5:00 uninterrupted presentation, then open questions from the panel."], ["pit", "Pit interview", "Short visit at your pit: optional presentation, then two focused questions."]] as const).map(([v, t, d]) => (
          <label key={v}><input type="radio" name="mode" value={v} checked={mode === v} disabled={phase !== "idle"} onChange={() => setMode(v)} /><b>{t}</b><small>{d}</small></label>
        ))}
      </div>
      <div className="stage mt">
        <div className="grid">
          <div className="panel" style={{ padding: 12 }}>
            <Dial share={share} {...dial} presLabel={mode === "pit" ? "Presentation (optional)" : "Presentation 5:00"} qaLabel={mode === "pit" ? "2 questions" : "Judges' questions"} />
          </div>
          {support.cam && (
            <div className="panel grid">
              <div className="row between"><b>Camera</b><button className="btn sm" type="button" onClick={toggleCam} disabled={phase === "report"}>{camOn ? "Turn off" : "Turn on"}</button></div>
              {camOn && <div className="cam"><video ref={video} muted playsInline /></div>}
              <label className="check"><input type="checkbox" checked={camFeedback} disabled={!camOn || phase !== "idle"} onChange={(e) => setCamFeedback(e.target.checked)} />Send 3 still frames to the AI for delivery feedback (posture, facing the judges). Frames are not stored.</label>
              <p className="note">Nothing is recorded or uploaded unless you tick the box above.</p>
            </div>
          )}
        </div>
        <div className="panel judge">
          <div className="row between">
            <h3>{phase === "qa" ? "Answer the judge" : "Your presentation"}</h3>
            <div className="row">
              {support.speech && <select aria-label="Speech language" value={lang} onChange={(e) => setLang(e.target.value)} disabled={listening} style={{ width: "auto", minHeight: 36, padding: "6px 10px" }}>{LANGS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>}
              {support.tts && <label className="check" style={{ alignItems: "center" }}><input type="checkbox" checked={voiceOn} onChange={(e) => setVoiceOn(e.target.checked)} />Judge speaks</label>}
            </div>
          </div>
          <div className="qcard" aria-live="polite">
            {phase === "idle" && <p className="note">{mode === "pit" ? "The judges arrive at your pit. Present briefly if you have a presentation, or skip straight to questions." : "Press Start when your team is in position. The clock starts at 5:00."}</p>}
            {phase === "present" && <p className="note">Present without interruption. Judges stop you at 0:00.</p>}
            {phase === "qa" && (busy ? <p className="note">The judge is choosing the next question…</p> : cur && (<><p className="note">{cur.award} · question {qa.length + 1} of {nQ}{cur.focus ? ` · ${cur.focus}` : ""}</p><p className="q">{cur.question}</p></>))}
            {phase === "report" && <p className="note">The panel is scoring your session…</p>}
          </div>
          <textarea rows={7} value={box} onChange={(e) => setBox(e.target.value)} disabled={phase === "idle" || phase === "report"} placeholder="Speak with the mic, or type what you say. Everything here is analysed for your report." />
          <p className="partial">{partial}</p>
          <div className="row">
            {phase === "idle" && (<>
              <button className="btn pri" type="button" onClick={() => startPresentation()}>Start presentation</button>
              {mode === "pit" && <button className="btn" type="button" onClick={() => startPresentation(true)}>Skip to questions</button>}
            </>)}
            {(phase === "present" || (phase === "qa" && !busy)) && support.speech && (
              <button className={`btn${listening ? " rec" : ""}`} type="button" onClick={() => (listening ? stopMic() : startMic())}>{listening ? "Stop mic" : "Speak"}</button>
            )}
            {phase === "present" && <button className="btn pri" type="button" onClick={() => endPresentation()}>Finish presentation</button>}
            {phase === "qa" && !busy && cur && (<>
              <button className="btn pri" type="button" onClick={submitAnswer}>{qa.length + 1 >= nQ ? "Submit and finish" : "Submit answer"}</button>
              {support.tts && <button className="btn" type="button" onClick={() => say(cur.question)}>Repeat question</button>}
              <button className="btn ghost" type="button" onClick={() => finish()}>End session</button>
            </>)}
          </div>
          {err && <p className="err" role="alert">{err}</p>}
          {!support.speech && <p className="note">Voice input works in Chrome and Edge. In this browser, type your answers.</p>}
          {phase === "idle" && !hasPortfolio && <p className="note">Tip: <a href="/portfolio">upload your portfolio</a> first so the judge can ask about your own work.</p>}
        </div>
      </div>
    </>
  );
}
