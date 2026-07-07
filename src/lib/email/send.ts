import { BRAND_DOMAIN, BRAND_NAME } from "@config/brand";

interface SendEmailArgs {
  to: string;
  subject: string;
  html: string;
}

/**
 * Env-gated email. With RESEND_API_KEY set, sends via Resend.
 * Without it (local dev), logs the email to the server console so the
 * full flow is observable with zero external keys.
 */
export async function sendEmail({ to, subject, html }: SendEmailArgs) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? `${BRAND_NAME} <no-reply@${BRAND_DOMAIN}>`;

  if (!apiKey) {
    console.log(
      `[email:dev] to=${to} subject="${subject}"\n${html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()}`
    );
    return { ok: true, dev: true };
  }

  const { Resend } = await import("resend");
  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({ from, to, subject, html });
  if (error) {
    console.error("[email] send failed:", error.message);
    return { ok: false, dev: false };
  }
  return { ok: true, dev: false };
}
