import { expect, test } from "@playwright/test";

test("picking an animation on the home page changes the code and the running piece", async ({ page }) => {
  await page.goto("/");
  const how = page.getByRole("region", { name: "How it works" });
  await expect(how.getByRole("button", { name: "Pagoda dusk" })).toHaveAttribute("aria-pressed", "true");
  await how.getByRole("button", { name: "Campfire" }).focus();
  await page.keyboard.press("Enter");
  await expect(how.getByRole("button", { name: "Campfire" })).toHaveAttribute("aria-pressed", "true");
  await expect(how.getByRole("button", { name: "Pagoda dusk" })).toHaveAttribute("aria-pressed", "false");
  await expect(how.getByText("campfire.tsx")).toBeVisible();
  await expect(how.getByRole("link", { name: "Campfire" })).toHaveAttribute("href", "/animations/campfire/");
  await expect(how.locator("canvas")).toBeVisible();
});

test("the social card is a 1200 by 630 JPEG small enough for every app", async ({ page, request }) => {
  await page.goto("/");
  const url = new URL((await page.locator('meta[property="og:image"]').getAttribute("content"))!);
  const res = await request.get(url.pathname + url.search), jpg = await res.body();
  expect(res.status()).toBe(200);
  // A JPEG's size is in its start-of-frame marker: FF C0 or FF C2, then length, depth, height, width.
  const at = jpg.findIndex((b, i) => b === 0xff && (jpg[i + 1] === 0xc0 || jpg[i + 1] === 0xc2));
  expect([jpg.readUInt16BE(0), jpg.readUInt16BE(at + 7), jpg.readUInt16BE(at + 5)]).toEqual([0xffd8, 1200, 630]);
  expect(jpg.length).toBeLessThan(300_000);
});
