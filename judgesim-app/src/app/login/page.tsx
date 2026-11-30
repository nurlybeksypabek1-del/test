import { PublicHeader } from "@/components/PublicHeader";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const next = sp.next && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/dashboard";
  return (
    <>
      <PublicHeader />
      <main className="wrap">
        <LoginForm initialMode={sp.mode === "signup" ? "signup" : "signin"} next={next} error={sp.error} />
      </main>
    </>
  );
}
