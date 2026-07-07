import Link from "next/link";
import {
  AI_DISCLOSURE,
  BRAND_NAME,
  SUPPORT_EMAIL,
} from "@config/brand";
import { LogoWordmark } from "@/components/logo";

export default function MarketingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-screen flex-col bg-carbon">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-carbon/90 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4">
          <Link href="/">
            <LogoWordmark />
          </Link>
          <nav className="flex items-center gap-1 text-sm font-semibold">
            <Link
              href="/#how-it-works"
              className="hidden rounded-lg px-3 py-2 text-secondary transition hover:text-primary sm:block"
            >
              How it works
            </Link>
            <Link
              href="/pricing"
              className="rounded-lg px-3 py-2 text-secondary transition hover:text-primary"
            >
              Pricing
            </Link>
            <Link
              href="/login"
              className="rounded-lg px-3 py-2 text-secondary transition hover:text-primary"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="ml-1 rounded-lg bg-accent px-4 py-2 font-bold text-white transition hover:brightness-110"
            >
              Get started
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-white/10">
        <div className="mx-auto w-full max-w-6xl px-4 py-10">
          <div className="flex flex-wrap items-start justify-between gap-8">
            <div className="max-w-sm">
              <LogoWordmark />
              <p className="mt-3 text-sm text-secondary">
                Cinematic walkaround videos for cars for sale. Built for
                Australian dealers.
              </p>
            </div>
            <div className="flex gap-12 text-sm">
              <div>
                <p className="font-bold text-primary">Product</p>
                <ul className="mt-2 space-y-2 text-secondary">
                  <li>
                    <Link href="/#how-it-works" className="hover:text-primary">
                      How it works
                    </Link>
                  </li>
                  <li>
                    <Link href="/pricing" className="hover:text-primary">
                      Pricing
                    </Link>
                  </li>
                  <li>
                    <Link href="/#faq" className="hover:text-primary">
                      FAQ
                    </Link>
                  </li>
                </ul>
              </div>
              <div>
                <p className="font-bold text-primary">Company</p>
                <ul className="mt-2 space-y-2 text-secondary">
                  <li>
                    <Link href="/terms" className="hover:text-primary">
                      Terms of service
                    </Link>
                  </li>
                  <li>
                    <Link href="/privacy" className="hover:text-primary">
                      Privacy policy
                    </Link>
                  </li>
                  <li>
                    <a
                      href={`mailto:${SUPPORT_EMAIL}`}
                      className="hover:text-primary"
                    >
                      {SUPPORT_EMAIL}
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>
          <div className="mt-8 border-t border-white/10 pt-6 text-xs text-secondary">
            <p>{AI_DISCLOSURE}</p>
            <p className="mt-2">
              (c) {new Date().getFullYear()} {BRAND_NAME}. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
