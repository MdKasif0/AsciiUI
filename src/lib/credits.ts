// Who made each piece, for "Made by @handle" on its page and the contributors list in the README. Pieces made by the
// project's owner aren't listed in src/data/credits.json; everyone else's are, by GitHub handle ("animation:<slug>"
// or "component:<slug>"). pnpm new:piece --author <handle> adds the line; check:prompts checks every handle is in
// the README.
import credits from "@/data/credits.json";

export const OWNER = "MdKasif0";
export const CREDITS = credits as Record<string, string>;

export const madeBy = (kind: "component" | "animation" | "template", slug: string) => CREDITS[`${kind}:${slug}`] ?? OWNER;
export const profileUrl = (handle: string) => `https://github.com/${handle}`;
