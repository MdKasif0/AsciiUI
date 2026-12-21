// What search engines get: old addresses answer with a 301 to a page that exists, copies made for tools say "noindex",
// and nothing in the sitemap does either.
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { redirects } from "../src/lib/redirects.ts";

test("old addresses redirect at the server", async ({ request }) => {
  for (const [from, to] of redirects(readFileSync("public/_redirects", "utf8"))) {
    const r = await request.get(from, { maxRedirects: 0 });
    expect(r.status(), from).toBe(301);
    expect(r.headers().location, from).toBe(to);
    expect((await request.get(to, { maxRedirects: 0 })).status(), to).toBe(200);
  }
});

test("copies for tools ask not to be listed", async ({ request }) => {
  for (const path of ["/components/box-card.md", "/animations/medusa.md", "/r/ascii-core.json", "/llms.txt", "/llms-full.txt", "/changelog.xml"]) {
    const r = await request.get(path);
    expect(r.status(), path).toBe(200);
    expect(r.headers()["x-robots-tag"], path).toBe("noindex");
  }
});

test("every page in the sitemap can be indexed", async ({ request }) => {
  const urls = [...(await (await request.get("/sitemap.xml")).text()).matchAll(/<loc>([^<]+)/g)].map((m) => m[1]);
  expect(urls.length).toBeGreaterThan(150);
  for (const url of urls) {
    const r = await request.get(new URL(url).pathname, { maxRedirects: 0 }), html = await r.text();
    expect(r.status(), url).toBe(200);
    expect(r.headers()["x-robots-tag"], url).toBeUndefined();
    expect(html, url).not.toContain('name="robots" content="noindex');
    expect(html, url).toContain(`rel="canonical" href="${url}"`);
  }
});
