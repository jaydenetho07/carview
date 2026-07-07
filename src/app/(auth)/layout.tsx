import Link from "next/link";
import { LogoWordmark } from "@/components/logo";

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-carbon px-4 py-12">
      <Link href="/" className="mb-8">
        <LogoWordmark />
      </Link>
      <div className="w-full max-w-md rounded-2xl bg-surface p-8 shadow-2xl">
        {children}
      </div>
    </div>
  );
}
