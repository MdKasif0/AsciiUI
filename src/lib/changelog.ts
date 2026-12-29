// CHANGELOG.md, read into releases for /changelog and /changelog.xml (scripts/feeds.ts). Server and scripts only.
//
// The file's shape: "## <date> — <title>" per release, newest first (a date is YYYY-MM-DD or YYYY-MM), then "- " items
// whose lines may wrap. Inline: **bold**, `code` and [text](url). Code that names a page of the site (`/install/`,
// `/components/box-card/`) becomes a link to it; other paths (`/r`, `/v1`) stay plain code.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { animationPage, componentPage } from "./categories.ts";
import { redirects } from "./redirects.ts";

export type Inline = { kind: "text" | "bold" | "code"; text: string; href?: string };
export type Release = { id: string; date: string; title: string; items: Inline[][] };

const HEAD = /^## (\d{4}-\d{2}(?:-\d{2})?) — (.+)$/;

/** Where pages that moved are now: a link goes straight there, not through a redirect. */
const moved = () => new Map(redirects(readFileSync(join(process.cwd(), "public", "_redirects"), "utf8")).map(([from, to]) => [from, to]));

/** The page a path names, with its trailing slash, or undefined when the path isn't a page of this site. */
export function pagePath(path: string): string | undefined {
  if (!/^\/[a-z0-9/_-]*$/i.test(path)) return undefined;
  const p = path.replace(/\/+$/, ""), src = join(process.cwd(), "src"), now = moved().get(`${p}/`);
  if (now) return now;
  const [, kind, slug, extra] = p.split("/");
  const page = !p || existsSync(join(src, "app", p, "page.tsx"))
    || (!extra && kind === "components" && !!slug && (existsSync(join(src, "ascii", `${slug}.tsx`)) || !!componentPage(slug)))
    || (!extra && kind === "animations" && !!slug && (existsSync(join(src, "animations", "pieces", `${slug}.tsx`)) || !!animationPage(slug)));
  return page ? `${p}/` : undefined;
}

/** Text to inline parts: [text](url), **bold**, `code`. */
export function inline(text: string): Inline[] {
  const out: Inline[] = [];
  const re = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|`([^`]+)`/g;
  let last = 0;
  for (let m: RegExpExecArray | null; (m = re.exec(text)); last = re.lastIndex) {
    if (m.index > last) out.push({ kind: "text", text: text.slice(last, m.index) });
    if (m[1]) out.push({ kind: "text", text: m[1], href: m[2] });
    else if (m[3]) out.push({ kind: "bold", text: m[3] });
    else {
      // A site path in code (no placeholder in it) is a link to that page.
      const code = m[4];
      out.push({ kind: "code", text: code, href: pagePath(code) });
    }
  }
  if (last < text.length) out.push({ kind: "text", text: text.slice(last) });
  return out;
}

export function parseChangelog(md: string): Release[] {
  const releases: Release[] = [];
  let item: string[] | null = null;
  const flush = () => { if (item && releases.length) releases[releases.length - 1].items.push(inline(item.join(" "))); item = null; };
  for (const raw of md.split("\n")) {
    const line = raw.trimEnd(), head = HEAD.exec(line);
    if (head) {
      flush();
      const [, date, title] = head;
      const base = `${date}-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
      releases.push({ id: base, date, title, items: [] });
    } else if (line.startsWith("- ")) { flush(); item = [line.slice(2)]; }
    else if (item && /^\s+\S/.test(line)) item.push(line.trim());
    else flush();
  }
  flush();
  return releases;
}

export const readChangelog = () => parseChangelog(readFileSync(join(process.cwd(), "CHANGELOG.md"), "utf8"));

/** "17 December 2026", or "December 2026" for a month. */
export function longDate(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  const month = new Date(Date.UTC(y, m - 1, 1)).toLocaleString("en-GB", { month: "long", timeZone: "UTC" });
  return d ? `${d} ${month} ${y}` : `${month} ${y}`;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** One item as HTML, with links made absolute, for the feed. */
export function itemHtml(parts: Inline[], site: string) {
  return parts.map((p) => {
    const body = p.kind === "bold" ? `<strong>${esc(p.text)}</strong>` : p.kind === "code" ? `<code>${esc(p.text)}</code>` : esc(p.text);
    return p.href ? `<a href="${esc(p.href.startsWith("/") ? site + p.href : p.href)}">${body}</a>` : body;
  }).join("");
}

/** RSS 2.0 for /changelog.xml: one item per release, newest first. */
export function changelogRss(releases: Release[], site: string) {
  const items = releases.map((r) => {
    const [y, m, d] = r.date.split("-").map(Number);
    const html = `<ul>${r.items.map((i) => `<li>${itemHtml(i, site)}</li>`).join("")}</ul>`;
    return `    <item>
      <title>${esc(r.title)}</title>
      <link>${site}/changelog/#${r.id}</link>
      <guid isPermaLink="true">${site}/changelog/#${r.id}</guid>
      <pubDate>${new Date(Date.UTC(y, m - 1, d || 1, 12)).toUTCString()}</pubDate>
      <description><![CDATA[${html.replace(/]]>/g, "]]]]><![CDATA[>")}]]></description>
    </item>`;
  }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>AsciiUI changelog</title>
    <link>${site}/changelog/</link>
    <atom:link href="${site}/changelog.xml" rel="self" type="application/rss+xml" />
    <description>New ASCII components and animations, and what changed on asciiui.site.</description>
    <language>en</language>
${items}
  </channel>
</rss>
`;
}
