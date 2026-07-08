import Link from "next/link";
import { redirect } from "next/navigation";
import { LogoWordmark } from "@/components/logo";
import { ensureProfile } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  await ensureProfile(user);

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .maybeSingle();
  const isAdmin = Boolean(profile?.is_admin);

  return (
    <div className="flex min-h-screen flex-col bg-carbon">
      <header className="border-b border-white/10">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4">
          <Link href="/app">
            <LogoWordmark />
          </Link>
          <nav className="flex items-center gap-1 text-sm font-semibold">
            <Link
              href="/app"
              className="rounded-lg px-3 py-2 text-secondary transition hover:text-primary"
            >
              Dashboard
            </Link>
            <Link
              href="/app/new"
              className="rounded-lg px-3 py-2 text-secondary transition hover:text-primary"
            >
              New video
            </Link>
            <Link
              href="/app/billing"
              className="rounded-lg px-3 py-2 text-secondary transition hover:text-primary"
            >
              Billing
            </Link>
            {isAdmin && (
              <Link
                href="/app/admin"
                className="rounded-lg px-3 py-2 font-bold text-accent transition hover:brightness-110"
              >
                Admin
              </Link>
            )}
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="ml-2 rounded-lg border border-white/15 px-3 py-2 text-secondary transition hover:text-primary"
              >
                Sign out
              </button>
            </form>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {children}
      </main>
    </div>
  );
}
