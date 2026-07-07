import {
  AI_DISCLOSURE,
  BRAND_COLORS,
  BRAND_NAME,
  SUPPORT_EMAIL,
} from "@config/brand";

function shell(title: string, bodyHtml: string) {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:${BRAND_COLORS.carbon};font-family:Arial,Helvetica,sans-serif;color:${BRAND_COLORS.textPrimary};">
    <div style="max-width:560px;margin:0 auto;padding:32px 24px;">
      <div style="font-size:24px;font-weight:800;letter-spacing:2px;color:${BRAND_COLORS.textPrimary};">
        LAP<span style="color:${BRAND_COLORS.accent};">SHOT</span>
      </div>
      <div style="background:${BRAND_COLORS.surface};border-radius:12px;padding:24px;margin-top:20px;">
        <h1 style="font-size:20px;margin:0 0 12px;color:${BRAND_COLORS.textPrimary};">${title}</h1>
        ${bodyHtml}
      </div>
      <p style="color:${BRAND_COLORS.textSecondary};font-size:12px;margin-top:20px;">
        ${AI_DISCLOSURE}<br/>
        Questions? Email <a href="mailto:${SUPPORT_EMAIL}" style="color:${BRAND_COLORS.accent};">${SUPPORT_EMAIL}</a>
      </p>
    </div>
  </body>
</html>`;
}

const p = (text: string) =>
  `<p style="color:${BRAND_COLORS.textSecondary};font-size:14px;line-height:1.6;margin:0 0 12px;">${text}</p>`;

const button = (href: string, label: string) =>
  `<a href="${href}" style="display:inline-block;background:${BRAND_COLORS.accent};color:#fff;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:8px;margin-top:8px;">${label}</a>`;

export function welcomeEmail(name: string | null, appUrl: string) {
  return {
    subject: `Welcome to ${BRAND_NAME}`,
    html: shell(
      `Welcome to ${BRAND_NAME}${name ? `, ${name}` : ""}`,
      p(
        "You are set up. Upload 6 to 12 photos of a car and we will turn them into a cinematic walkaround video for your listing and socials."
      ) +
        p(
          "Tip: shoot front three quarter, side, rear three quarter, front, rear and wheels. Good light, full car in frame."
        ) +
        button(`${appUrl}/app/new`, "Make your first video")
    ),
  };
}

export function renderCompleteEmail(appUrl: string) {
  return {
    subject: "Your video is ready",
    html: shell(
      "Your video is ready",
      p(
        "The render is done. Download it from your dashboard and drop it straight into your listing or socials."
      ) + button(`${appUrl}/app`, "View and download")
    ),
  };
}

export function paymentFailedEmail(appUrl: string) {
  return {
    subject: `${BRAND_NAME} payment failed`,
    html: shell(
      "We could not take your payment",
      p(
        "Your latest subscription payment did not go through. Update your card to keep making videos without interruption."
      ) + button(`${appUrl}/app/billing`, "Update payment details")
    ),
  };
}
