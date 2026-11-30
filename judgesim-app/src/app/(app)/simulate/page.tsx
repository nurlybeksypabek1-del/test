import { requireTeam } from "@/lib/session";
import { Simulator } from "./Simulator";

export const metadata = { title: "Simulation" };

export default async function SimulatePage() {
  const s = await requireTeam("/simulate");
  const { count } = await s.sb.from("portfolios").select("id", { count: "exact", head: true }).eq("owner_id", s.user.id);
  return <Simulator hasPortfolio={(count ?? 0) > 0} />;
}
