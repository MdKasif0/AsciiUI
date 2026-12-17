import type { Page } from "@playwright/test";

/**
 * Ready to capture: fonts loaded, images decoded, every stage drawn, and nothing on any canvas changing any more (a
 * video piece decodes its frame a moment after the seek and draws again). Then two frames for layout to rest.
 */
export async function settle(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].filter((i) => !i.complete).map((i) => new Promise((r) => { i.onload = i.onerror = r; })));
  });
  await page.waitForFunction(() => [...document.querySelectorAll("main canvas")].every((c) => (c as HTMLCanvasElement).width > 0));
  const snapshot = () => page.evaluate(() => [...document.querySelectorAll("main canvas")].map((c) => (c as HTMLCanvasElement).toDataURL().length + ":" + (c as HTMLCanvasElement).toDataURL().slice(-64)).join("|"));
  let last = await snapshot();
  for (let stable = 0, tries = 0; stable < 3 && tries < 40; tries++) {
    await page.waitForTimeout(250);
    const now = await snapshot();
    stable = now === last ? stable + 1 : 0;
    last = now;
  }
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}
