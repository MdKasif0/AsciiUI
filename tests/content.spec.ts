// What the channels hand out: the Copy prompt text, the registry JSON, the script tag, and the reduced-motion poster.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { expect, test, type Page } from "@playwright/test";
import { registryItemSchema } from "shadcn/schema";
import { CATEGORIES, META } from "../src/ascii/meta.ts";
import { buildPrompt } from "../src/lib/build-prompt.ts";
import { pieceFiles } from "../src/lib/animation-files.ts";
import { installCommand, registryName } from "../src/lib/install.ts";
import { latest } from "../src/lib/new.ts";
import { TEMPLATES } from "../src/lib/templates.ts";
import { headerFiles } from "../scripts/license-headers.ts";
import { settle } from "./settle.ts";

const root = process.cwd();
const header = new Map(headerFiles().map((f) => [f.path, f.header]));

/** Records analytics events instead of sending them (the tracker never loads in tests). */
async function recordEvents(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __events: unknown[]; umami: unknown };
    w.__events = [];
    w.umami = { track: (event: string, data: unknown) => w.__events.push([event, data]) };
  });
}
const events = (page: Page) => page.evaluate(() => (window as unknown as { __events: unknown[] }).__events);
const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

test.describe("copy", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test("a component's Copy prompt is the built prompt, with the file and its licence header", async ({ page }) => {
    const meta = META.find((m) => m.slug === "box-card")!;
    await recordEvents(page);
    await page.goto("/components/box-card/");
    const panel = page.getByRole("region", { name: "Box card prompt and code" });
    await panel.getByRole("tab", { name: "Prompt" }).click();
    await panel.getByRole("button", { name: "Copy prompt" }).click();
    await expect(panel.getByRole("button", { name: "✓ Copied" })).toBeVisible();
    const text = await clipboard(page);
    expect(text).toBe(buildPrompt(meta));
    expect(text).toContain(readFileSync(join(root, "src/ascii/box-card.tsx"), "utf8"));
    expect(text).toContain(header.get("src/ascii/box-card.tsx")!);
    expect(await events(page)).toEqual([["copy_prompt", { slug: "box-card" }]]);
  });

  test("a component's Install tab copies the shadcn command", async ({ page }) => {
    await recordEvents(page);
    await page.goto("/components/line-spinner/");
    await page.getByRole("region", { name: "Line spinner prompt and code" }).getByRole("button", { name: "Copy install" }).click();
    expect(await clipboard(page)).toBe(installCommand("line-spinner", "npm"));
    expect(await events(page)).toEqual([["copy_install", { slug: "line-spinner" }]]);
  });

  test("an animation's Copy prompt carries every file it needs, byte for byte", async ({ page }) => {
    await recordEvents(page);
    await page.goto("/animations/medusa/");
    await page.getByRole("tab", { name: "Prompt" }).click();
    await page.getByRole("button", { name: "Copy prompt" }).click();
    const text = await clipboard(page);
    for (const f of pieceFiles("medusa").files) {
      expect(text).toContain(`<file path="${f.path}">\n${f.source}`);
      expect(f.source).toContain(`// MIT licence. Free for personal and commercial use. No credit needed.`);
    }
    expect(await events(page)).toEqual([["copy_prompt", { slug: "medusa" }]]);
  });

  test("a library card copies the same prompt, which it fetches", async ({ page }) => {
    await recordEvents(page);
    await page.goto("/components/#q=box card");
    const card = page.locator("article").filter({ has: page.getByRole("heading", { name: "Box card", exact: true }) }).first();
    await card.getByRole("button", { name: /^Copy prompt/ }).click();
    await expect(card.getByText("✓ Copied")).toBeVisible();
    expect(await clipboard(page)).toBe(buildPrompt(META.find((m) => m.slug === "box-card")!));
    expect(await events(page)).toEqual([["copy_prompt", { slug: "box-card" }]]);
  });
});

test("the prompts the library fetches are the built ones", async ({ request }) => {
  for (const meta of META) expect(await (await request.get(`/prompts/${meta.slug}.txt`)).text(), meta.slug).toBe(buildPrompt(meta));
});

