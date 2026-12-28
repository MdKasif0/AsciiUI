// Every component and animation detail page against its baseline: 1200×900, reduced motion (so each stage shows its
// piece's poster frame at posterT, and pieces draw from their own seeded random), the site's own fonts, UTC.
import { expect, test } from "@playwright/test";
import { settle } from "./settle.ts";
import { META } from "../src/ascii/meta.ts";
import { pieceSlugs } from "../src/lib/animation-meta.ts";

for (const m of META) {
  test(`component ${m.slug}`, async ({ page }) => {
    // The countdown reads the real clock: fix it, so its digits are the same every run.
    if (m.slug === "countdown") await page.clock.setFixedTime(new Date("2027-02-26T09:41:30Z"));
    await page.goto(`/components/${m.slug}/`);
    await settle(page);
    await expect(page).toHaveScreenshot(`component-${m.slug}.png`);
  });
}

for (const slug of pieceSlugs()) {
  test(`animation ${slug}`, async ({ page }) => {
    // These read the real time, like the countdown above.
    if (slug === "pendulum-clock" || slug === "nixie-countdown") await page.clock.setFixedTime(new Date("2027-02-26T10:09:36Z"));
    await page.goto(`/animations/${slug}/`);
    await settle(page);
    await expect(page).toHaveScreenshot(`animation-${slug}.png`);
  });
}
