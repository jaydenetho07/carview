import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const CACHE_DIR = path.join(process.cwd(), "scripts", ".font-cache");

/**
 * Downloads a Google Font TTF (cached locally, cache is gitignored).
 * Used only by asset-generation scripts, never at runtime.
 */
export async function loadGoogleFont(family, weight = 400) {
  await mkdir(CACHE_DIR, { recursive: true });
  const cachePath = path.join(CACHE_DIR, `${family.replace(/\s+/g, "")}-${weight}.ttf`);
  if (existsSync(cachePath)) {
    return readFile(cachePath);
  }

  const cssUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}`;
  // No modern UA header: Google serves plain TTF URLs to unknown agents.
  const css = await (await fetch(cssUrl)).text();
  const match = css.match(/src:\s*url\((https:[^)]+\.ttf)\)/);
  if (!match) {
    throw new Error(`could not resolve TTF for ${family} ${weight}`);
  }
  const ttf = Buffer.from(await (await fetch(match[1])).arrayBuffer());
  await writeFile(cachePath, ttf);
  return ttf;
}
