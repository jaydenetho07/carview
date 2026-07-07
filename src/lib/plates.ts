import sharp from "sharp";
import type { BlurBox } from "@/lib/blur";

/**
 * Automated plate detection via Plate Recognizer, env-gated on PLATE_API_KEY.
 * Returns normalised boxes (0..1). Without a key this returns [] and the
 * review step still lets the user draw boxes manually — the review step is
 * mandatory either way.
 */
export function plateDetectionEnabled() {
  return Boolean(process.env.PLATE_API_KEY);
}

export async function detectPlates(image: Buffer): Promise<BlurBox[]> {
  const apiKey = process.env.PLATE_API_KEY;
  if (!apiKey) return [];

  const meta = await sharp(image).rotate().metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  if (!width || !height) return [];

  const form = new FormData();
  form.append(
    "upload",
    new Blob([new Uint8Array(image)], { type: "image/jpeg" }),
    "photo.jpg"
  );
  form.append("regions", "au");

  const res = await fetch("https://api.platerecognizer.com/v1/plate-reader/", {
    method: "POST",
    headers: { Authorization: `Token ${apiKey}` },
    body: form,
  });

  if (!res.ok) {
    console.error(`[plates] detection failed: ${res.status}`);
    return [];
  }

  const body = (await res.json()) as {
    results?: { box?: { xmin: number; ymin: number; xmax: number; ymax: number } }[];
  };

  const boxes: BlurBox[] = [];
  for (const result of body.results ?? []) {
    const b = result.box;
    if (!b) continue;
    // Pad the detection slightly so the blur fully covers the plate edges.
    const padX = (b.xmax - b.xmin) * 0.15;
    const padY = (b.ymax - b.ymin) * 0.25;
    boxes.push({
      x: Math.max(0, (b.xmin - padX) / width),
      y: Math.max(0, (b.ymin - padY) / height),
      w: Math.min(1, (b.xmax - b.xmin + padX * 2) / width),
      h: Math.min(1, (b.ymax - b.ymin + padY * 2) / height),
    });
  }
  return boxes;
}
