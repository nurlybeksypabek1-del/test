import { requireTeam } from "@/lib/session";
import { clearChat } from "@/app/actions";
import { Chat } from "./Chat";

export const metadata = { title: "Assistant" };

export default async function AssistantPage() {
  const s = await requireTeam("/assistant");
  const { data } = await s.sb.from("chat_messages").select("role, content").eq("owner_id", s.user.id).order("created_at", { ascending: false }).limit(40);
  const history = ((data ?? []) as { role: "user" | "assistant"; content: string }[]).reverse();
  return (
    <>
      <div className="head">
        <div><h1>Judging assistant</h1><p className="sub">Ask anything about FTC judging. Answers take your portfolio review and your latest session into account. The conversation is private to your team.</p></div>
        <form action={clearChat}><button className="btn" type="submit">New conversation</button></form>
      </div>
      <Chat initial={history} />
    </>
  );
}
