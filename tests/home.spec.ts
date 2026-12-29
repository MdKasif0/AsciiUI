import { expect, test } from "@playwright/test";

test("the selected components work on the home page, and never take a password or a card number", async ({ page }) => {
  await page.goto("/");
  const wall = page.getByRole("region", { name: "Selected components." }), cell = (name: string) => wall.getByRole("listitem").filter({ has: page.getByRole("heading", { name, exact: true }) });
  await expect(cell("Seat map")).toContainText("$96");
  await cell("Seat map").locator("button[aria-pressed=false][aria-label*=Balcony]:not([aria-disabled])").first().click();
  await expect(cell("Seat map")).not.toContainText("$96");
  for (const name of ["Password field", "Payment card"]) await expect(cell(name).locator("input").first().locator("xpath=ancestor::*[@inert]")).not.toHaveCount(0);
});

test("the home page ends on fireworks, still until Play with reduced motion", async ({ page }) => {
  await page.goto("/");
  const end = page.getByRole("region", { name: "Now make it yours.", exact: true });
  await end.scrollIntoViewIfNeeded();
  await expect(end.getByRole("link", { name: "Browse Components" })).toHaveAttribute("href", "/components/");
  await expect(end.locator("canvas")).toBeVisible();
  await end.getByRole("button", { name: "Play" }).click();
  await expect(end.getByRole("button", { name: "Pause" })).toBeVisible();
});

test("each category shows its own component, by pointer, by keyboard and by scrolling on a phone", async ({ page }) => {
  await page.goto("/");
  const index = page.getByRole("region", { name: "Find it by category." });
  await index.getByRole("link", { name: /^Lettering/ }).hover();
  await expect(index.getByText("Display title")).toBeVisible();
  await index.getByRole("link", { name: /^Interface/ }).focus();
  await expect(index.getByText("Avatar group")).toBeVisible();
  await expect(index.getByRole("link", { name: /^Interface/ })).toHaveAttribute("href", "/components/interface/");
  await page.setViewportSize({ width: 390, height: 844 });
  await index.getByRole("link", { name: /^Buttons/ }).evaluate((e) => window.scrollBy(0, e.getBoundingClientRect().top + 24 - innerHeight * 0.625));
  await expect(index.getByText("Slide button")).toBeVisible();
});

test("picking an animation on the home page changes the code and the running piece", async ({ page }) => {
  await page.goto("/");
  const how = page.getByRole("region", { name: "How it works" });
  await expect(how.getByRole("button", { name: "Quiet coast" })).toHaveAttribute("aria-pressed", "true");
  // A press before the page is ready is lost, so press again until it takes.
  await expect(async () => {
    await how.getByRole("button", { name: "Ramen bowl" }).focus();
    await page.keyboard.press("Enter");
    await expect(how.getByRole("button", { name: "Ramen bowl" })).toHaveAttribute("aria-pressed", "true", { timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await expect(how.getByRole("button", { name: "Quiet coast" })).toHaveAttribute("aria-pressed", "false");
  await expect(how.getByText("ramen-bowl.tsx")).toBeVisible();
  await expect(how.getByRole("link", { name: "Ramen bowl" })).toHaveAttribute("href", "/animations/ramen-bowl/");
  await expect(how.locator("canvas")).toBeVisible();
});

test("the Earth on the home page turns over the whole screen, and Pause stops it", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ reducedMotion: "no-preference", viewport: { width: 1200, height: 900 }, baseURL }), page = await context.newPage();
  await page.goto("/");
  await page.locator("#animations-title").scrollIntoViewIfNeeded();
  const earth = page.getByRole("region", { name: "Live animation: Orbit Earth" }), canvas = earth.locator("canvas");
  await expect(canvas).toBeVisible();
  await canvas.evaluate((c) => c.scrollIntoView());
  const box = (await canvas.boundingBox())!;
  expect([Math.round(box.width), Math.round(box.height) >= 890]).toEqual([1200, true]);
  const frame = () => canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL());
  const first = await frame();
  await expect.poll(async () => (await frame()) !== first).toBe(true);
  await earth.getByRole("button", { name: "Pause", exact: true }).click();
  await page.waitForTimeout(200);
  const held = await frame();
  await page.waitForTimeout(400);
  expect(await frame()).toBe(held);
  await context.close();
});

