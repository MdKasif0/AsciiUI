// The tools: every font draws the whole keyboard, every text export gives the art back when it is run, and the pages
// copy, save and convert as they say.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { toLines } from "../src/tools/art.ts";
import { toAnsi, toHtmlPage, toSvg, toText } from "../src/tools/export.ts";
import { FONTS, prepare } from "../src/tools/fonts.ts";
import { renderText, type TextOptions } from "../src/tools/render.ts";

const KEYBOARD = Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i)).join("");
const OPTIONS: TextOptions = { gap: 1, leading: 1, align: "left", max: 0, frame: "none", fill: "", ink: { mode: "gradient", from: "#ff0000", to: "#00ff00", dir: "across" }, type: { rows: 8, style: "sharp", family: "monospace" } };
const DRAWN = FONTS.filter((f) => !f.type);
const bare = (s: string) => s.split("\n").map((l) => l.replace(/[ \u2800]+$/, "")).join("\n").replace(/\n+$/, "");

test("every drawn font has the whole keyboard, in even rows", () => {
  for (const f of DRAWN) {
    if (f.id !== "code-morse") expect(prepare(KEYBOARD, f).missing, f.id).toEqual([]);
    for (const c of prepare(KEYBOARD, f).text) {
      const widths = new Set(f.draw(c, { gap: 1, fill: f.fill ?? "#" }).map((r) => [...r].length));
      expect(widths.size, `${f.id} ${c}`).toBe(1);
    }
  }
});

test("text exports give the same art back when they are run", async ({ page }) => {
  test.setTimeout(120_000);
  const hard = "A9 \\`$ {}\"\"\"'\n*/ --> ${b}\\";
  for (const f of DRAWN) {
    const { art } = renderText(hard, f, OPTIONS), want = toLines(art).join("\n");
    expect(execFileSync("node", ["-e", toText(art, "js")], { encoding: "utf8" }).slice(1, -2), `${f.id} js`).toBe(want);
    expect(execFileSync("sh", ["-c", toText(art, "shell")], { encoding: "utf8" }).slice(0, -1), `${f.id} shell`).toBe(want);
    const block = toText(art, "block");
    expect(block.indexOf("*/"), `${f.id} comment`).toBe(block.length - 2);
    expect(bare(toAnsi(art).replace(/\x1b\[[\d;]*m/g, "")), `${f.id} ansi`).toBe(bare(want));
    await page.setContent(toHtmlPage(art, { ink: "#ffffff", paper: "#000000" }, 'a "b" <c>'));
    expect(bare((await page.textContent("pre"))!), `${f.id} html`).toBe(bare(want));
    const svg = toSvg(art, { ink: "#ffffff", paper: null }, 'a "b" <c>');
    expect(await page.evaluate((s) => new DOMParser().parseFromString(s, "image/svg+xml").querySelector("parsererror"), svg), `${f.id} svg`).toBeNull();
    expect(svg, f.id).not.toMatch(/NaN|undefined/);
  }
});

test.describe("pages", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test("Text to ASCII draws what is typed, copies it and saves it", async ({ page }) => {
    await page.goto("/tools/text-to-ascii/#text=Ship+it&font=half");
    await expect(page.getByLabel("Your text")).toHaveValue("Ship it");
    await page.getByLabel("Your text").fill("Hey");
    const bar = page.getByRole("region", { name: "Copy or save" }), want = toText(renderText("Hey", FONTS.find((f) => f.id === "half")!, { ...OPTIONS, ink: { ...OPTIONS.ink, mode: "auto" } }).art);
    await bar.getByRole("button", { name: "Copy", exact: true }).click();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(want);
    const [txt] = await Promise.all([page.waitForEvent("download"), bar.getByRole("button", { name: "TXT file" }).click()]);
    expect(txt.suggestedFilename()).toBe("ascii-hey.txt");
    expect(readFileSync((await txt.path())!, "utf8")).toBe(`${want}\n`);
    const [png] = await Promise.all([page.waitForEvent("download"), bar.getByRole("button", { name: "PNG file" }).click()]);
    expect(readFileSync((await png.path())!).subarray(1, 4).toString()).toBe("PNG");
  });

  test("Image to ASCII draws a dropped picture and copies it as text", async ({ page }) => {
    await page.goto("/tools/image-to-ascii/");
    await page.locator("label input[type=file]").first().setInputFiles(join(process.cwd(), "public/media/studio-ring.jpg"));
    await expect(page.getByText("put studio-ring.jpg in your site")).toBeVisible();
    await expect.poll(async () => {
      await page.getByRole("button", { name: /^(Copy as text|✓ Copied)$/ }).click();
      return new Set(await page.evaluate(() => navigator.clipboard.readText())).size;
    }).toBeGreaterThan(12);
  });

  test("Video to ASCII starts Python, converts a dropped clip and saves it", async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto("/tools/video-to-ascii/");
    const save = page.getByRole("region", { name: "Take it" }), html = save.getByRole("button", { name: "Web page (HTML)" });
    await expect(html).toBeEnabled({ timeout: 60_000 });
    await page.locator("input[type=file]").setInputFiles(join(process.cwd(), "public/media/ascii-video-demo.mp4"));
    await expect(page.getByText("ascii-video-demo.mp4", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Braille" }).click();
    await expect.poll(async () => {
      await save.getByRole("button", { name: /^(Copy frame as text|✓ Copied)$/ }).click();
      return /[\u2801-\u28ff]/.test(await page.evaluate(() => navigator.clipboard.readText()));
    }, { timeout: 20_000 }).toBe(true);
    await expect(html).toBeEnabled();
    const [file] = await Promise.all([page.waitForEvent("download", { timeout: 60_000 }), html.click()]);
    expect(file.suggestedFilename()).toBe("ascii-video-demo-ascii.html");
    // The saved page plays on its own: its canvas holds more than one colour.
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setContent(readFileSync((await file.path())!, "utf8"));
    await expect.poll(() => page.evaluate(() => {
      const c = document.querySelector("canvas")!, d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data, seen = new Set<number>();
      for (let i = 0; i < d.length; i += 4000) seen.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
      return seen.size;
    })).toBeGreaterThan(20);
    expect(errors).toEqual([]);
  });

  test("a picture dropped on Video to ASCII is turned away with a reason", async ({ page }) => {
    await page.goto("/tools/video-to-ascii/");
    await page.locator("input[type=file]").setInputFiles(join(process.cwd(), "public/media/studio-ring.jpg"));
    await expect(page.getByText("This tool takes videos")).toBeVisible();
  });

  test("the Tools page has a working before and after, and draws what is typed", async ({ page }) => {
    await page.goto("/tools/");
    const line = page.getByRole("slider", { name: /Image to ASCII/ });
    await line.focus();
    await page.keyboard.press("ArrowRight");
    await expect(line).toHaveAttribute("aria-valuenow", "55");
    await page.getByRole("button", { name: "Round dots" }).click();
    await expect(page.getByRole("button", { name: "Round dots" })).toHaveAttribute("aria-pressed", "true");
    await page.getByLabel("Your text").fill("Hey");
    await page.getByRole("button", { name: "Shadow" }).click();
    await expect(page.getByRole("img", { name: "Hey in the Shadow font" })).toBeVisible();
    await page.getByLabel("Your text").fill("Привет");
    await expect(page.getByText("Open the tool to set this in a real typeface.")).toBeVisible();
  });

  test("/convert/ sends visitors to Image to ASCII", async ({ page }) => {
    await page.goto("/convert/");
    await page.waitForURL("**/tools/image-to-ascii/");
  });
});
