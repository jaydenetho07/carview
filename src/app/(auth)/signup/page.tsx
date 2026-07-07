"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmSent, setConfirmSent] = useState(false);

  async function signUp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name },
        emailRedirectTo: `${location.origin}/auth/callback?next=/app`,
      },
    });
    if (error) {
      setError(error.message);
      setBusy(false);
      return;
    }
    if (data.session) {
      router.push("/app");
      router.refresh();
      return;
    }
    setConfirmSent(true);
    setBusy(false);
  }

  async function signInWithGoogle() {
    setBusy(true);
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${location.origin}/auth/callback?next=/app`,
      },
    });
  }

  if (confirmSent) {
    return (
      <div>
        <h1 className="text-3xl text-primary">Check your email</h1>
        <p className="mt-3 text-sm leading-relaxed text-secondary">
          We sent a confirmation link to <strong className="text-primary">{email}</strong>.
          Click it to activate your account, then sign in.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-block font-semibold text-accent"
        >
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-3xl text-primary">Create your account</h1>
      <p className="mt-2 text-sm text-secondary">
        Cinematic videos for every car on your lot.
      </p>

      <form onSubmit={signUp} className="mt-6 space-y-4">
        <label className="block">
          <span className="text-sm font-medium text-secondary">Name</span>
          <input
            type="text"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-lg border border-white/10 bg-carbon px-3 py-2.5 text-primary outline-none focus:border-accent"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-secondary">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-white/10 bg-carbon px-3 py-2.5 text-primary outline-none focus:border-accent"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-secondary">Password</span>
          <input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-white/10 bg-carbon px-3 py-2.5 text-primary outline-none focus:border-accent"
          />
        </label>

        {error && <p className="text-sm text-accent">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-accent px-4 py-3 font-bold text-white transition hover:brightness-110 disabled:opacity-60"
        >
          {busy ? "Creating account..." : "Create account"}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs text-secondary">
        <span className="h-px flex-1 bg-white/10" />
        or
        <span className="h-px flex-1 bg-white/10" />
      </div>

      <button
        onClick={signInWithGoogle}
        disabled={busy}
        className="w-full rounded-lg border border-white/15 bg-carbon px-4 py-3 font-semibold text-primary transition hover:border-white/30 disabled:opacity-60"
      >
        Continue with Google
      </button>

      <p className="mt-6 text-center text-sm text-secondary">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-accent">
          Sign in
        </Link>
      </p>
    </div>
  );
}
