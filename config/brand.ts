/**
 * Single source of truth for the brand. Every piece of copy, meta tag,
 * email and legal page must read from here or from env so the name can
 * be swapped in one place.
 */

export const BRAND_NAME = "Lapshot";

export const BRAND_DOMAIN =
  process.env.NEXT_PUBLIC_BRAND_DOMAIN ?? "lapshot.ai";

export const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? `support@${BRAND_DOMAIN}`;

export const BRAND_URL = `https://${BRAND_DOMAIN}`;

export const BRAND_TAGLINE =
  "Upload photos of the car. Get a cinematic walkaround video for your listing and socials in minutes.";

export const AI_DISCLOSURE =
  "Videos are AI-generated renders created from photos of the actual vehicle.";

/** Brand kit colours. Tailwind theme tokens in globals.css mirror these. */
export const BRAND_COLORS = {
  carbon: "#0D0F12",
  surface: "#1A1E24",
  accent: "#FF5C1A",
  textPrimary: "#FFFFFF",
  textSecondary: "#B9C0C8",
} as const;
