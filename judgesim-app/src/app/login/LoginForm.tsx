"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function LoginForm({ initialMode, next, error }: { initialMode: "signin" | "signup"; next: string; error?: string }) {
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>(error ? { err: "That sign-in link has expired. Please try again." } : {});
  const router = useRouter();

  const redirectTo = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(mode === "signup" ? "/onboarding" : next)}`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg({});
    const sb = createClient();
    if (mode === "signup") {
      const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: redirectTo() } });
      if (error) setMsg({ err: error.message });
      else if (data.session) router.push("/onboarding");
      else setMsg({ ok: "Check your email and open the confirmation link to finish creating your team space." });
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) setMsg({ err: "Email or password is incorrect." });
      else {
        router.push(next);
        router.refresh();
      }
    }
    setBusy(false);
  }

  async function magic() {
    if (!email) return setMsg({ err: "Enter your email first." });
    setBusy(true);
    const { error } = await createClient().auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo() } });
    setMsg(error ? { err: error.message } : { ok: "We sent a sign-in link to your email." });
    setBusy(false);
  }

  return (
    <div className="auth">
      <h1 style={{ fontSize: 36 }}>{mode === "signup" ? "Create your team space" : "Welcome back"}</h1>
      <p className="muted">{mode === "signup" ? "One account per team. Your materials stay private to your team." : "Sign in to continue your preparation."}</p>
      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={mode === "signin"} className={mode === "signin" ? "on" : ""} onClick={() => setMode("signin")}>Sign in</button>
        <button type="button" role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "on" : ""} onClick={() => setMode("signup")}>Register</button>
      </div>
      <form className="panel grid" onSubmit={submit}>
        <div><label htmlFor="email">Team email</label><input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><label htmlFor="pw">Password</label><input id="pw" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <button className="btn pri" type="submit" disabled={busy}>{busy ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}</button>
        {mode === "signin" && <button className="btn ghost" type="button" onClick={magic} disabled={busy}>Email me a sign-in link instead</button>}
        {msg.err && <p className="err" role="alert">{msg.err}</p>}
        {msg.ok && <p className="okmsg" role="status">{msg.ok}</p>}
      </form>
      <p className="note">Experts and judges use the same sign-in. Your account is linked to your expert profile after verification.</p>
    </div>
  );
}
