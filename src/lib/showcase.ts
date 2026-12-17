// Sites that use AsciiUI, for /showcase. Entries live in src/data/showcase.json, added by hand from showcase issues
// (.github/ISSUE_TEMPLATE/showcase.yml) once the site's owner has given permission. Screenshots are taken on your
// machine (pnpm showcase:shots) and committed in public/showcase/. Never add a site that hasn't asked to be shown.
import entries from "@/data/showcase.json";
import { site } from "@/lib/site";

export type ShowcaseEntry = {
  /** Also the screenshot's name: public/showcase/<id>.webp. */
  id: string;
  name: string;
  /** The live page that uses AsciiUI (https). */
  url: string;
  /** Items used, as "component:<slug>" or "animation:<slug>". */
  pieces: string[];
  /** The issue it came from, as permission on record. */
  issue: number;
  /** YYYY-MM-DD it was added. */
  added: string;
};

export const SHOWCASE = (entries as ShowcaseEntry[]).slice().sort((a, b) => b.added.localeCompare(a.added));

/** The pre-filled issue form for "Submit your site". */
export const SUBMIT_URL = `${site.github}/issues/new?template=showcase.yml`;
export const CUSTOM_URL = `${site.github}/issues/new?template=custom.yml`;
