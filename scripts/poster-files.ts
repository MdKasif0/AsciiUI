// What the posters of each piece should be, shared by `pnpm posters` (writes them) and `pnpm check:posters` (checks them).
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { stripHeader } from "../src/lib/license.ts";
import { TEMPLATES } from "../src/lib/templates.ts";

export const root = process.cwd();
export const postersDir = join(root, "public", "posters");
export const manifestPath = join(postersDir, "manifest.json");
const piecesDir = join(root, "src", "animations", "pieces");

export type Manifest = { pieces: Record<string, { source: string; files: string[] }> };

export const pieceSlugs = () => readdirSync(piecesDir).filter((f) => f.endsWith(".tsx")).map((f) => f.slice(0, -4)).sort();
const source = (slug: string) => readFileSync(join(piecesDir, `${slug}.tsx`), "utf8");

/**
 * sha256 of the piece's source file (line endings normalised, so a checkout on any OS gives the same hash), without its
 * licence header: the header never changes a frame.
 */
export const sourceHash = (slug: string) => createHash("sha256").update(stripHeader(source(slug).replace(/\r\n/g, "\n"))).digest("hex").slice(0, 16);

/** The glyph styles, read from the runtime: each canvas piece gets a poster per style for the grid's style row. */
export const styleNames = () =>
  [...(/export type StyleName = ([^;]+);/.exec(readFileSync(join(root, "src", "animations", "runtime", "core.ts"), "utf8"))?.[1] ?? "").matchAll(/"(\w+)"/g)].map((m) => m[1]);

/** Pieces drawn in the DOM have no glyph style, so they get one poster. */
export const isDomPiece = (slug: string) => !source(slug).includes("../runtime/ascii-stage");
/** A piece painted as a whole picture, with its colour laid under the characters. */
export const isPainted = (slug: string) => source(slug).includes("../runtime/painted-field");

/** The aspect from the piece's meta: posters are 1200 wide at it, or 960 × 1200 for a 4 / 5 piece. */
export const pieceAspect = (slug: string) => /aspect: "([\d. ]+\/[\d. ]+)"/.exec(source(slug))?.[1] ?? "16 / 9";

/** The default look, one per glyph style (canvas pieces), and the light poster: transparent on white. */
export const posterFiles = (slug: string) => [...(isDomPiece(slug) ? [""] : ["", ...styleNames()]), "light"].map((s) => `${slug}${s ? `-${s}` : ""}.webp`);

/**
 * The default look again, 720 px wide, for phones, cards and thumbnails: a third of the weight. It is made from the big
 * one, so its address carries the same version.
 */
export const SMALL = 720;
export const smallPoster = (slug: string) => `${slug}-small.webp`;
/** And 400 px wide, for the strips of little pictures: a dozen KB each. */
export const THUMB = 400;
export const thumbPoster = (slug: string) => `${slug}-thumb.webp`;
/** The first world behind the home page's headline: the first of `WORLDS` in src/app/page.tsx. Its picture is what a visitor sees first, so phones get only the part they show. */
export const heroPiece = () => {
  const first = /const WORLDS[^{]*\{\s*"([\w-]+)"/.exec(readFileSync(join(root, "src", "app", "page.tsx"), "utf8"))?.[1], piece = TEMPLATES.find((t) => t.slug === first)?.piece;
  if (!piece) throw new Error("No first world in WORLDS, src/app/page.tsx");
  return piece;
};
/** 640 × 675 of the 1200 × 675 poster, cut where `.hero-first` in globals.css holds it (54% across). */
export const PHONE = { x: 302, width: 640 };
export const phonePoster = (slug: string) => `${slug}-phone.webp`;
/** The pictures made from the big ones. */
export const madeFrom = (slug: string) => [smallPoster(slug), thumbPoster(slug), ...(slug === heroPiece() ? [phonePoster(slug)] : [])];

export function readManifest(): Manifest {
  try { return JSON.parse(readFileSync(manifestPath, "utf8")) as Manifest; } catch { return { pieces: {} }; }
}

/**
 * A short hash of each piece's poster images, which the site adds to their URLs (?v=…). Posters keep their file names
 * when they are made again, and the host caches /posters for a year, so a new image needs a new URL.
 */
export const versionsPath = join(root, "src", "animations", "poster-versions.json");
export const posterVersions = () => Object.fromEntries(pieceSlugs().map((slug) => {
  const h = createHash("sha256");
  for (const f of posterFiles(slug)) h.update(readFileSync(join(postersDir, f)));
  return [slug, h.digest("hex").slice(0, 8)];
}));
export const versionsText = () => JSON.stringify(posterVersions(), null, 2) + "\n";