test("the home page's copy button copies the prompt it shows", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  const proof = page.getByRole("region", { name: "What you copy is what ships" });
  await proof.getByRole("button", { name: "Copy prompt" }).click();
  await expect(proof.getByRole("button", { name: "✓ Copied" })).toBeVisible();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain('<file path="ascii/pieces/record-player.tsx">');
  expect(text).toContain('<RecordPlayer colour="#F6C21C" />');
  await expect(proof).toContainText(`All ${text.trimEnd().split("\n").length.toLocaleString("en")} lines`);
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

test.describe("the hero's worlds", () => {
  const worlds = ["pond-hero", "valley-hero", "shield-hero", "river-hero", "park-hero"];
  const menu = "Scene behind the headline";

  test("a picked world takes over, links to its template and stays", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    const names = page.getByRole("list", { name: menu }).getByRole("button");
    await expect(names).toHaveCount(worlds.length);
    for (const n of [2, 4]) {
      await expect(async () => { // as above
        await names.nth(n).focus();
        await page.keyboard.press("Enter");
        await expect(names.nth(n)).toHaveAttribute("aria-pressed", "true", { timeout: 1000 });
      }).toPass({ timeout: 15_000 });
      await expect(page.locator("[data-world]")).toHaveCount(1);
      await expect(page.locator(`[data-world="${worlds[n]}"] canvas`)).toBeVisible();
      await expect(page.getByRole("link", { name: /^Get this hero/ })).toHaveAttribute("href", `/templates/${worlds[n]}/`);
    }
    expect(errors).toEqual([]);
  });

  test("the first picture is there in the page, and a phone gets only the part it shows", async ({ page }) => {
    const first = page.locator("img.hero-first");
    await page.route("**/*.js", (route) => route.abort()); // as it is before any script has run
    await page.goto("/");
    await expect.poll(() => first.evaluate((i) => (i as HTMLImageElement).currentSrc)).toMatch(/\/posters\/[\w-]+\.webp/);
    expect(await first.evaluate((i) => (i as HTMLImageElement).currentSrc)).not.toContain("-phone");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await expect.poll(() => first.evaluate((i) => (i as HTMLImageElement).currentSrc)).toContain("-phone.webp");
    await expect.poll(() => first.evaluate((i) => (i as HTMLImageElement).naturalWidth)).toBe(640);
  });

  test("the scene runs behind the header, which gets its bar back on scrolling", async ({ page }) => {
    await page.goto("/");
    const header = page.locator("body > header"), clear = "rgba(0, 0, 0, 0)";
    await expect(header).toHaveCSS("background-color", clear);
    expect((await page.locator("[data-world]").boundingBox())!.y).toBe(0);
    const link = header.getByRole("link", { name: "Templates" });
    await expect(link).toHaveCSS("color", "rgb(232, 229, 222)"); // light on the dark first world, black on the bright second
    await page.getByRole("list", { name: menu }).getByRole("button").nth(1).click();
    await expect(link).toHaveCSS("color", "rgb(0, 0, 0)");
    await page.mouse.wheel(0, 300);
    await expect(header).not.toHaveCSS("background-color", clear);
    await expect(link).not.toHaveCSS("color", "rgb(0, 0, 0)");
  });

  test("the world changes by itself, and not with reduced motion", async ({ page: calm, browser, baseURL }) => {
    const context = await browser.newContext({ reducedMotion: "no-preference", viewport: { width: 1200, height: 900 }, baseURL }), page = await context.newPage();
    await Promise.all([page.goto("/"), calm.goto("/")]);
    await expect(page.locator(`[data-world="${worlds[1]}"] canvas`)).toBeVisible({ timeout: 20_000 });
    await expect(calm.locator("[data-world]")).toHaveAttribute("data-world", worlds[0]);
    await context.close();
  });
});
