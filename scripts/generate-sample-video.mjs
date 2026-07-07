import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import ffmpegPath from "ffmpeg-static";
import { Resvg } from "@resvg/resvg-js";
import { loadGoogleFont } from "./lib/fonts.mjs";
import { existsSync } from "node:fs";

/**
 * Generates the bundled placeholder sample MP4 (public/sample/) used by the
 * MockProvider and the landing page example section. On-brand animation:
 * the camera-path ring rotating over carbon, clearly labelled as a sample.
 */

const OUT_DIR = path.join(process.cwd(), "public", "sample");
const TMP = path.join(process.cwd(), "scripts", ".font-cache");

const ringSvg = `
<svg width="640" height="640" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
  <circle cx="24" cy="24" r="17" stroke="#FF5C1A" stroke-width="3"
    stroke-linecap="round" stroke-dasharray="80 27" fill="none"
    transform="rotate(-45 24 24)"/>
  <circle cx="38.5" cy="9.5" r="3.5" fill="#FF5C1A"/>
</svg>`;

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  await mkdir(TMP, { recursive: true });

  const ringPng = path.join(TMP, "ring.png");
  await writeFile(
    ringPng,
    new Resvg(ringSvg, { fitTo: { mode: "width", value: 480 } }).render().asPng()
  );

  // drawtext needs a real font file on disk.
  await loadGoogleFont("Anton", 400);
  await loadGoogleFont("Barlow", 500);
  const anton = path.join(TMP, "Anton-400.ttf");
  const barlow = path.join(TMP, "Barlow-500.ttf");
  if (!existsSync(anton) || !existsSync(barlow)) {
    throw new Error("font cache missing");
  }

  const out = path.join(OUT_DIR, "lapshot-sample.mp4");
  const fontArg = (p) => p.replace(/\\/g, "/").replace(/^([A-Za-z]):/, "$1\\:");

  const filter = [
    // Slow orbit of the ring glyph around the centre.
    `[1:v]rotate=t*0.42:c=none:ow=rotw(iw):oh=roth(ih)[ring]`,
    `[0:v][ring]overlay=(W-w)/2:(H-h)/2-20:shortest=1[bg]`,
    `[bg]drawtext=fontfile='${fontArg(anton)}':text='LAPSHOT':fontcolor=0xFFFFFF:fontsize=88:x=(w-text_w)/2:y=(h-text_h)/2-40[t1]`,
    `[t1]drawtext=fontfile='${fontArg(barlow)}':text='SAMPLE RENDER':fontcolor=0xFF5C1A:fontsize=30:x=(w-text_w)/2:y=(h)/2+70[t2]`,
    `[t2]drawtext=fontfile='${fontArg(barlow)}':text='Placeholder video. Real renders are built from your photos.':fontcolor=0xB9C0C8:fontsize=22:x=(w-text_w)/2:y=h-70`,
  ].join(";");

  execFileSync(
    ffmpegPath,
    [
      "-y",
      "-f", "lavfi",
      "-i", "color=c=0x0D0F12:s=1280x720:d=15:r=24",
      "-loop", "1",
      "-i", ringPng,
      "-filter_complex", filter,
      "-c:v", "libx264",
      "-pix_fmt", "yuv420p",
      "-crf", "28",
      "-preset", "medium",
      "-movflags", "+faststart",
      out,
    ],
    { stdio: "inherit" }
  );

  console.log(`sample video written to ${out}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
