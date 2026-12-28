// node scripts/tool-pictures.ts [--base=http://localhost:3000] — draws the picture of each tool that the other tools'
// pages link with (public/media/tools/), from the Tools page itself. On your machine, with a dev server running.
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { TOOLS } from "../src/lib/tools.ts";

const base = process.argv.find((a) => a.startsWith("--base="))?.slice(7) ?? "http://localhost:3000", out = join(process.cwd(), "public", "media", "tools"), W = 1120, H = 700;
mkdirSync(out, { recursive: true });
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 1400 }, deviceScaleFactor: 2 });
await page.goto(`${base}/tools/`);
await page.addStyleTag({ content: "nextjs-portal, header.sticky { display: none !important }" });
for (const t of TOOLS) {
  const section = page.locator(`section[aria-labelledby=${t.slug}]`), line = section.getByRole("slider");
  await section.scrollIntoViewIfNeeded();
  // The clip is all in characters; the picture stays half and half, without the handle and labels.
  if (await line.count()) { if (t.slug === "video-to-ascii") { await line.focus(); await page.keyboard.press("Home"); } await page.addStyleTag({ content: "[role=slider], span.pointer-events-none { visibility: hidden !important }" }); }
  await page.waitForTimeout(3000);
  const stage = await section.locator("canvas").first().boundingBox();
  const box = (await section.locator("canvas").first().locator("xpath=ancestor::div[contains(@class, 'rounded-xl')][1]").boundingBox())!, inset = 2;
  if (!stage) throw new Error(`${t.slug} shows no canvas`);
  // The middle of the stage (the lower part of a picture, where its subject is), in the cards' shape.
  const w = Math.min(box.width - inset * 2, ((box.height - inset * 2) * W) / H), h = (w * H) / W, drawing = t.slug === "text-to-ascii";
  const y = drawing ? Math.max(box.y + inset, stage.y + stage.height / 2 - h / 2) : box.y + box.height - inset - h;
  const file = join(tmpdir(), `${t.slug}-${process.pid}.png`);
  writeFileSync(file, await page.screenshot({ clip: { x: box.x + (box.width - w) / 2, y, width: w, height: Math.min(h, box.y + box.height - y) } }));
  execFileSync("cwebp", ["-quiet", "-q", "82", "-resize", String(W), "0", file, "-o", join(out, `${t.slug}.webp`)]);
  rmSync(file);
  console.log(`${t.slug}.webp`);
}
await browser.close();