test("every registry item is valid, carries its source byte for byte with the header, and allows any origin", async ({ request }) => {
  const registry = JSON.parse(readFileSync(join(root, "registry.json"), "utf8")) as { items: { name: string }[] };
  expect(registry.items.length).toBeGreaterThan(40);
  for (const { name } of registry.items) {
    const res = await request.get(`/r/${name}.json`);
    expect(res.ok(), name).toBe(true);
    expect(res.headers()["access-control-allow-origin"], name).toBe("*");
    const item = await res.json();
    expect(registryItemSchema.safeParse(item).success, name).toBe(true);
    for (const f of item.files as { path: string; content: string }[]) {
      expect(f.content, `${name}: ${f.path}`).toBe(readFileSync(join(root, f.path), "utf8"));
      expect(f.content, `${name}: ${f.path}`).toContain(header.get(f.path)!);
    }
  }
  const medusa = await (await request.get(`/r/${registryName("animation", "medusa")}.json`)).json();
  expect(medusa.registryDependencies).toContain("https://asciiui.site/r/ascii-stage.json");
});

test("the script tag draws a piece on a plain HTML page", async ({ page }) => {
  // A plain page on the same server: no Next, no React, only the script tag and the element.
  await page.route("**/script-tag-test.html", (route) => route.fulfill({
    contentType: "text/html",
    body: `<!doctype html><html><body style="margin:0;background:#000">
      <script type="module" src="/v1/asciiui.js"></script>
      <ascii-piece name="medusa" preset="specimen" style="display:block;width:800px"></ascii-piece>
    </body></html>`,
  }));
  await page.goto("/script-tag-test.html");
  const piece = page.locator("ascii-piece");
  await page.waitForFunction(() => {
    const c = document.querySelector("ascii-piece")?.shadowRoot?.querySelector("canvas");
    if (!c || !c.width) return false;
    const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    for (let i = 3; i < d.length; i += 64) if (d[i] && d[i - 1] + d[i - 2] + d[i - 3] > 30) return true;
    return false;
  });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await expect(piece).toHaveScreenshot("script-tag-medusa.png");
  const js = await (await page.request.get("/v1/pieces/medusa.js")).text();
  expect(js.startsWith(header.get("src/animations/pieces/medusa.tsx")!)).toBe(true);
});

