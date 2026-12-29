// What the pictures of each template should be, shared by `pnpm stills` (makes them) and `pnpm check:posters` (checks them).
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { stripHeader } from "../src/lib/license.ts";
import { TEMPLATES, type TemplateMeta } from "../src/lib/templates.ts";

export const root = process.cwd();
export const stillsDir = join(root, "public", "posters", "templates");
export const stillsPath = join(root, "src", "data", "template-stills.json");

/** Widths in pixels, by the end of the file's name. src/components/templates/TemplateStill.tsx lists the same three. */
export const STILL_SIZES = { "": 960, "-lg": 1600, "-thumb": 400 };
export const stillFile = (slug: string, size: string) => `${slug}${size}.webp`;

export type Stills = Record<string, { source: string; v: string }>;
export const readStills = (): Stills => (existsSync(stillsPath) ? (JSON.parse(readFileSync(stillsPath, "utf8")) as Stills) : {});

const code = (path: string) => stripHeader(readFileSync(join(root, "src", "animations", path), "utf8").replace(/\r\n/g, "\n"));
/** A hash of what the picture shows: the template's file and its piece's, without their licence headers. */
export const templateHash = (t: TemplateMeta) => createHash("sha256").update(code(`templates/${t.slug}.tsx`)).update(code(`pieces/${t.piece}.tsx`)).digest("hex").slice(0, 16);
/** A hash of the images, for their URLs: the host caches /posters for a year. */
export const imageHash = (slug: string) => {
  const h = createHash("sha256");
  for (const size of Object.keys(STILL_SIZES)) h.update(readFileSync(join(stillsDir, stillFile(slug, size))));
  return h.digest("hex").slice(0, 8);
};

/** What is wrong with the pictures, in words. */
export function stillProblems(): string[] {
  const stills = readStills(), run = "Run pnpm stills on your machine and commit public/posters/templates and src/data/template-stills.json.";
  return TEMPLATES.flatMap((t) => {
    if (!stills[t.slug] || Object.keys(STILL_SIZES).some((s) => !existsSync(join(stillsDir, stillFile(t.slug, s))))) return [`Picture of ${t.slug} is missing. ${run}`];
    return stills[t.slug].source !== templateHash(t) || stills[t.slug].v !== imageHash(t.slug) ? [`Picture of ${t.slug} is out of date. ${run}`] : [];
  });
}
