import { expect, test as base, type BrowserContext, type Page } from "@playwright/test";

// Google Analytics (src/lib/google.ts) only runs on asciiui.site, so these tests open that address and answer it from the
// local build. Google is answered here too, so nothing is ever sent.
const LIVE = "https://asciiui.site";
type Site = { page: Page; context: BrowserContext; google: string[] };

const test = base.extend<{ site: Site }>({
  site: async ({ page, context, baseURL }, run) => {
    const google: string[] = [];
    await context.route((u) => u.hostname !== "localhost", async (route) => {
      const url = new URL(route.request().url());
      if (url.origin === LIVE) {
        // A page left early drops its requests: that is no failure.
        try { await route.fulfill({ response: await route.fetch({ url: baseURL + url.pathname + url.search }) }); } catch {}
        return;
      }
      google.push(url.href);
      await route.fulfill({ contentType: "text/javascript", body: 'document.cookie = "_ga=1; path=/; domain=asciiui.site"; document.cookie = "_ga_X=1; path=/";' });
    });
    await run({ page, context, google });
    await context.unrouteAll({ behavior: "ignoreErrors" });
  },
});
const pushed = (page: Page) => page.evaluate(() => (window.dataLayer ?? []).map((a) => Array.from(a as ArrayLike<unknown>)));

test("Google loads once, with ads off and no banner, and copies are counted", async ({ site: { page, google } }) => {
  await page.goto(`${LIVE}/components/box-card/`);
  await expect.poll(() => google).toEqual(["https://www.googletagmanager.com/gtm.js?id=GTM-T78QF5P6"]);
  expect((await pushed(page))[0]).toEqual(["consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" }]);
  await page.getByRole("tab", { name: "Prompt" }).click();
  await page.getByRole("button", { name: "Copy prompt" }).first().click();
  await expect.poll(() => pushed(page)).toContainEqual(["event", "copy_prompt", { slug: "box-card" }]);
});

test("the Privacy page turns it off, deletes the cookies, and turns it back on", async ({ site: { page, context, google } }) => {
  await page.goto(`${LIVE}/privacy/`);
  await expect.poll(async () => (await context.cookies()).length).toBe(2);
  await page.getByRole("button", { name: "Turn it off" }).click();
  await expect(page.getByText("Nothing is being counted in this browser")).toBeVisible();
  expect(await context.cookies()).toEqual([]);
  expect(await page.evaluate(() => (window as unknown as Record<string, unknown>)["ga-disable-G-35JJCEZS8X"])).toBe(true);
  await page.goto(`${LIVE}/`);
  await page.goto(`${LIVE}/privacy/`);
  await expect(page.getByRole("button", { name: "Turn it on" })).toBeVisible();
  expect(google.length).toBe(1);
  await page.getByRole("button", { name: "Turn it on" }).click();
  await expect.poll(() => google.length).toBe(2);
});

test("a browser that asks not to be tracked is not counted", async ({ site: { page, google } }) => {
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, "globalPrivacyControl", { get: () => true }));
  await page.goto(`${LIVE}/privacy/`);
  await expect(page.getByRole("button", { name: "Turn it on" })).toBeVisible();
  expect(google).toEqual([]);
});

test("template previews in a frame are not counted as visits", async ({ site: { page, google } }) => {
  await page.goto(`${LIVE}/templates/dusk-hero/`);
  await expect(page.frameLocator("iframe").first().locator("[data-template-preview]")).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(google.length).toBe(1);
});

test("a search stays after the #, where analytics can't read it", async ({ page }) => {
  for (const [path, label, filter] of [["/components/", "Search components", "c=loaders"], ["/animations/", "Search animations", "j=hero"]]) {
    const box = page.getByLabel(label).first();
    await page.goto(path);
    // Typing before the page is ready is lost, so type again until it takes.
    await expect(async () => {
      await box.fill("");
      await box.fill("wave box");
      await expect(page).toHaveURL(`${path}#q=wave+box`, { timeout: 1000 });
    }).toPass({ timeout: 15_000 });
    await page.goto("/about/");
    await page.goto(`${path}?${filter}#q=wave`);
    await expect(box).toHaveValue("wave");
    await page.goto(`${path}?q=wave&${filter}`); // an older link
    await expect(box).toHaveValue("wave");
    await box.fill("waves");
    await expect(page).toHaveURL(`${path}?${filter}#q=waves`);
  }
});

test("an older link's search leaves the address before Google loads", async ({ site: { page } }) => {
  await page.goto(`${LIVE}/components/?q=wave`);
  await expect(page).toHaveURL(`${LIVE}/components/#q=wave`);
  await expect(page.getByLabel("Search components").first()).toHaveValue("wave");
});