test.describe("reduced motion", () => {
  test("the stage shows the poster frame and a Play button, and Play starts it", async ({ page }) => {
    await page.goto("/animations/medusa/");
    await settle(page);
    const play = page.getByRole("button", { name: "Play animation" }).first();
    await expect(play).toBeVisible();
    const stage = page.locator("main canvas").first();
    const frame = () => stage.evaluate((c) => (c as HTMLCanvasElement).toDataURL());
    const still = await frame();
    await page.waitForTimeout(500);
    expect(await frame()).toBe(still);
    await expect(stage).toHaveScreenshot("reduced-motion-poster.png");
    await play.click();
    await expect(page.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
    await expect.poll(frame, { timeout: 5_000 }).not.toBe(still);
  });

  // One piece for each way a change could be missed: a prop read from a ref, a number walked to, one eased to, a trace drawn over time, a pattern grown, a painted scene.
  for (const [slug, label] of [["birthday-cake", "Number"], ["summit-trail", "Steps done"], ["signal-lost", "Noise"], ["heartbeat-line", "Beats a minute"], ["reaction-diffusion", "Pattern"], ["pendant-lamp", "Daylight"]] as const) {
    test(`a changed setting shows at once on a still stage: ${slug}`, async ({ page }) => {
      await page.goto(`/animations/${slug}/`);
      await settle(page);
      const frame = () => page.locator("main canvas").first().evaluate((c) => (c as HTMLCanvasElement).toDataURL());
      const first = await frame(), setting = page.getByLabel(label, { exact: true }).first();
      if (slug === "birthday-cake") await setting.fill("7");
      else if (slug === "reaction-diffusion") await setting.selectOption("maze");
      else await setting.press("Home"); // a slider's lowest value
      await expect.poll(frame, { timeout: 3_000 }).not.toBe(first);
    });
  }

  test("on White a still stage turns to dark ink, and no poster shows through it", async ({ page }) => {
    await page.goto("/animations/medusa/");
    await settle(page);
    const label = page.locator("main [data-callout] > span").first();
    await expect(label).toHaveCSS("color", "rgb(232, 229, 222)");
    await page.getByRole("button", { name: "White", exact: true }).click();
    await expect(label).toHaveCSS("color", "rgb(27, 26, 23)");
    const pictures = await page.locator("main canvas").first().evaluate((c) => {
      const found: string[] = [];
      for (let e = c.parentElement; e && e.tagName !== "MAIN"; e = e.parentElement) if (getComputedStyle(e).backgroundImage !== "none") found.push(getComputedStyle(e).backgroundImage);
      return found;
    });
    expect(pictures).toEqual([]);
    // Nor the poster that held the stage's place.
    for (const picture of await page.locator("main canvas").first().locator("xpath=ancestor::div[img]").locator("> img").all()) await expect(picture).toBeHidden();
  });

  // The page switches at once, with no fade: nothing but the change itself tells the stage.
  for (const way of ["a class", "a wrapper's style", "the system setting"] as const) {
    test(`a still, see-through stage follows a theme switched by ${way}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: "dark" });
      await page.route("**/theme-test", (route) => route.fulfill({ contentType: "text/html", body: `<!doctype html><html><title>Theme</title><style>html{background:#111}html.day{background:#fff}@media (prefers-color-scheme:light){html{background:#fff}}</style>
        <body><div id="wrap"><script type="module" src="/v1/asciiui.js"></script><ascii-piece name="medusa" props='{"transparent":true}'></ascii-piece></div>` }));
      await page.goto("/theme-test");
      const label = page.locator("ascii-piece [data-callout] > span").first();
      await expect(label).toHaveCSS("color", "rgb(232, 229, 222)");
      if (way === "a class") await page.evaluate(() => document.documentElement.classList.add("day"));
      else if (way === "a wrapper's style") await page.evaluate(() => { document.getElementById("wrap")!.style.background = "#fff"; });
      else await page.emulateMedia({ colorScheme: "light" });
      await expect(label).toHaveCSS("color", "rgb(27, 26, 23)");
    });
  }

  test("a still stage holds its video on one frame while a setting changes", async ({ page }) => {
    await page.addInitScript(() => {
      const made: HTMLVideoElement[] = ((window as unknown as { __clips: HTMLVideoElement[] }).__clips = []), create = document.createElement.bind(document);
      document.createElement = ((name: string, options?: ElementCreationOptions) => { const e = create(name, options); if (e instanceof HTMLVideoElement) made.push(e); return e; }) as typeof document.createElement;
    });
    const clips = () => page.evaluate(() => (window as unknown as { __clips: HTMLVideoElement[] }).__clips.map((v) => ({ time: v.currentTime, paused: v.paused, ready: v.readyState >= 2 })));
    await page.goto("/animations/ascii-video/");
    await settle(page);
    await expect.poll(async () => { const all = await clips(); return all.length > 0 && all.every((v) => v.ready && v.paused); }, { timeout: 10_000 }).toBe(true);
    const before = await clips(), stage = page.locator("main canvas").first(), frame = () => stage.evaluate((c) => (c as HTMLCanvasElement).toDataURL()), first = await frame();
    await page.getByLabel("Contrast", { exact: true }).first().press("End");
    await expect.poll(frame, { timeout: 3_000 }).not.toBe(first);
    await page.waitForTimeout(800);
    expect((await clips()).map((v) => v.time)).toEqual(before.map((v) => v.time));
  });

  test("without reduced motion the stage runs and offers Pause", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "no-preference", viewport: { width: 1200, height: 900 } });
    const page = await context.newPage();
    await page.goto("/animations/medusa/");
    await expect(page.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
    await context.close();
  });
});

// The words of a template lie over its scene: they must never cover the button that stops it (WCAG 2.2.2).
test.describe("template Pause button", () => {
  for (const { slug } of TEMPLATES) {
    test(`a mouse can reach it: ${slug}`, async ({ page }) => {
      await page.goto(`/templates/${slug}/preview/`);
      const button = page.locator('button[aria-label$=" animation"]').first();
      for (const [width, height] of [[1440, 900], [768, 1024], [390, 844]]) {
        await page.setViewportSize({ width, height });
        await expect(button).toBeVisible();
        await expect.poll(() => button.evaluate((el) => {
          el.scrollIntoView({ block: "center" });
          const box = el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
        }), { message: `${width} × ${height}` }).toBe(true);
      }
    });
  }
});

// The New section shows the latest release while it counts as new, and gives way to a search or a filter.
test.describe("New section", () => {
  const shown = (page: Page) => page.locator("section[aria-labelledby=new] h3");

  test("Templates: the latest ones, and nothing twice", async ({ page }) => {
    const news = latest("template", TEMPLATES.map((t) => t.slug));
    await page.goto("/templates/");
    await expect(shown(page)).toHaveText(TEMPLATES.filter((t) => news.has(t.slug)).map((t) => t.name));
    await expect(page.locator("#all h3")).toHaveCount(TEMPLATES.length);
  });

  test("Templates: a theme filters, and the pictures switch the live window", async ({ page }) => {
    await page.goto("/templates/");
    const dark = TEMPLATES.filter((t) => t.tags.includes("dark")).map((t) => t.name).sort();
    await page.getByRole("group", { name: "Theme" }).getByRole("button", { name: /^Dark/ }).click();
    await expect(page.locator("#all h3")).toHaveCount(dark.length);
    expect((await page.locator("#all h3").allInnerTexts()).sort()).toEqual(dark);
    await expect(page).toHaveURL(/\?t=dark$/);
    await page.reload();
    await expect(page.locator("#all h3")).toHaveCount(dark.length);
    const shield = page.getByRole("list", { name: "Template on show" }).getByRole("button", { name: "Shield hero" });
    await shield.click();
    await expect(shield).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("iframe[title='Shield hero, live preview']")).toHaveCSS("opacity", "1");
  });

  test("Templates: one card runs while pointed at, and none under reduced motion", async ({ page }) => {
    const frames = page.locator("#all iframe"), card = page.locator("#all article");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/templates/");
    await card.nth(1).hover();
    await expect(frames).toHaveCount(1);
    await expect(frames).toHaveCSS("opacity", "1");
    await page.locator("#page-title").hover();
    await expect(frames).toHaveCount(0);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await card.nth(1).hover();
    await page.waitForTimeout(600);
    await expect(frames).toHaveCount(0);
  });

  for (const [path, label, name] of [["animations", "Animation on show", "Ringed planet"], ["components", "Component on show", "Signature pad"]]) {
    test(`${label}: the pictures switch the window`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(`/${path}/`);
      const pick = page.getByRole("list", { name: label }).getByRole("button", { name, exact: true }), top = page.locator("section[aria-labelledby=page-title]");
      await pick.click();
      await expect(pick).toHaveAttribute("aria-pressed", "true");
      await expect(top.getByRole("link", { name, exact: true })).toBeVisible();
      if (path === "animations") await expect(top.locator("canvas")).toBeVisible();
      expect(errors).toEqual([]);
    });
  }

  test("Components: hidden by a search and a category", async ({ page }) => {
    const news = latest("component", META.map((m) => m.slug));
    test.skip(!news.size, "nothing is new today");
    await page.goto("/components/");
    expect((await shown(page).allInnerTexts()).sort()).toEqual(META.filter((m) => news.has(m.slug)).map((m) => m.name).sort()); // one of them leads, large
    // Typing before the page is ready is lost, so type again until it takes.
    await expect(async () => {
      await page.getByLabel("Search components").fill("");
      await page.getByLabel("Search components").fill("chart");
      await expect(shown(page)).toHaveCount(0, { timeout: 1000 });
    }).toPass({ timeout: 15_000 });
    await page.getByLabel("Search components").fill("");
    await expect(shown(page)).toHaveCount(news.size);
    await page.getByRole("group", { name: "Category" }).getByRole("button").nth(1).click();
    await expect(shown(page)).toHaveCount(0);
  });

  test("Animations: the rest on request, and a piece's two cards never play together", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/animations/");
    const more = page.getByRole("button", { name: /^Show all \d+ new pieces$/ });
    test.skip(!(await shown(page).count()), "nothing is new today");
    if (await more.count()) {
      const all = Number(/\d+/.exec(await more.innerText())![0]);
      expect(await shown(page).count()).toBeLessThan(all);
      await more.click();
      await expect(shown(page)).toHaveCount(all);
      await page.getByRole("button", { name: "Show fewer" }).click();
      await expect(more).toBeVisible();
    }
    await shown(page).first().hover();
    await expect(page.locator("article").getByText("Live", { exact: true })).toHaveCount(1);
  });
});

// A link to a search or a filter opens the library with it on. The page itself is written without: it is applied once it runs.
test("a library's address keeps its search and its filters", async ({ page }) => {
  const charts = META.filter((m) => m.category === "data");
  await page.goto("/components/?c=data");
  await expect(page.getByRole("group", { name: "Category" }).getByRole("button", { pressed: true })).toHaveText(new RegExp(`^${CATEGORIES.data}`));
  await expect(page.locator("#library article")).toHaveCount(charts.length);
  await page.goto("/components/#q=weather card");
  await expect(page.getByLabel("Search components")).toHaveValue("weather card");
  await expect(page.locator("#library article h3").first()).toHaveText("Weather card");
  await page.goto("/animations/?s=blocks#q=koi pond");
  await expect(page.getByLabel("Search animations")).toHaveValue("koi pond");
  await expect(page.locator("#gallery article img").first()).toHaveAttribute("src", /koi-pond-blocks\.webp/);
});

test("the audio player fetches nothing until it plays, then starts where it was told to", async ({ page }) => {
  const music: string[] = [];
  page.on("request", (r) => { if (r.url().endsWith(".m4a")) music.push(r.url()); });
  await page.goto("/components/audio-player/");
  await settle(page);
  expect(music).toEqual([]);
  await page.getByRole("button", { name: /^Play/ }).first().click();
  await expect.poll(() => page.locator("audio").first().evaluate((a) => (a as HTMLAudioElement).currentTime)).toBeGreaterThan(7);
  expect(await page.locator("audio").first().evaluate((a) => (a as HTMLAudioElement).currentTime)).toBeLessThan(12);
});

// What a visitor waits for: cards are pictures, not a live page each, and no page carries the whole library's code.
test.describe("page weight", () => {
  test("template cards are pictures that exist", async ({ page, request }) => {
    await page.goto("/templates/");
    await expect(page.locator("#all img")).toHaveCount(TEMPLATES.length);
    await expect(page.locator("#all iframe")).toHaveCount(0);
    const files = await page.locator("#all img").evaluateAll((all) => (all as HTMLImageElement[]).flatMap((i) => i.srcset.split(", ").map((s) => s.split(" ")[0])));
    expect(files).toHaveLength(TEMPLATES.length * 2);
    for (const status of await Promise.all(files.map(async (f) => (await request.get(f)).status()))) expect(status).toBe(200);
  });

  test("a live preview takes over from its picture", async ({ page }) => {
    await page.goto("/templates/valley-hero/");
    await expect(page.locator("main iframe")).toHaveCSS("opacity", "1");
  });

  test("a plain page loads under 300 KB of scripts", async ({ request }) => {
    const html = await (await request.get("/about/")).text();
    const scripts = [...new Set(html.match(/\/_next\/static\/[^"\\]+\.js/g))];
    expect(scripts.length).toBeGreaterThan(0);
    const sizes = await Promise.all(scripts.map(async (s) => gzipSync(await (await request.get(s)).body()).length));
    expect(sizes.reduce((a, b) => a + b, 0) / 1024).toBeLessThan(300);
  });
});

test("search shows the highlighted result, filters by kind and opens it", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/license/");
  await page.getByRole("button", { name: /Search/ }).click();
  const panel = page.getByRole("dialog", { name: "Search AsciiUI" }), input = panel.getByRole("combobox"), options = panel.getByRole("option");
  await expect(options).toHaveCount(12);
  await input.fill("moon tonight");
  await expect(options.first()).toContainText("Moon tonight");
  await expect(panel.locator('img[src*="/posters/moon-tonight.webp"]')).toBeVisible();
  await input.fill("treemap");
  await panel.getByRole("button", { name: /^Components/ }).click();
  await expect(options.first()).toContainText("Treemap");
  await expect(panel.locator("[inert] pre").first()).toBeVisible();
  await input.fill("zzzz");
  await expect(panel.getByText("Nothing for “zzzz”")).toBeVisible();
  await input.fill("treemap");
  await input.press("Enter");
  await expect(page).toHaveURL(/\/components\/treemap\/$/);
  expect(errors).toEqual([]);
});
