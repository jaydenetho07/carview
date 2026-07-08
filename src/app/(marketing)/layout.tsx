import Link from "next/link";
import {
  AI_DISCLOSURE,
  BRAND_DOMAIN,
  BRAND_NAME,
  SUPPORT_EMAIL,
} from "@config/brand";
import { LogoWordmark } from "@/components/logo";

const NAV_LINKS = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#example", label: "Example" },
  { href: "/pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
];

export default function MarketingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-screen flex-col bg-carbon">
      <header className="fixed inset-x-0 top-0 z-50 border-b border-line bg-carbon/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4">
          <Link href="/" aria-label={`${BRAND_NAME} home`}>
            <LogoWordmark />
          </Link>
          <nav className="hidden items-center gap-1 text-sm font-semibold md:flex">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-lg px-3 py-2 text-secondary transition hover:text-primary"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Link
              href="/login"
              className="rounded-lg px-3 py-2 text-secondary transition hover:text-primary"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="btn-glow rounded-full bg-accent px-5 py-2.5 font-bold text-white"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      {/* Spacer for the fixed header */}
      <div className="h-16" />

      <main className="flex-1">{children}</main>

      <footer className="border-t border-line bg-carbon-deep">
        <div className="mx-auto w-full max-w-6xl px-4 py-14">
          <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
            <div>
              <LogoWordmark />
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-secondary">
                Upload the photos. Get the walkaround. Sell the car. Built for
                Australian dealers.
              </p>
              <p className="mt-6 max-w-sm text-xs leading-relaxed text-secondary/70">
                {AI_DISCLOSURE}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-secondary/60">
                Product
              </p>
              <ul className="mt-4 space-y-3 text-sm text-secondary">
                {NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="transition hover:text-primary">
                      {link.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href="/signup" className="transition hover:text-primary">
                    Get started
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-secondary/60">
                Company
              </p>
              <ul className="mt-4 space-y-3 text-sm text-secondary">
                <li>
                  <Link href="/terms" className="transition hover:text-primary">
                    Terms of service
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="transition hover:text-primary">
                    Privacy policy
                  </Link>
                </li>
                <li>
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="transition hover:text-primary"
                  >
                    Support
                  </a>
                  <p className="mt-0.5 text-xs text-secondary/60">{SUPPORT_EMAIL}</p>
                </li>
              </ul>
            </div>
          </div>
        </div>
        <div className="border-t border-line">
          <p className="mx-auto w-full max-w-6xl px-4 py-5 text-center text-xs text-secondary/60">
            © {new Date().getFullYear()} {BRAND_NAME} · {BRAND_DOMAIN}
          </p>
        </div>
      </footer>
    </div>
  );
}
