import { sendContact } from "@/app/actions";

export function ContactForm({ kind, ok, error, title, intro, withLinks }: { kind: string; ok?: boolean; error?: boolean; title: string; intro?: string; withLinks?: boolean }) {
  return (
    <form className="panel grid" action={sendContact} id="apply">
      <h3>{title}</h3>
      {intro && <p className="muted small">{intro}</p>}
      <input type="hidden" name="kind" value={kind} />
      <div style={{ position: "absolute", left: -9999 }} aria-hidden="true"><label htmlFor={`w-${kind}`}>Website</label><input id={`w-${kind}`} type="text" name="website" tabIndex={-1} autoComplete="off" /></div>
      <div className="grid g2">
        <div><label htmlFor={`n-${kind}`}>Name</label><input id={`n-${kind}`} type="text" name="name" required maxLength={120} /></div>
        <div><label htmlFor={`e-${kind}`}>Email</label><input id={`e-${kind}`} type="email" name="email" required maxLength={200} /></div>
      </div>
      {withLinks && <div><label htmlFor={`l-${kind}`}>Links (team, LinkedIn, awards page)</label><input id={`l-${kind}`} type="text" name="links" maxLength={1000} /></div>}
      <div><label htmlFor={`m-${kind}`}>Message</label><textarea id={`m-${kind}`} name="message" rows={5} required minLength={5} maxLength={5000} /></div>
      <button className="btn pri" type="submit" style={{ justifySelf: "start" }}>Send</button>
      {ok && <p className="okmsg" role="status">Thank you. We received your message and will reply by email.</p>}
      {error && <p className="err" role="alert">Please fill in your name, a valid email and a message.</p>}
    </form>
  );
}
