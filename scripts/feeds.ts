// pnpm feeds — writes public/changelog.xml (RSS) from CHANGELOG.md, through src/lib/changelog.ts, the same reader
// as the /changelog page. Generated, not committed: prebuild and predev run it.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { changelogRss, readChangelog } from "../src/lib/changelog.ts";
import { SITE } from "../src/lib/install.ts";

const releases = readChangelog();
if (!releases.length || releases.some((r) => !r.items.length)) {
  console.error("feeds: CHANGELOG.md has a release with no items, or no releases (\"## YYYY-MM-DD — Title\" then \"- \" items).");
  process.exit(1);
}
writeFileSync(join(process.cwd(), "public", "changelog.xml"), changelogRss(releases, SITE));
console.log(`feeds: wrote changelog.xml with ${releases.length} releases.`);
