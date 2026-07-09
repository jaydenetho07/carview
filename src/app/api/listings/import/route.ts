import { NextResponse } from "next/server";
import { z } from "zod";
import { getListingProvider } from "@/lib/listings";
import { readCapped, safeFetch } from "@/lib/listings/safe-fetch";
import { isPublicHttpUrl } from "@/lib/listings/url-guard";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_PHOTOS = 12;
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const EXT_BY_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const bodySchema = z.object({
  url: z.string().trim().url().max(2000),
});

/**
 * Imports the photo gallery from a car listing URL into the user's uploads
 * bucket as originals, ready for the blur review step. Every fetched URL —
 * the listing page and each image — is SSRF-guarded, and images are stored
 * under the user's own prefix so RLS applies.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid listing URL" }, { status: 400 });
  }
  const { url } = parsed.data;
  if (!isPublicHttpUrl(url)) {
    return NextResponse.json(
      { error: "That URL cannot be imported." },
      { status: 400 }
    );
  }

  const provider = getListingProvider();
  let candidates: string[];
  try {
    const result = await provider.importListing(url);
    candidates = result.photoUrls.filter(isPublicHttpUrl);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[listings] import failed:", message);
    // Big marketplaces (carsales, Gumtree) block bots at the edge, usually
    // with a 401/403. Say so plainly rather than a generic read error.
    const blocked = /\b(401|403|429)\b/.test(message);
    return NextResponse.json(
      {
        error: blocked
          ? "This site blocks automatic import (carsales and Gumtree do). Use the dealer's own listing page, or upload the photos."
          : "Could not read that listing. Try the dealer's own page, or upload the photos.",
      },
      { status: 502 }
    );
  }

  if (candidates.length === 0) {
    return NextResponse.json(
      { error: "No car photos were found on that page." },
      { status: 404 }
    );
  }

  const batchId = crypto.randomUUID();
  const photos: { path: string; previewUrl: string }[] = [];

  for (const imageUrl of candidates) {
    if (photos.length >= MAX_PHOTOS) break;
    try {
      const { res: imgRes } = await safeFetch(imageUrl, {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; Lapshot/1.0)" },
      });
      if (!imgRes.ok) {
        await imgRes.body?.cancel();
        continue;
      }
      const type = (imgRes.headers.get("content-type") ?? "").split(";")[0].trim();
      const ext = EXT_BY_TYPE[type];
      if (!ext) {
        await imgRes.body?.cancel();
        continue;
      }

      const buffer = await readCapped(imgRes, MAX_IMAGE_BYTES);
      if (buffer.byteLength < 2048) continue;

      const path = `${user.id}/${batchId}/original/${String(photos.length + 1).padStart(2, "0")}.${ext}`;
      const { error: upError } = await supabase.storage
        .from("uploads")
        .upload(path, buffer, { contentType: type, upsert: true });
      if (upError) continue;

      // Preview from the stored copy (signed), not the remote URL: hotlink-
      // protected marketplace CDNs block off-domain <img> loads in the browser.
      const { data: signed } = await supabase.storage
        .from("uploads")
        .createSignedUrl(path, 60 * 60);

      photos.push({ path, previewUrl: signed?.signedUrl ?? imageUrl });
    } catch {
      // Skip images that fail to fetch, exceed the size cap, or fail to store.
    }
  }

  if (photos.length === 0) {
    return NextResponse.json(
      { error: "Found photos but none could be imported. Try uploading them." },
      { status: 502 }
    );
  }

  return NextResponse.json({ photos });
}
