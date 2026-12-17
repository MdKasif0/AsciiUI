// pnpm stats — run on your machine before a deploy. Asks Umami how often each component and animation was copied in the
// last 30 days (copy_prompt, copy_install, copy_html, each with its slug) and writes src/data/popularity.json: an order
// and the top 10%, never the counts. The site shows "Most copied" and "Popular" only once there are 200 copies in all.
//
// Needs in .env.local (never committed):
//   UMAMI_API_KEY=...                  Umami Cloud: Settings → API keys (API access is on paid plans, not Hobby)
//   NEXT_PUBLIC_UMAMI_WEBSITE_ID=...   the same ID the tracker uses
//   UMAMI_API_URL=...                  optional: https://api.umami.is/v1 (default), or https://<your-umami>/api
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { META } from "../src/ascii/meta.ts";
import { pieceSlugs } from "../src/lib/animation-meta.ts";
import { registryName } from "../src/lib/install.ts";
import { COPY_EVENTS } from "../src/lib/analytics.ts";

const DAYS = 30, MIN_TOTAL = 200;
const root = process.cwd(), out = join(root, "src", "data", "popularity.json");
if (existsSync(join(root, ".env.local"))) process.loadEnvFile(join(root, ".env.local"));
const key = process.env.UMAMI_API_KEY, site = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
const api = (process.env.UMAMI_API_URL ?? "https://api.umami.is/v1").replace(/\/$/, "");
if (!key || !site) {
  console.error("pnpm stats needs UMAMI_API_KEY and NEXT_PUBLIC_UMAMI_WEBSITE_ID in .env.local (see the top of scripts/stats.ts).");
  process.exit(1);
}

// Events carry the slug; an animation whose slug is also a component's (Scramble reveal) sends its registry name.
const items = new Map<string, string>([
  ...META.map((m) => [m.slug, `component:${m.slug}`] as const),
  ...pieceSlugs().map((s) => [registryName("animation", s), `animation:${s}`] as const),
]);

const endAt = Date.now(), startAt = endAt - DAYS * 86_400_000;
const counts = new Map<string, number>();
for (const eventName of COPY_EVENTS) {
  // GET /websites/:id/event-data/values: the count of each value of one event property (Umami v3).
  const url = `${api}/websites/${site}/event-data/values?${new URLSearchParams({ startAt: String(startAt), endAt: String(endAt), eventName, propertyName: "slug" })}`;
  const res = await fetch(url, { headers: { Accept: "application/json", Authorization: `Bearer ${key}` } });
  if (!res.ok) { console.error(`Umami answered ${res.status} for ${eventName}: ${(await res.text()).slice(0, 200)}`); process.exit(1); }
  for (const row of (await res.json()) as { value: string; total: number | string }[]) {
    const item = items.get(row.value);
    if (item) counts.set(item, (counts.get(item) ?? 0) + Number(row.total));
  }
}

const total = [...counts.values()].reduce((a, b) => a + b, 0);
const ranked = [...counts.entries()].filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([k]) => k);
const popular = ranked.slice(0, Math.max(1, Math.ceil(items.size * 0.1)));
const ready = total >= MIN_TOTAL;
writeFileSync(out, JSON.stringify({ updated: new Date().toISOString().slice(0, 10), days: DAYS, ready, ranked, popular: ready ? popular : [] }, null, 2) + "\n");
console.log(`stats: ${ranked.length} of ${items.size} items copied in the last ${DAYS} days. ${ready ? `"Most copied" and "Popular" are on.` : `Under ${MIN_TOTAL} copies in all, so the site keeps both hidden.`} Wrote src/data/popularity.json.`);
