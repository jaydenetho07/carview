import sharp, { type OverlayOptions } from "sharp";

/** Normalised blur box, all values 0..1 relative to image dimensions. */
export interface BlurBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

const clamp = (v: number, min: number, max: number) =>
  Math.min(Math.max(v, min), max);

/**
 * Burns heavy blur into the given regions and returns a JPEG buffer.
 * Called server-side before anything is sent to a render provider.
 */
export async function applyBlurBoxes(
  input: Buffer,
  boxes: BlurBox[]
): Promise<Buffer> {
  const base = sharp(input).rotate(); // respect EXIF orientation
  const meta = await base.metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  if (!width || !height) {
    throw new Error("could not read image dimensions");
  }

  const flat = await base.jpeg({ quality: 92 }).toBuffer();
  if (boxes.length === 0) {
    return flat;
  }

  const composites: OverlayOptions[] = [];
  for (const box of boxes) {
    const left = Math.round(clamp(box.x, 0, 1) * width);
    const top = Math.round(clamp(box.y, 0, 1) * height);
    const w = Math.round(clamp(box.w, 0, 1 - clamp(box.x, 0, 1)) * width);
    const h = Math.round(clamp(box.h, 0, 1 - clamp(box.y, 0, 1)) * height);
    if (w < 4 || h < 4) continue;

    // Heavy blur plus a mild darken so plate text is unrecoverable.
    const region = await sharp(flat)
      .extract({ left, top, width: w, height: h })
      .blur(Math.max(12, Math.round(Math.min(w, h) / 4)))
      .modulate({ brightness: 0.95 })
      .toBuffer();

    composites.push({ input: region, left, top });
  }

  if (composites.length === 0) {
    return flat;
  }

  return sharp(flat).composite(composites).jpeg({ quality: 92 }).toBuffer();
}
