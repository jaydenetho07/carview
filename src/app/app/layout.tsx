import Link from "next/link";
import { redirect } from "next/navigation";
import { SidebarNav } from "@/components/app/sidebar-nav";
import { LogoWordmark } from "@/components/logo";
import { ensureProfile } from "@/lib/profile";
import { getUsageSummary } from "@/lib/quota";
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

  const [{ data: profile }, usage] = await Promise.all([
    supabase
      .from("profiles")
      .select("name, is_admin")
      .eq("id", user.id)
      .maybeSingle(),
    getUsageSummary(user.id),
  ]);
  const isAdmin = Boolean(profile?.is_admin);
  const displayName = profile?.name || user.email?.split("@")[0] || "Account";
  const initial = displayName.charAt(0).toUpperCase();
  const quotaPct =
    usage.unlimited || usage.quota === 0
      ? 100
      : Math.round(((usage.quota - usage.used) / usage.quota) * 100);

  return (
    <div className="min-h-screen bg-carbon">
      {/* ---------- Sidebar (md and up) ---------- */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-line bg-carbon-deep md:flex">
        <div className="px-5 pb-2 pt-5">
          <Link href="/app">
            <LogoWordmark />
          </Link>
        </div>

        <p className="px-5 pb-2 pt-4 text-[10px] font-bold uppercase tracking-[0.25em] text-secondary/50">
          Workspace
        </p>
        <div className="flex-1 overflow-y-auto px-3">
          <SidebarNav isAdmin={isAdmin} />
        </div>

        <div className="px-3 pb-4">
          {/* Quota card */}
          <div className="rounded-xl border border-accent/40 bg-accent/5 px-4 py-3">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-secondary">
                <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5 text-accent" aria-hidden="true">
                  <path d="M13 3 5 13.5h5L10.5 21 19 10.5h-5L13 3Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                </svg>
                Videos
              </p>
              <p className="font-display text-lg leading-none text-accent">
                {usage.unlimited ? "∞" : usage.remaining}
              </p>
            </div>
            <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-accent"
                style={{ width: `${quotaPct}%` }}
              />
            </div>
            {!usage.unlimited && (
              <p className="mt-1.5 text-[10px] text-secondary/70">
                {usage.quota === 0
                  ? "No active plan"
                  : `${usage.remaining} of ${usage.quota} left this period`}
              </p>
            )}
          </div>

          {/* User block */}
          <div className="mt-3 flex items-center gap-3 border-t border-line px-1 pt-3.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-white">
              {initial}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-primary">
                {displayName}
              </span>
              <span className="block truncate text-xs text-secondary">
                {isAdmin ? "Admin" : user.email}
              </span>
            </span>
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                title="Sign out"
                className="rounded-lg p-2 text-secondary transition hover:bg-white/5 hover:text-primary"
              >
                <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
                  <path d="M14 4h4a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 18 20h-4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                  <path d="M10 8 6 12l4 4M6 12h10" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* ---------- Mobile top bar ---------- */}
      <header className="sticky top-0 z-40 border-b border-line bg-carbon/90 backdrop-blur md:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Link href="/app">
            <LogoWordmark />
          </Link>
          <nav className="flex items-center gap-1 text-xs font-semibold">
            <Link href="/app" className="rounded-lg px-2 py-2 text-secondary">
              Dashboard
            </Link>
            <Link href="/app/lead-finder" className="rounded-lg px-2 py-2 text-secondary">
              Leads
            </Link>
            <Link href="/app/new" className="rounded-lg px-2 py-2 text-secondary">
              New
            </Link>
            <Link href="/app/billing" className="rounded-lg px-2 py-2 text-secondary">
              Billing
            </Link>
            {isAdmin && (
              <Link href="/app/admin" className="rounded-lg px-2 py-2 font-bold text-accent">
                Admin
              </Link>
            )}
            <form action="/auth/signout" method="post">
              <button type="submit" className="rounded-lg border border-white/15 px-2.5 py-1.5 text-secondary">
                Sign out
              </button>
            </form>
          </nav>
        </div>
      </header>

      {/* ---------- Content ---------- */}
      <main className="md:pl-60">
        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8">
          {children}
        </div>
      </main>
    </div>
  );
}
