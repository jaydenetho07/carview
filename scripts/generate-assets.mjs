import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";
import pngToIco from "png-to-ico";
import satori from "satori";
import sharp from "sharp";
import { loadGoogleFont } from "./lib/fonts.mjs";

/**
 * Generates all brand assets into public/:
 *   logo.svg, icon.svg, favicon.ico, icon-32.png, icon-192.png,
 *   apple-touch-icon.png, og.png (1200x630)
 *
 * Brand kit: carbon #0D0F12, surface #1A1E24, accent #FF5C1A,
 * silver #B9C0C8, Anton display, Barlow body.
 */

const PUBLIC = path.join(process.cwd(), "public");

// Camera-path ring glyph: dashed orbit ring around a dot, with the
// camera dot sitting on the ring.
const glyphSvg = (size, { background = "none", pad = 0 } = {}) => `
<svg width="${size}" height="${size}" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
  ${background !== "none" ? `<rect width="48" height="48" rx="${pad}" fill="${background}"/>` : ""}
  <circle cx="24" cy="24" r="17" stroke="#FF5C1A" stroke-width="4"
    stroke-linecap="round" stroke-dasharray="80 27" fill="none"
    transform="rotate(-45 24 24)"/>
  <circle cx="24" cy="24" r="6" fill="#FFFFFF"/>
  <circle cx="38.5" cy="9.5" r="4.5" fill="#FF5C1A"/>
</svg>`;

async function pngFromSvg(svg, size) {
  return new Resvg(svg, {
    fitTo: { mode: "width", value: size },
  }).render().asPng();
}

async function main() {
  await mkdir(PUBLIC, { recursive: true });

  const anton = await loadGoogleFont("Anton", 400);
  const barlow = await loadGoogleFont("Barlow", 500);

  // --- Standalone SVG logo (wordmark drawn with satori so the Anton
  // letterforms are real paths, no font dependency for viewers). ---
  const wordmarkSvg = await satori(
    {
      type: "div",
      props: {
        style: {
          display: "flex",
          alignItems: "center",
          gap: 14,
          fontFamily: "Anton",
          color: "#FFFFFF",
          fontSize: 56,
          letterSpacing: 2,
        },
        children: [
          {
            type: "img",
            props: {
              src: `data:image/svg+xml;base64,${Buffer.from(glyphSvg(64)).toString("base64")}`,
              width: 64,
              height: 64,
            },
          },
          { type: "span", props: { children: "LAPSHOT" } },
        ],
      },
    },
    {
      width: 360,
      height: 80,
      fonts: [{ name: "Anton", data: anton, weight: 400, style: "normal" }],
    }
  );
  await writeFile(path.join(PUBLIC, "logo.svg"), wordmarkSvg);

  // --- Icon SVG + PNG favicons ---
  await writeFile(path.join(PUBLIC, "icon.svg"), glyphSvg(512));
  const iconOnCarbon = glyphSvg(512, { background: "#0D0F12", pad: 8 });

  const png32 = await pngFromSvg(iconOnCarbon, 32);
  const png48 = await pngFromSvg(iconOnCarbon, 48);
  const png180 = await pngFromSvg(iconOnCarbon, 180);
  const png192 = await pngFromSvg(iconOnCarbon, 192);

  await writeFile(path.join(PUBLIC, "icon-32.png"), png32);
  await writeFile(path.join(PUBLIC, "icon-192.png"), png192);
  await writeFile(path.join(PUBLIC, "apple-touch-icon.png"), png180);
  await writeFile(
    path.join(PUBLIC, "favicon.ico"),
    await pngToIco([Buffer.from(png32), Buffer.from(png48)])
  );

  // --- OG image 1200x630 ---
  const ogSvg = await satori(
    {
      type: "div",
      props: {
        style: {
          width: 1200,
          height: 630,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#0D0F12",
          backgroundImage:
            "radial-gradient(circle at 50% 0%, rgba(255,92,26,0.25), rgba(13,15,18,0) 60%)",
        },
        children: [
          {
            type: "div",
            props: {
              style: {
                display: "flex",
                alignItems: "center",
                gap: 24,
                fontFamily: "Anton",
                color: "#FFFFFF",
                fontSize: 110,
                letterSpacing: 4,
              },
              children: [
                {
                  type: "img",
                  props: {
                    src: `data:image/svg+xml;base64,${Buffer.from(glyphSvg(120)).toString("base64")}`,
                    width: 120,
                    height: 120,
                  },
                },
                { type: "span", props: { children: "LAPSHOT" } },
              ],
            },
          },
          {
            type: "div",
            props: {
              style: {
                marginTop: 28,
                fontFamily: "Barlow",
                fontSize: 34,
                color: "#B9C0C8",
                textAlign: "center",
                maxWidth: 900,
              },
              children:
                "Upload photos of the car. Get a cinematic walkaround video in minutes.",
            },
          },
          {
            type: "div",
            props: {
              style: {
                marginTop: 40,
                fontFamily: "Barlow",
                fontSize: 24,
                color: "#FF5C1A",
                fontWeight: 500,
                letterSpacing: 2,
              },
              children: "BUILT FOR CAR DEALERS",
            },
          },
        ],
      },
    },
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Anton", data: anton, weight: 400, style: "normal" },
        { name: "Barlow", data: barlow, weight: 500, style: "normal" },
      ],
    }
  );
  const ogPng = new Resvg(ogSvg).render().asPng();
  await writeFile(path.join(PUBLIC, "og.png"), await sharp(ogPng).png().toBuffer());

  console.log("brand assets written to public/");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
