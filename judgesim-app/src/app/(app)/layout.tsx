import { AppShell } from "@/components/AppShell";
import { requireTeam } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function TeamLayout({ children }: { children: React.ReactNode }) {
  const s = await requireTeam();
  return <AppShell label={`${s.team.name} · #${s.team.ftc_number}`}>{children}</AppShell>;
}
