import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

/**
 * Generates 8 fixture "car photos" for e2e testing into /fixtures.
 * Each is a stylised car silhouette on a photo-like backdrop with a clearly
 * legible fake number plate so the plate-blur flow has something real to do.
 */

const FIXTURES = path.join(process.cwd(), "fixtures");
const W = 1600;
const H = 1200;

const SHOTS = [
  { file: "car-01-front-three-quarter.jpg", label: "FRONT 3/4", plate: true },
  { file: "car-02-side-profile.jpg", label: "SIDE PROFILE", plate: false },
  { file: "car-03-rear-three-quarter.jpg", label: "REAR 3/4", plate: true },
  { file: "car-04-front.jpg", label: "FRONT", plate: true },
  { file: "car-05-rear.jpg", label: "REAR", plate: true },
  { file: "car-06-wheels.jpg", label: "WHEELS", plate: false },
  { file: "car-07-interior.jpg", label: "INTERIOR", plate: false },
  { file: "car-08-detail.jpg", label: "DETAIL", plate: false },
];

// Simple hatchback silhouette, side-on. Reused with slight hue shifts so
// the eight fixtures are visually distinct.
function carSvg({ label, plate, hue }) {
  const plateSvg = plate
    ? `<g transform="translate(${W / 2 - 130}, ${H * 0.72})">
        <rect width="260" height="70" rx="8" fill="#FFFFFF"/>
        <text x="130" y="50" text-anchor="middle" font-family="Arial, sans-serif"
          font-size="46" font-weight="bold" fill="#111111" letter-spacing="6">ABC 123</text>
      </g>`
    : "";
  return `
<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="hsl(${hue}, 25%, 62%)"/>
      <stop offset="0.62" stop-color="hsl(${hue}, 18%, 44%)"/>
      <stop offset="0.62" stop-color="hsl(${hue}, 10%, 26%)"/>
      <stop offset="1" stop-color="hsl(${hue}, 12%, 18%)"/>
    </linearGradient>
    <linearGradient id="paint" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="hsl(${(hue + 190) % 360}, 55%, 52%)"/>
      <stop offset="1" stop-color="hsl(${(hue + 190) % 360}, 60%, 30%)"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#sky)"/>
  <ellipse cx="${W / 2}" cy="${H * 0.78}" rx="560" ry="46" fill="rgba(0,0,0,0.35)"/>
  <g transform="translate(${W / 2 - 520}, ${H * 0.36})">
    <path d="M40 330 C40 240 120 200 210 190 L330 90 C360 60 420 40 500 40 L640 40
      C740 40 800 70 850 120 L920 190 C1000 200 1040 240 1040 300 L1040 330
      C1040 350 1020 360 1000 360 L80 360 C55 360 40 350 40 330 Z"
      fill="url(#paint)" stroke="rgba(0,0,0,0.4)" stroke-width="6"/>
    <path d="M360 100 L500 70 L500 185 L330 185 Z" fill="rgba(180,215,235,0.9)"/>
    <path d="M530 70 L660 70 L730 185 L530 185 Z" fill="rgba(180,215,235,0.9)"/>
    <circle cx="260" cy="360" r="88" fill="#15181c"/>
    <circle cx="260" cy="360" r="46" fill="#3a4149"/>
    <circle cx="820" cy="360" r="88" fill="#15181c"/>
    <circle cx="820" cy="360" r="46" fill="#3a4149"/>
  </g>
  ${plateSvg}
  <text x="60" y="${H - 60}" font-family="Arial, sans-serif" font-size="44"
    font-weight="bold" fill="rgba(255,255,255,0.85)">${label}</text>
  <text x="60" y="${H - 110}" font-family="Arial, sans-serif" font-size="30"
    fill="rgba(255,255,255,0.6)">FIXTURE PHOTO FOR TESTING</text>
</svg>`;
}

async function main() {
  await mkdir(FIXTURES, { recursive: true });
  for (let i = 0; i < SHOTS.length; i++) {
    const shot = SHOTS[i];
    const svg = carSvg({ ...shot, hue: (i * 42) % 360 });
    const jpeg = await sharp(Buffer.from(svg)).jpeg({ quality: 88 }).toBuffer();
    await writeFile(path.join(FIXTURES, shot.file), jpeg);
    console.log(`fixtures/${shot.file}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
