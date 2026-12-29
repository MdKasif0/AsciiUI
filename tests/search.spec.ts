// What search engines get: every page can be found, read whole and told apart from the others; old addresses answer with
// a 301 to a page that exists; copies made for tools say "noindex", and nothing in the sitemap does.
import { readFileSync } from "node:fs";
import { expect, test, type APIRequestContext } from "@playwright/test";
import { ANIMATION_PAGES, COMPONENT_PAGES } from "../src/lib/categories.ts";
import { redirects } from "../src/lib/redirects.ts";

const RULES = redirects(readFileSync("public/_redirects", "utf8"));
/** Every page in the sitemap, by its path. */
const paths = async (request: APIRequestContext) => [...(await (await request.get("/sitemap.xml")).text()).matchAll(/<loc>([^<]+)/g)].map((m) => new URL(m[1]).pathname);
/** Runs `check` on every page's HTML, a few at a time. */
async function everyPage(request: APIRequestContext, check: (path: string, html: string) => void) {
  const queue = await paths(request);
  expect(queue.length).toBeGreaterThan(290);
  await Promise.all(Array.from({ length: 8 }, async () => { for (let p; (p = queue.shift()); ) check(p, await (await request.get(p, { maxRedirects: 0 })).text()); }));
}
const text = (html: string) => html.replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const meta = (html: string, name: string) => text(new RegExp(`<meta name="${name}" content="([^"]*)"`).exec(html)?.[1] ?? "");

test("old addresses redirect at the server", async ({ request }) => {
  for (const [from, to] of RULES) {
    const r = await request.get(from, { maxRedirects: 0 });
    expect(r.status(), from).toBe(301);
    expect(r.headers().location, from).toBe(to);
    expect((await request.get(to, { maxRedirects: 0 })).status(), to).toBe(200);
  }
});

test("copies for tools ask not to be listed", async ({ request }) => {
  for (const path of ["/components/box-card.md", "/animations/medusa.md", "/r/ascii-core.json", "/llms.txt", "/llms-full.txt", "/changelog.xml", "/prompts/box-card.txt", "/search.json"]) {
    const r = await request.get(path);
    expect(r.status(), path).toBe(200);
    expect(r.headers()["x-robots-tag"], path).toBe("noindex");
  }
});

test("every page in the sitemap can be indexed", async ({ request }) => {
  for (const path of await paths(request)) {
    const r = await request.get(path, { maxRedirects: 0 }), html = await r.text();
    expect(r.status(), path).toBe(200);
    expect(r.headers()["x-robots-tag"], path).toBeUndefined();
    expect(html, path).not.toContain('name="robots" content="noindex');
    expect(meta(html, "robots"), path).toContain("max-image-preview:large");
    expect(html, path).toContain(`rel="canonical" href="https://asciiui.site${path}"`);
  }
});

test("each page fits in what Google reads, and has a title, a description and a heading of its own", async ({ request }) => {
  const titles = new Map<string, string>(), descriptions = new Map<string, string>();
  await everyPage(request, (path, html) => {
    // Google reads the first 2 MB of a page and no more.
    expect(Buffer.byteLength(html), `${path}, bytes of HTML`).toBeLessThan(1_900_000);
    const title = text(/<title>([^<]*)<\/title>/.exec(html)?.[1] ?? ""), description = meta(html, "description");
    // Longer ones are cut in results. The shortest say too little to be picked.
    expect(title.length, `${path}: ${title}`).toBeGreaterThan(14);
    expect(title.length, `${path}: ${title}`).toBeLessThanOrEqual(65);
    expect(description.length, `${path}: ${description}`).toBeGreaterThan(80);
    expect(description.length, `${path}: ${description}`).toBeLessThanOrEqual(165);
    expect(titles.get(title), `${path} has the same title`).toBeUndefined();
    expect(descriptions.get(description), `${path} has the same description`).toBeUndefined();
    titles.set(title, path); descriptions.set(description, path);
    expect(html.match(/<h1[ >]/g)?.length, `${path}, its h1`).toBe(1);
  });
});

test("the facts pages give search engines are valid, and no link takes a detour", async ({ request }) => {
  const old = new Set(RULES.map(([from]) => from)), known = new Set(await paths(request));
  await everyPage(request, (path, html) => {
    for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      const data = JSON.parse(json) as { "@context": string; "@graph"?: { "@type": string; url?: string; itemListElement?: { position: number; item: string }[] }[] };
      expect(data["@context"], path).toBe("https://schema.org");
      const trail = data["@graph"]?.find((g) => g["@type"] === "BreadcrumbList")?.itemListElement;
      if (trail) expect(trail.map((t) => t.item).at(-1), `${path}, the end of its breadcrumbs`).toBe(`https://asciiui.site${path}`);
      for (const t of trail ?? []) expect(known.has(new URL(t.item).pathname), `${path}: ${t.item}`).toBe(true);
    }
    for (const [, href] of html.matchAll(/<a [^>]*href="(\/[^"#?]*)/g)) {
      expect(old.has(href), `${path} links to ${href}, which has moved`).toBe(false);
      expect(/\/$|\.\w+$/.test(href), `${path} links to ${href}, without its last slash`).toBe(true);
    }
  });
});

test("the categories have pages, linked from the library, the footer and what they hold", async ({ request }) => {
  const read = async (path: string) => (await request.get(path)).text(), about = await read("/about/");
  for (const [parent, pages] of [["components", COMPONENT_PAGES], ["animations", ANIMATION_PAGES]] as const) {
    const library = await read(`/${parent}/`);
    for (const { slug, questions } of Object.values(pages)) {
      const path = `/${parent}/${slug}/`, html = await read(path);
      const cards = [...html.matchAll(/<a [^>]*class="(?:[^"]* )?after:absolute[^>]*>/g)].map(([a]) => /href="([^"]+)"/.exec(a)?.[1]), first = cards.find((href) => href?.startsWith(`/${parent}/`));
      expect(library, path).toContain(`href="${path}"`);
      for (const { q } of questions) expect(text(html), path).toContain(q);
      expect(first, `${path}, its first card`).toBeTruthy();
      expect(await read(first!), `${first} leads back`).toContain(`href="${path}"`);
    }
  }
  expect(about).toContain('href="/animations/hero-backgrounds/"');
  expect(about).toContain('href="/components/loaders/"');
});

test("the sitemap gives each page a day and each animation its picture", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text(), entries = xml.split("<url>").slice(1);
  for (const e of entries) expect(/<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/.exec(e)?.[1], e).toBeTruthy();
  const picture = /<loc>https:\/\/asciiui\.site\/animations\/koi-pond\/<\/loc>[\s\S]*?<image:loc>https:\/\/asciiui\.site([^<]+)/.exec(xml)?.[1];
  expect(picture).toMatch(/^\/posters\/koi-pond\.webp/);
  expect((await request.get(picture!)).status()).toBe(200);
  // The page shows that very picture, with words.
  const html = await (await request.get("/animations/koi-pond/")).text();
  expect(html).toMatch(new RegExp(`<img src="${picture!.replace(/[.?]/g, "\\$&")}"[^>]* alt="Koi pond, [^"]{20,}"`));
});
