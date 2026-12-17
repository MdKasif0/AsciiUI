// "New" on cards: items added in the last 14 days, from src/data/added.json (pnpm new:piece and pnpm new:component
// write the date; check:prompts checks every item has one). The launch set doesn't count: the whole library went up
// in its first days, and a tag on every card would mean nothing.
import added from "@/data/added.json";

/** The first release. Items added on or before it are the launch set. */
export const LAUNCH = "2026-12-17";
export const NEW_DAYS = 14;

/** The day of the build (next.config.ts sets it), so the server and the browser agree on what is new. */
const today = process.env.NEXT_PUBLIC_BUILD_DATE ?? new Date().toISOString().slice(0, 10);
const day = (d: string) => Date.parse(`${d}T00:00:00Z`) / 864e5;

export const addedOn = (kind: "component" | "animation", slug: string): string | undefined =>
  (added as Record<string, string>)[`${kind}:${slug}`];

export function isNew(kind: "component" | "animation", slug: string, on = today) {
  const d = addedOn(kind, slug);
  return !!d && d > LAUNCH && day(on) - day(d) < NEW_DAYS;
}
