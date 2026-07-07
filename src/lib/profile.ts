import type { User } from "@supabase/supabase-js";
import { welcomeEmail } from "@/lib/email/templates";
import { sendEmail } from "@/lib/email/send";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Creates the profile row on first login and sends the welcome email.
 * Idempotent: subsequent calls are a cheap select.
 */
export async function ensureProfile(user: User) {
  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();
  if (existing) return;

  const name =
    (user.user_metadata?.name as string | undefined) ??
    (user.user_metadata?.full_name as string | undefined) ??
    null;

  const { error } = await admin.from("profiles").insert({
    id: user.id,
    email: user.email ?? "",
    name,
  });
  if (error) {
    // A concurrent request may have inserted it first; that is fine.
    if (!error.message.includes("duplicate")) {
      console.error("[profile] create failed:", error.message);
    }
    return;
  }

  if (user.email) {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
    await sendEmail({ to: user.email, ...welcomeEmail(name, siteUrl) });
  }
}
