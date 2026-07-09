/**
 * Extracts likely car-photo URLs from a listing page's HTML. No DOM parser
 * dependency: regex over the raw markup, which is robust enough for the
 * meta/JSON-LD/gallery patterns car marketplaces use. Ordered by how
 * reliably the source represents the vehicle gallery.
 */

const JUNK_PATTERNS =
  /(sprite|logo|icon|favicon|avatar|placeholder|blank|spacer|pixel|badge|watermark|1x1|loading|thumb-?nail-?default)/i;

function absolutise(src: string, base: string): string | null {
  try {
    return new URL(src, base).toString();
  } catch {
    return null;
  }
}

function isLikelyPhoto(url: string): boolean {
  if (url.startsWith("data:")) return false;
  if (/\.svg(\?|$)/i.test(url)) return false;
  if (JUNK_PATTERNS.test(url)) return false;
  return true;
}

/**
 * Largest candidate from a srcset value (last entry is usually widest).
 * Tokenises on whitespace rather than commas so URLs that contain commas
 * (e.g. Cloudinary transforms like /c_scale,w_800/) are not corrupted;
 * descriptors like "2x" or "800w" are dropped.
 */
function fromSrcset(srcset: string): string | null {
  const urls = srcset
    .split(/\s+/)
    .map((t) => t.replace(/^,+|,+$/g, "").trim())
    .filter((t) => t.includes("/") && !/^[\d.]+[wxh]$/i.test(t));
  return urls.length ? urls[urls.length - 1] : null;
}

export function extractImageUrls(html: string, baseUrl: string): string[] {
  const found: string[] = [];
  const push = (raw: string | null | undefined) => {
    if (!raw) return;
    const abs = absolutise(raw.replace(/&amp;/g, "&").trim(), baseUrl);
    if (abs && isLikelyPhoto(abs)) found.push(abs);
  };

  // 1. JSON-LD structured data (schema.org Vehicle/Product/Car).
  const ldBlocks = html.matchAll(
    /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  );
  for (const block of ldBlocks) {
    try {
      const collectImages = (node: unknown): void => {
        if (!node) return;
        if (typeof node === "string") {
          if (/^https?:\/\//.test(node)) push(node);
          return;
        }
        if (Array.isArray(node)) {
          node.forEach(collectImages);
          return;
        }
        if (typeof node === "object") {
          const obj = node as Record<string, unknown>;
          if ("image" in obj) collectImages(obj.image);
          if ("url" in obj && "contentUrl" in obj === false && "@type" in obj &&
            String(obj["@type"]).toLowerCase().includes("image")) {
            collectImages(obj.url);
          }
          if ("contentUrl" in obj) collectImages(obj.contentUrl);
          // Recurse into nested graphs.
          if ("@graph" in obj) collectImages(obj["@graph"]);
        }
      };
      collectImages(JSON.parse(block[1].trim()));
    } catch {
      // Malformed JSON-LD, skip.
    }
  }

  // 2. Open Graph / Twitter card hero images. Attribute order varies, so
  // match each <meta> tag then read property/name and content independently.
  for (const tag of html.matchAll(/<meta\b[^>]*>/gi)) {
    const el = tag[0];
    const key = el.match(/\b(?:property|name)=["']([^"']+)["']/i)?.[1]?.toLowerCase();
    if (key !== "og:image" && key !== "og:image:secure_url" && key !== "twitter:image") {
      continue;
    }
    push(el.match(/\bcontent=["']([^"']+)["']/i)?.[1]);
  }

  // 3. Gallery <img> tags: src, data-src, and srcset (widest).
  for (const tag of html.matchAll(/<img\b[^>]*>/gi)) {
    const el = tag[0];
    const srcset = el.match(/\bsrcset=["']([^"']+)["']/i);
    if (srcset) push(fromSrcset(srcset[1]));
    const dataSrc = el.match(/\bdata-src=["']([^"']+)["']/i);
    if (dataSrc) push(dataSrc[1]);
    const src = el.match(/\bsrc=["']([^"']+)["']/i);
    if (src) push(src[1]);
  }

  // Dedupe, preserving discovery order (JSON-LD first, then og, then gallery).
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const url of found) {
    if (seen.has(url)) continue;
    seen.add(url);
    unique.push(url);
  }
  return unique;
}
