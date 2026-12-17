// Every component and animation detail page against its baseline: 1200×900, reduced motion (so each stage shows its
// piece's poster frame at posterT, and pieces draw from their own seeded random), the site's own fonts, UTC.
import { expect, test } from "@playwright/test";
import { settle } from "./settle.ts";
import { META } from "../src/ascii/meta.ts";
import { pieceSlugs } from "../src/lib/animation-meta.ts";

for (const m of META) {
  test(`component ${m.slug}`, async ({ page }) => {
    await page.goto(`/components/${m.slug}/`);
    await settle(page);
    await expect(page).toHaveScreenshot(`component-${m.slug}.png`);
  });
}

for (const slug of pieceSlugs()) {
  test(`animation ${slug}`, async ({ page }) => {
    await page.goto(`/animations/${slug}/`);
    await settle(page);
    await expect(page).toHaveScreenshot(`animation-${slug}.png`);
  });
}
