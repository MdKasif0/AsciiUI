// "New" on cards, and the New section that opens each library page: items added in the last 14 days, from
// src/data/added.json (pnpm new:piece and pnpm new:component write the date, a template's is added by hand;
// check:prompts checks every item has one). The launch set doesn't count: the whole library went up in its first
// days, and a tag on every card would mean nothing.
import added from "../data/added.json" with { type: "json" }; // plain Node (the tests) needs the attribute

type Kind = "component" | "animation" | "template";

/** The first release. Items added on or before it are the launch set. */
export const LAUNCH = "2026-12-17";
export const NEW_DAYS = 14;

/** The day of the build (next.config.ts sets it), so the server and the browser agree on what is new. */
const today = process.env.NEXT_PUBLIC_BUILD_DATE ?? new Date().toISOString().slice(0, 10);
const day = (d: string) => Date.parse(`${d}T00:00:00Z`) / 864e5;

export const addedOn = (kind: Kind, slug: string): string | undefined =>
  (added as Record<string, string>)[`${kind}:${slug}`];

export function isNew(kind: Kind, slug: string, on = today) {
  const d = addedOn(kind, slug);
  return !!d && d > LAUNCH && day(on) - day(d) < NEW_DAYS;
}

/** The New section at the top of each library: only its latest release, and only while that counts as new. */
export function latest(kind: Kind, slugs: string[]): Set<string> {
  const last = slugs.map((s) => addedOn(kind, s) ?? "").reduce((a, b) => (b > a ? b : a), "");
  return new Set(slugs.filter((s) => addedOn(kind, s) === last && isNew(kind, s)));
}
