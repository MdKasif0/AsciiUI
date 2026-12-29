// Demo data for the site's previews of the data components. Site only: it is never copied into a user's project.
// The components themselves take real data in props and show an empty state without it, so they never invent numbers.
// Deterministic (a hash, no Math.random or Date.now), so the server and the browser draw the same thing.

const hash = (a: number, b: number) => {
  let h = Math.imul(a, 374761393) + Math.imul(b, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const DAY = 86_400_000;
const END = Date.UTC(2026, 11, 12); // a fixed last day, so the grid never changes between builds
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);

/** A year of commits: quiet weekends, busier weeks before releases, a holiday gap. */
function contributions() {
  return Array.from({ length: 365 }, (_, i) => {
    const t = END - (364 - i) * DAY, wd = new Date(t).getUTCDay(), weekend = wd === 0 || wd === 6;
    const rush = Math.sin((i / 365) * Math.PI * 8) > 0.55 ? 2 : 1, off = i > 200 && i < 214;
    const r = hash(i, 3), count = off ? 0 : r < (weekend ? 0.6 : 0.18) ? 0 : Math.round((1 + hash(i, 9) * (weekend ? 2 : 7)) * rush);
    return { date: iso(t), count };
  });
}

/** 90 days of a service: three degraded days and one outage. */
function uptime() {
  return Array.from({ length: 90 }, (_, i) => ({ date: iso(END - (89 - i) * DAY), status: i === 61 ? "down" : [17, 44, 62].includes(i) ? "degraded" : "up" }));
}

/** Sample data: weekly downloads (thousands) of twelve made-up plugins, 2015 to 2026, on S-curves that cross. */
function race() {
  const names = ["quill", "tarn", "fennel", "kestrel", "cobble", "marrow", "brine", "sprocket", "thimble", "lumen", "pallet", "drift"];
  const years = Array.from({ length: 12 }, (_, i) => String(2015 + i));
  const data = names.map((label, n) => {
    const peak = 40 + hash(n, 1) * 260, mid = hash(n, 2) * 11, rate = 0.5 + hash(n, 4) * 0.9, fade = n % 5 === 1 ? 0.12 : 0;
    return { label, values: years.map((_, y) => Math.round((peak / (1 + Math.exp(-rate * (y - mid)))) * (1 - fade * Math.max(0, y - mid - 2)) * 10) / 10) };
  });
  return { data, periods: years };
}

/** Sample data: response times (ms) that are roughly log-normal, from a hash, for five made-up services. */
export const LATENCY_SERVICES = [["edge", 18, 0.35], ["api", 42, 0.4], ["auth", 66, 0.3], ["search", 118, 0.6], ["billing", 190, 0.4]] as const;
export function latencySample(service: number, i: number) {
  const [, median, spread] = LATENCY_SERVICES[service];
  const u = Math.max(1e-6, hash(service * 7919 + i, 11)), v = hash(service * 7919 + i, 12);
  return Math.round(median * Math.exp(spread * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)));
}

/** Sample data: 60 trading days of a made-up ticker, a seeded random walk with a dip and a recovery. */
function candles() {
  let c = 84.2;
  return Array.from({ length: 60 }, (_, i) => {
    const o = c, drift = i < 22 ? 0.25 : i < 34 ? -0.9 : 0.55;
    c = Math.round((o + drift + (hash(i, 21) - 0.5) * 3.2) * 100) / 100;
    const h = Math.round((Math.max(o, c) + hash(i, 22) * 1.6) * 100) / 100, l = Math.round((Math.min(o, c) - hash(i, 23) * 1.6) * 100) / 100;
    return { t: END - (59 - i) * DAY, o, h, l, c, v: Math.round(400_000 + hash(i, 24) * 900_000 + Math.abs(c - o) * 250_000) };
  });
}

/** Sample data: log lines from a made-up app, mostly info, some warnings, the odd error, every 0.4 to 1.6 s. */
const LOG_START = Date.UTC(2026, 11, 12, 9, 41, 7, 120);
const LOG_TEMPLATES: [level: string, source: string, msg: (n: number) => string][] = [
  ["info", "api", (n) => `GET /v1/orders/${4100 + n} 200 in ${18 + (n % 7) * 9} ms`],
  ["info", "worker", (n) => `job mail.send done: ${1 + (n % 4)} messages`],
  ["info", "api", (n) => `POST /v1/cart 201 in ${31 + (n % 5) * 6} ms`],
  ["info", "edge", (n) => `cache hit ratio 0.${90 + (n % 9)}`],
  ["warn", "db", (n) => `slow query ${640 + (n % 6) * 55} ms on orders_by_day`],
  ["info", "worker", (n) => `picked up export.csv for team ${200 + (n % 30)}`],
  ["info", "api", () => "health check ok"],
  ["warn", "billing", (n) => `retrying webhook delivery (${2 + (n % 3)}/5)`],
  ["error", "billing", () => "card processor timed out after 10 s"],
  ["info", "api", (n) => `GET /v1/products?page=${1 + (n % 6)} 200 in ${12 + (n % 4) * 5} ms`],
];
export function logLine(i: number) {
  const k = i % 17 === 11 ? 8 : i % 9 === 4 ? 4 : i % 13 === 6 ? 7 : [0, 1, 2, 3, 5, 6, 9][Math.floor(hash(i, 33) * 7)];
  const [level, source, msg] = LOG_TEMPLATES[k];
  return { t: LOG_START + i * 1000 + Math.floor(hash(i, 34) * 600), level, source, msg: msg(i) };
}

/** Sample data: four dashboard numbers with a fortnight of history each. */
function stats() {
  const series = (base: number, trend: number, k: number) => Array.from({ length: 14 }, (_, i) => Math.round(base * (1 + trend * i + (hash(i, k) - 0.5) * 0.12)));
  return [
    { label: "Revenue", value: 48230, unit: "USD", delta: 12.4, series: series(40000, 0.014, 41) },
    { label: "Active users", value: 3184, delta: 4.1, series: series(3000, 0.004, 42) },
    { label: "Churn", value: 2.4, unit: "%", delta: -8.2, lowerIsBetter: true, series: series(26, -0.006, 43) },
    { label: "p95 latency", value: 182, unit: "ms", delta: 6.5, lowerIsBetter: true, series: series(170, 0.005, 44) },
  ];
}

/** Sample data: twelve made-up companies over four years, engineers (log) against deploys a week, sized by revenue. */
function teams() {
  const names = ["Pollen", "Granary", "Wicket", "Lantern", "Ferro", "Bramble", "Quay", "Tessel", "Orrery", "Sable", "Kiln", "Mosaic"];
  const groups = ["startups", "scale-ups", "enterprise"];
  return ["2023", "2024", "2025", "2026"].map((name, y) => ({
    name,
    points: names.map((label, n) => {
      const g = n % 3, size0 = [4, 30, 220][g] * (0.6 + hash(n, 51)), grow = 1 + (0.15 + hash(n, 52) * 0.5) * (2 - g * 0.6);
      const x = Math.round([8, 90, 900][g] * (0.5 + hash(n, 53)) * grow ** y), pace = [6, 14, 9][g] * (0.6 + hash(n, 54) * 0.9);
      return { label, group: groups[g], x, y: Math.round(pace * (1 + y * (0.35 - g * 0.12)) * 10) / 10, size: Math.round(size0 * grow ** y) };
    }),
  }));
}

/** Sample data: ten edge regions (real cities, made-up traffic) and the links between them. */
const REGIONS = [
  { label: "Virginia", lat: 38.9, lon: -77.4, weight: 12 }, { label: "Oregon", lat: 45.6, lon: -122.7, weight: 7 },
  { label: "São Paulo", lat: -23.5, lon: -46.6, weight: 4 }, { label: "Frankfurt", lat: 50.1, lon: 8.7, weight: 10 },
  { label: "London", lat: 51.5, lon: -0.1, weight: 8 }, { label: "Mumbai", lat: 19.1, lon: 72.9, weight: 5 },
  { label: "Singapore", lat: 1.35, lon: 103.8, weight: 9 }, { label: "Tokyo", lat: 35.7, lon: 139.7, weight: 8 },
  { label: "Sydney", lat: -33.9, lon: 151.2, weight: 3 }, { label: "Johannesburg", lat: -26.2, lon: 28.0, weight: 2 },
];

/** Sample data: a made-up shop's request path, with one service struggling and one down. */
const SHOP_NODES = [
  { id: "web", label: "Browser", sub: "storefront" }, { id: "edge", label: "Edge", sub: "cache, WAF" }, { id: "api", label: "API", sub: "3 pods" },
  { id: "auth", label: "Auth", sub: "sessions" }, { id: "db", label: "Postgres", sub: "primary" }, { id: "queue", label: "Queue", sub: "jobs", status: "warn" },
  { id: "search", label: "Search", sub: "index", status: "down" },
];
export const SHOP_FLOW = {
  nodes: SHOP_NODES,
  edges: [{ from: "web", to: "edge", rps: 1200 }, { from: "edge", to: "api", rps: 420 }, { from: "api", to: "auth", rps: 380 }, { from: "api", to: "db", rps: 260 }, { from: "api", to: "queue", rps: 40 }, { from: "api", to: "search", rps: 90 }],
};

/** Sample data: a canary whose error rate climbs past its limit at the 50% step. */
const gateSeries = (base: number, drift: number, jump: number, k: number) => Array.from({ length: 20 }, (_, i) => Math.round((base + drift * i + (i >= 13 ? jump : 0) + (hash(i, k) - 0.5) * base * 0.2) * 100) / 100);

/** Sample data: a short, made-up release history on four branches, newest first. */
const HISTORY = [
  ["e41b9c7", ["a90d2f3", "77c3e01"], "main", "Merge fix/login-redirect", "Ines", "v1.4.1"],
  ["77c3e01", ["a90d2f3"], "fix/login-redirect", "Keep the return path after sign-in", "Tomas"],
  ["a90d2f3", ["5d0e6b8", "c2f8a14"], "main", "Merge feat/search", "Ines", "v1.4.0"],
  ["c2f8a14", ["8b17f50"], "feat/search", "Highlight matches in results", "Priya"],
  ["5d0e6b8", ["3e9a7c2"], "main", "Update dependencies", "Ines"],
  ["8b17f50", ["0f4d2e9"], "feat/search", "Search the docs index as you type", "Priya"],
  ["3e9a7c2", ["9c6b1a4", "61a0f3d"], "main", "Merge docs/install", "Ines"],
  ["61a0f3d", ["9c6b1a4"], "docs/install", "Add the script-tag guide", "Wen"],
  ["0f4d2e9", ["9c6b1a4"], "feat/search", "Index page titles and headings", "Priya"],
  ["9c6b1a4", ["2a85d10"], "main", "Tighten the header on phones", "Tomas", "v1.3.0"],
  ["2a85d10", ["f03c7b6"], "main", "Fix copy button focus ring", "Wen"],
  ["f03c7b6", [], "main", "First public release", "Ines", "v1.0.0"],
].map(([id, parents, branch, message, author, tag]) => ({ id, parents, branch, message, author, ...(tag ? { tag } : {}) }));

/** Sample data: 30 days of visits to a made-up site from two sources. More days than shown, so the preview can roll on. */
export const VISITS = Array.from({ length: 90 }, (_, i) => {
  const wave = Math.sin(i / 4.2) * 260 + Math.sin(i / 1.7) * 90, weekend = i % 7 > 4 ? -180 : 0;
  return { label: new Date(Date.UTC(2026, 10, 1) + i * DAY).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric" }), search: Math.round(1180 + wave + weekend + hash(i, 71) * 130), direct: Math.round(610 + Math.sin(i / 5.5 + 2) * 170 + hash(i, 72) * 90) };
});
export const visits = (from: number) => { const v = VISITS.slice(from, from + 30); return { labels: v.map((d) => d.label), series: [{ name: "Search", values: v.map((d) => d.search) }, { name: "Direct", values: v.map((d) => d.direct) }] }; };

/** Invoices for the data table's demo. */
const INVOICES = ([["INV-101", "2026-11-20", "Paid", 840], ["INV-102", "2026-11-27", "Paid", 3200], ["INV-103", "2026-12-01", "Overdue", 460], ["INV-104", "2026-12-04", "Paid", 1280], ["INV-105", "2026-12-11", "Overdue", 2150], ["INV-106", "2026-12-18", "Sent", 975], ["INV-107", "2027-01-08", "Sent", 1640], ["INV-108", "2027-01-08", "Sent", 320], ["INV-109", "2027-01-15", "Draft", 2480], ["INV-110", "2027-01-15", "Draft", 1110]] as const)
  .map(([id, due, state, amount]) => ({ id, due, state, amount }));

/** A signature written by hand as points, filled in to a smooth line that is heavier going down, for the signature pad's demo. */
const written = (points: [number, number][]): [number, number, number][] => points.slice(0, -1).flatMap((_, i) => {
  const at = (k: number) => points[Math.max(0, Math.min(points.length - 1, k))], [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  return [0, 0.25, 0.5, 0.75].map((t): [number, number, number] => {
    const mix = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
    return [+mix(0).toFixed(2), +mix(1).toFixed(2), c[1] > b[1] + 0.3 ? 0.9 : 0.25];
  });
});
const SIGNATURE = [
  written([[4.4, 3.4], [5.6, 3.2], [7, 2.1], [7.2, 1], [6.4, 0.9], [5.7, 2.4], [5, 4.6], [4.2, 6.3], [3.2, 6.8], [3.1, 6.1], [4.2, 6], [5.8, 6.7], [7.2, 6.8], [8.4, 6], [8.9, 5.1], [8.3, 4.8], [7.8, 5.7], [8.2, 6.7], [9.2, 6.7], [10.1, 5.6], [10.5, 5], [10.4, 6.7], [10.7, 5.8], [11.5, 5], [11.9, 5.5], [11.7, 6.6], [12.4, 6.7], [13.3, 5.7], [14.1, 5], [13.3, 5], [12.9, 6], [13.4, 6.8], [14.2, 5.9], [14.4, 5.1], [14.2, 6.4], [14.8, 6.8], [15.7, 6]]),
  written([[18.6, 1.3], [18.1, 3.2], [17.4, 5.4], [16.9, 7]]),
  written([[21.6, 1], [21, 3], [20.3, 5.2], [20, 6.8], [20.6, 6.9], [21.4, 6]]),
  written([[16.7, 4.5], [18.2, 3.9], [20.2, 3.7], [21.9, 4.3], [22.3, 5.4], [21.6, 6.4], [22.2, 6.9], [23, 6.1], [22.8, 5.1], [22.1, 5.3], [23.4, 5.6], [24.8, 3.2], [25, 1.7], [24.4, 2], [24, 4.6], [24.1, 6.6], [25, 6.7], [25.9, 4.8], [26.5, 2.6], [26, 4.8], [25.9, 6.5], [26.8, 6.8], [28.4, 5.6]]),
  written([[24.9, 3.9], [26.4, 3.6], [28, 3.5]]),
];
/** Weekly groups of readers who thin out as real ones do: quickly at first, then slowly, a little better for the later groups. */
const COHORTS = ["5 Oct", "12 Oct", "19 Oct", "26 Oct", "2 Nov", "9 Nov", "16 Nov", "23 Nov"].map((label, i) => {
  const size = [820, 764, 905, 688, 1040, 932, 871, 1106][i];
  return { label, size, kept: Array.from({ length: 8 - i }, (_, w) => Math.round(size * (0.3 + i * 0.012 + 0.36 / (w + 1.15) ** 0.9 + (((i * 5 + w * 3) % 7) - 3) * 0.007))) };
});

/** One view drawn twice at the same size: as a pencil outline, and finished. For the compare slider. */
function views(): [string, string] {
  const W = 72, H = 24, SHORE = 16, sun = (x: number, y: number) => Math.hypot((x - 53) * 0.55, y - 5), pane = (x: number, y: number) => y === 14 && [29, 30, 34, 35].includes(x), roof: Record<number, number> = { 12: 7, 11: 5, 10: 3 };
  const far = (x: number) => 12 - 7 * Math.max(0, 1 - Math.abs(x - 19) / 15) - 5 * Math.max(0, 1 - Math.abs(x - 39) / 12) - 0.5 * Math.sin(x * 0.9) * (Math.abs(x - 19) > 2 ? 1 : 0), near = (x: number) => 14.6 - 3.6 * Math.exp(-(((x - 66) / 12) ** 2)) - 2.4 * Math.exp(-(((x - 2) / 9) ** 2)) + Math.sin(x * 0.6) * 0.2;
  const hut = (x: number, y: number) => (x >= 27 && x <= 37 && y >= 13 && y <= 15 ? "wall" : Math.abs(x - 32) <= (roof[y] ?? -1) ? "roof" : "");
  const paint = (x: number, y: number): string => {
    if (hut(x, y)) return hut(x, y) === "roof" ? "#" : pane(x, y) ? "@" : "=";
    if (y >= SHORE) {
      // The lake: what stands above it, upside down and broken by ripples, and a path of light under the sun.
      const d = y - SHORE, up = paint(x + Math.round(Math.sin(d * 1.9) * 0.9), 2 * SHORE - 1 - y), k = up === "@" ? 0 : up === "#" ? 1 : up === "*" || up === "+" ? 2 : 3;
      if (Math.abs(x - 53 + Math.sin(d * 2) * 1.5) < 2.6 + d * 0.35 && (d % 2 === 0 || hash(x, y) > 0.5)) return d < 2 ? "#" : "=";
      return " .'".includes(up) ? (hash(x >> 2, y) > 0.72 ? "-" : " ") : (d % 2 ? "=-:." : "+=- ")[k];
    }
    if (y >= near(x)) return hash(x, y) > 0.6 ? "*" : "+";
    if (y >= far(x)) { const lit = far(x + 1) > far(x - 1); return y - far(x) < 2.2 && far(x) < 8.5 ? (lit ? "@" : "%") : lit ? (hash(x - y + 99, 7) > 0.55 ? "=" : "-") : hash(x + y, 9) > 0.6 ? ":" : "."; }
    return sun(x, y) < 2.6 ? "@" : sun(x, y) < 3.9 ? "'" : hash(x * 3, y * 5) > 0.985 ? "." : " ";
  };
  const edge = (h: (x: number) => number, x: number, y: number) => (Math.floor(h(x)) !== y ? "" : Math.floor(h(x + 1)) < y ? "/" : Math.floor(h(x - 1)) < y ? "\\" : "_");
  const sketch = (x: number, y: number) => {
    if (hut(x, y) === "wall") return x === 27 || x === 37 ? "|" : pane(x, y) ? "o" : y === 15 ? "_" : " ";
    if (hut(x, y)) return y === 10 ? "_" : Math.abs(x - 32) >= roof[y] - 1 ? (x < 32 ? "/" : "\\") : " ";
    if (y >= SHORE) return y === SHORE || ((x + y * 7) % 17 < 4 && y % 2) ? "~" : " ";
    return edge(near, x, y) || (y > near(x) ? " " : edge(far, x, y) || (y <= far(x) && Math.abs(sun(x, y) - 2.6) < 0.4 ? "o" : " "));
  };
  const draw = (f: (x: number, y: number) => string) => Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => f(x, y)).join("")).join("\n");
  return [draw(sketch), draw(paint)];
}

const ORDERS = Array.from({ length: 128 }, (_, i) => ({ status: ["paid", "paid", "paid", "late", "draft"][Math.floor(hash(i, 1) * 5)], country: ["Portugal", "Japan", "Kenya", "Norway"][Math.floor(hash(i, 2) * 4)], total: Math.round(20 + hash(i, 3) ** 2 * 900), placed: iso(Date.UTC(2026, 0, 1) - Math.floor(hash(i, 4) * 120) * DAY), gift: hash(i, 5) > 0.8 }));

export const COMPONENT_EXAMPLES: Record<string, Record<string, unknown>> = {
  sparkline: { title: "Signups per day", range: true, values: [42, 48, 45, 51, 58, 55, 49, 61, 67, 64, 72, 69, 75, 82, 78, 71, 88, 94, 90, 97, 105, 101, 96, 112, 118, 114, 109, 126, 133, 129, 141, 152] },
  "bar-chart": { title: "Visits by browser", unit: "%", decimals: 1, data: [{ label: "Chrome", value: 61.4 }, { label: "Safari", value: 24.1 }, { label: "Edge", value: 6.8 }, { label: "Firefox", value: 5.3 }, { label: "Other", value: 2.4 }] },
  "contribution-graph": { noun: "commit", days: contributions() },
  "uptime-bars": { name: "API", days: uptime() },
  "terminal-demo": { loop: true },
  "latency-spread": { title: "Response times by service (sample data)", limit: 300, width: 72, services: LATENCY_SERVICES.map(([name], n) => ({ name, samples: Array.from({ length: 400 }, (_, i) => latencySample(n, i)) })) },
  candles: { title: "Daily price (sample data)", symbol: "ACME", width: 72, height: 14, ohlc: candles() },
  "process-monitor": { title: "Web server (demo data)", width: 80, rows: 8 },
  "log-stream": { title: "App log (sample data)", filter: "slow", width: 76, height: 12, lines: Array.from({ length: 40 }, (_, i) => logLine(i)) },
  "ranked-bars": { title: "Weekly downloads by plugin, thousands (sample data)", unit: "k", width: 72, ...race() },
  "bullet-meter": { title: "Quarter goals (sample data)", width: 72, items: [{ label: "New signups", value: 1240, target: 1500, ranges: [600, 1200, 1800] }, { label: "Activation", value: 38.5, target: 40, ranges: [20, 35, 50], unit: "%" }, { label: "Net revenue", value: 182400, target: 160000, ranges: [100000, 150000, 200000], unit: "USD" }, { label: "Customer rating", value: 4.6, target: 4.5, ranges: [3, 4, 5], unit: "of 5" }] },
  "stat-strip": { title: "Last 30 days (sample data)", width: 72, metrics: stats() },
  funnel: { title: "Signup funnel (sample data)", width: 72, stages: [{ label: "Visited", count: 48210 }, { label: "Viewed pricing", count: 14630 }, { label: "Started signup", count: 5120 }, { label: "Verified email", count: 4380 }, { label: "Paid", count: 1180 }] },
  "bubble-plot": { title: "Teams by size and pace (sample data)", xLabel: "engineers", yLabel: "deploys per week", xLog: true, width: 72, height: 16, frames: teams() },
  "file-tree": { title: "A small site (sample data)", width: 72, defaultOpen: 3, tree: [{ name: "my-site", children: [
    { name: "app", note: "your routes live here", children: [{ name: "layout.tsx" }, { name: "page.tsx", highlight: true }, { name: "blog", children: [{ name: "[slug]", children: [{ name: "page.tsx" }] }] }] },
    { name: "components", children: [{ name: "ascii", note: "AsciiUI components land here", children: [{ name: "file-tree.tsx" }] }, { name: "header.tsx" }] },
    { name: "public", children: [{ name: "og.png" }] }, { name: "package.json", note: "scripts and dependencies" }, { name: "README.md" }] }] },
  "diff-view": { language: "ts (sample data)", play: true, width: 84,
    before: 'export function price(cents: number) {\n  const dollars = cents / 100;\n  return "$" + dollars;\n}\n\nexport const TAX = 0.2;',
    after: 'export function price(cents: number, currency = "USD") {\n  const amount = cents / 100;\n  return format(amount, { style: "currency", currency });\n}\n\nexport const TAX = 0.2;' },
  keycaps: { title: "Editor shortcuts (sample data)", width: 56, shortcuts: [{ keys: ["Mod", "K"], label: "Open search" }, { keys: ["Mod", "Shift", "P"], label: "Command palette" }, { keys: ["Mod", "/"], label: "Toggle comment" }, { keys: ["Alt", "ArrowUp"], label: "Move line up" }, { keys: ["?"], label: "Show all shortcuts" }] },
  stepper: { title: "Set up your workspace (sample data)", width: 72, steps: [{ label: "Account", status: "done" }, { label: "Workspace", status: "done", note: "acme" }, { label: "Invite team", status: "current", note: "2 of 5 sent" }, { label: "Billing", status: "todo" }, { label: "Launch", status: "todo" }] },
  "toast-stack": { position: "inline", width: 40 },
  "display-title": { text: "Launch day", face: "block", reveal: "burn", align: "center", width: 72 },
  "split-flap": { title: "Tonight (sample data)", cols: 14, width: 72, messages: ["Doors 6 pm", "Talks 7 pm", ["Gate 4", "On time"]] },
  "status-ticker": { title: "Status (sample data)", live: true, width: 72, items: [{ label: "Status", text: "All systems normal", tone: "good" }, { label: "New", text: "Dark mode is here", href: "/changelog/" }, { label: "Maintenance", text: "Sunday 02:00–03:00 UTC", tone: "warn" }, { label: "Incident", text: "Search was slow from 09:12 to 09:40", tone: "bad" }] },
  countdown: { title: "Until launch (sample data)", to: "2027-03-01T17:00:00Z", doneText: "We are live", width: 72 },
  "credits-roll": { title: "Thank you (sample data)", width: 56, sections: [{ role: "Design", names: ["Ada Moreno", "Kenji Sato"] }, { role: "Engineering", names: ["Lena Brandt", "Omar Haddad", "Priya Rao", "Tom Okafor"] }, { role: "Documentation", names: ["Wen Li"] }, { role: "Sponsors", names: ["Northwind Studio", "Fernhill Coffee"] }] },
  "flow-map": { title: "How a checkout request flows (sample data)", width: 72, ...SHOP_FLOW },
  "rollout-gates": { title: "Checkout v2 rollout (sample data)", width: 72, gates: [{ name: "Error rate", unit: "%", limit: 1, series: gateSeries(0.3, 0.02, 0.9, 61) }, { name: "p95 latency", unit: " ms", limit: 300, series: gateSeries(190, 3, 20, 62) }, { name: "CPU", unit: "%", limit: 80, series: gateSeries(42, 1, 6, 63) }] },
  "cache-path": { title: "Edge cache (sample data)", width: 72, regions: ["us-east", "eu-west", "ap-south"], paths: [{ path: "/", ttl: 60 }, { path: "/pricing", ttl: 120 }, { path: "/docs/start", ttl: 30 }, { path: "/api/plans", ttl: 10 }], originMs: 180, edgeMs: 12 },
  "job-queue": { title: "Image pipeline (sample data)", width: 72, workers: 3, rate: 1.2, failRate: 0.2, maxRetries: 3, seed: 4, labels: ["resize image", "send email", "export csv", "sync crm"] },
  "git-graph": { title: "Release history (sample data)", width: 72, autoplay: true, commits: HISTORY },
  "dot-map": { title: "Edge regions (sample data)", width: 72, points: REGIONS, arcs: [{ from: 0, to: 3 }, { from: 3, to: 5 }, { from: 6, to: 8 }, { from: 1, to: 7 }, { from: 0, to: 2 }] },
  "hold-button": { label: "Hold to delete", doneLabel: "Deleted" },
  "pricing-card": { title: "Plans (sample data)", width: 46, defaultPlan: 1, plans: [
    { name: "Solo", monthly: 9, yearly: 7, note: "For one person", features: ["3 projects", "1 GB of files", "Email support"], cta: "Start solo" },
    { name: "Team", monthly: 29, yearly: 23, note: "For up to ten people", features: ["Unlimited projects", "100 GB of files", "Shared library", "Priority support"], cta: "Start a team" },
    { name: "Studio", monthly: 84, yearly: 68, note: "For a whole company", features: ["Everything in Team", "1 TB of files", "Single sign-on", "A named contact"], cta: "Start a studio" }] },
  "line-chart": { title: "Visits per day (sample data)", width: 60, height: 15, ...visits(0) },
  "qr-code": { value: "https://asciiui.site", caption: "asciiui.site" },
  "command-palette": { title: "Commands (sample data)", width: 48, visible: 5, commands: [
    { icon: "▲", label: "Deploy to production", keys: "⌘ D", keywords: "ship release" }, { icon: "◇", label: "Open project", keys: "⌘ O" }, { icon: "+", label: "Invite a teammate", group: "Team" },
    { icon: "≡", label: "View deploy logs", keys: "⌘ L" }, { icon: "◐", label: "Switch theme", group: "Look" }, { icon: "↺", label: "Roll back last deploy", group: "Danger" }, { icon: "?", label: "Read the docs", keys: "?" }, { icon: "◎", label: "Set up a domain", group: "Project" }] },
  "chat-thread": { title: "Conversation (sample data)", width: 50, height: 18, field: true, placeholder: "Ask a follow-up", messages: [
    { id: "q", role: "user", text: "Why was checkout slow this morning?" },
    { id: "a1", role: "tool", text: "read_logs", detail: "checkout, 8 to 10", time: "1.2 s" },
    { id: "a2", role: "tool", text: "compare_deploys", detail: "v41 and v42", time: "0.8 s" },
    { id: "a", role: "assistant", text: "Version 42 looks up tax on every key press, about 30 calls per order. Waiting until the address is complete would fix it." }] },
  accordion: { title: "Billing questions (sample data)", width: 48, defaultOpen: [0], items: [
    { title: "Can I change plans later?", body: "Yes, at any time. Moving up starts at once and you pay the difference for the days left. Moving down starts next month." },
    { title: "What happens to my files if I cancel?", body: "They stay for 60 days, so you can download them or change your mind. After that they are deleted for good." },
    { title: "Do you offer refunds?", body: "Within 30 days of paying, no questions asked. Write to us and it is back on your card in a week." }] },
  "code-input": { label: "Enter the code we sent you (sample data)", width: 57, value: "407" },
  "date-picker": { title: "Choose your stay (sample data)", width: 40, month: "2026-12", today: "2026-12-12", defaultValue: { from: "2026-12-16", to: "2026-12-23" }, marks: { "2026-12-04": "Deposit due", "2026-12-29": "Late checkout" } },
  "drop-zone": { width: 48, accept: "image/*,.pdf", maxSize: 10_000_000, files: [{ name: "floor-plan.pdf", size: 2_400_000, status: "done", progress: 1 }, { name: "kitchen-north-wall.jpg", size: 5_100_000, status: "uploading", progress: 0.62 }] },
  "text-field": { label: "Work email", type: "email", width: 44, value: "sam@example.com", ok: "That address looks right" },
  "select-menu": { label: "Region (sample data)", width: 40, float: false, open: true, defaultValue: "fra", options: [
    { value: "fra", label: "Frankfurt", hint: "18 ms", group: "Europe" }, { value: "lon", label: "London", hint: "24 ms", group: "Europe" }, { value: "sto", label: "Stockholm", hint: "31 ms", group: "Europe" },
    { value: "sin", label: "Singapore", hint: "162 ms", group: "Asia" }, { value: "tyo", label: "Tokyo", hint: "210 ms", group: "Asia" }, { value: "iad", label: "Virginia", hint: "88 ms", group: "America" }, { value: "gru", label: "São Paulo", hint: "full", group: "America", disabled: true }] },
  "range-slider": { label: "Price per night (sample data)", width: 48, prefix: "$", min: 0, max: 400, step: 10, defaultValue: [90, 240], counts: [2, 5, 11, 18, 26, 31, 28, 22, 17, 12, 8, 6, 4, 3, 1, 1] },
  "toggle-switch": { label: "Weekly summary", note: "Every Monday, by email", width: 44, defaultChecked: true },
  tabs: { title: "Desk lamp (sample data)", width: 52, rows: 11, items: [
    { label: "Overview", content: "A desk lamp with one arm, no visible screws\nand a switch you can find in the dark.\n\nIt dims with a turn of the foot and\nremembers where you left it." },
    { label: "Sizes", content: "Height      42 cm\nArm         38 cm\nFoot        16 cm across\nWeight      1.9 kg\nCable       2 m, woven" },
    { label: "Delivery", content: "Two to four working days.\nFree over $50, otherwise $4.\n\nSend it back within 30 days, even if\nyou have used it." },
    { label: "Care", badge: 3, content: "1  Unplug it and let it cool.\n2  Wipe it with a dry cloth.\n3  Never use polish on the arm." }] },
  "modal-dialog": { open: true, inline: true, width: 52, sign: "warn", danger: true, title: "Delete this project?", body: "Its 12 pages and all their history go with it. This can't be undone.", confirm: "Delete", cancel: "Keep it" },
  "not-found": { as: "p" }, // the page it is shown on has its own h1
  "audio-player": { src: "/media/slow-bells.m4a", title: "Slow bells", note: "A sample tune by AsciiUI", width: 54, duration: 24, startAt: 7, peaks: [0.41, 0.35, 0.32, 0.29, 0.25, 0.2, 0.25, 0.14, 0.42, 0.48, 0.43, 0.41, 0.35, 0.34, 0.31, 0.3, 0.37, 0.65, 0.55, 0.54, 0.52, 0.46, 0.42, 0.41, 0.24, 0.69, 0.66, 0.59, 0.55, 0.54, 0.56, 0.51, 0.46, 0.62, 0.81, 0.75, 0.66, 0.58, 0.54, 0.5, 0.39, 0.23, 0.88, 0.78, 0.69, 0.61, 0.57, 0.57, 0.53, 0.6, 0.66, 0.66, 0.54, 0.51, 0.49, 0.41, 0.39, 0.28, 0.25, 0.42, 0.38, 0.32, 0.28, 0.27, 0.26, 0.25, 0.27, 1.0, 0.73, 0.42, 0.18, 0.05] },
  "data-table": { title: "Invoices (sample data)", width: 64, pageSize: 6, filter: true, selectable: true, defaultSort: "-amount", columns: [
    { key: "id", label: "Invoice" }, { key: "due", label: "Due", type: "date" }, { key: "state", label: "Status", type: "status", tones: { Paid: "good", Sent: "warn", Overdue: "bad", Draft: "idle" } }, { key: "amount", label: "Amount", type: "money" }], rows: INVOICES },
  "donut-chart": { title: "Storage by type (sample data)", width: 58, unit: "GB used", suffix: " GB", data: [{ label: "Photos", value: 48 }, { label: "Video", value: 31 }, { label: "Documents", value: 14 }, { label: "Backups", value: 9 }] },
  receipt: { title: "Corner Press (sample data)", width: 40, details: ["Order 2041", "20 December 2026"], lines: [{ label: "Notebook", qty: 2, price: 9.5, note: "A5, dotted" }, { label: "Ink, black", price: 14 }, { label: "Pencil set", price: 11.25 }], extras: [{ label: "Delivery", amount: 4 }], tax: 0.2 },
  "signature-pad": { label: "Sign to accept (sample data)", note: "Lena Holt, 22 December 2026", width: 54, height: 9, defaultValue: SIGNATURE },
  "seat-map": { label: "Saturday evening (sample data)", width: 64, max: 6, tiers: { a: { name: "Stalls", price: 48 }, b: { name: "Circle", price: 32 }, c: { name: "Balcony", price: 18 } },
    layout: ["aaa aaaaaa aaa", "aaa aaaaaa aaa", "aaa aaaaaa aaa", "bbb bbbbbb bbb", "bbb bbbbbb bbb", "bbb bbbbbb bbb", "ccc cccccc ccc", "ccc cccccc ccc"],
    taken: ["A1", "A2", "A5", "A6", "A7", "A11", "B3", "B4", "B5", "B9", "C1", "C6", "C7", "C12", "D4", "D5", "D10", "D11", "E2", "E8", "F6", "F7", "G1", "G9", "H3"], defaultValue: ["C8", "C9"] },
  "star-rating": { label: "How was your stay? (sample data)", width: 46, half: true, counts: [214, 96, 31, 9, 6] },
  "tag-input": { label: "Topics (sample data)", width: 52, max: 8, defaultValue: ["ceramics", "glazing", "wheel throwing"], suggestions: ["kiln", "stoneware", "porcelain", "slip casting", "raku"] },
  "kanban-board": { label: "Kitchen refit (sample data)", width: 84, columns: [{ id: "next", title: "Next" }, { id: "doing", title: "Doing", limit: 3 }, { id: "done", title: "Done" }], defaultCards: [
    { id: "top", column: "next", title: "Order the oak worktop", tag: "Buying", who: "Lena" }, { id: "tile", column: "next", title: "Choose tiles for the wall behind the hob", tag: "Design", who: "Sam" }, { id: "lamp", column: "next", title: "Hang the two lamps", tag: "Electrics" },
    { id: "pipe", column: "doing", title: "Move the sink pipes", tag: "Plumbing", who: "Ravi" }, { id: "wire", column: "doing", title: "New sockets by the window", tag: "Electrics", who: "Ravi" },
    { id: "plan", column: "done", title: "Agree the floor plan", tag: "Design", who: "Lena" }, { id: "rip", column: "done", title: "Take out the old units", tag: "Building", who: "Sam" }] },
  "action-menu": { label: "Invoice 2041", float: false, defaultOpen: true, defaultPath: [3], width: 28, items: [
    { label: "Open", keys: "↵" }, { label: "Rename", keys: "F2" }, { label: "Duplicate", keys: "⌘D" }, { label: "Share", items: [{ label: "Copy link", keys: "⌘L" }, { label: "Send by email" }, "-", { label: "Anyone can view", checked: true }] }, "-",
    { label: "Mark as paid", note: "Stops the reminders" }, "-", { label: "Delete", keys: "⌫", danger: true }] },
  "code-block": { width: 70, files: [
    { name: "rate-limit.ts", highlight: "7-9", notes: { 8: "oldest calls leave first" }, code: "// Allows `max` calls in any `ms` milliseconds.\nexport function limit(max: number, ms: number) {\n  let calls: number[] = [];\n\n  return (now: number) => {\n    // Forget the calls that are too old to count.\n    while (calls.length && now - calls[0] >= ms) {\n      calls = calls.slice(1);\n    }\n    if (calls.length >= max) return false;\n    calls.push(now);\n    return true;\n  };\n}" },
    { name: "use-it.ts", code: "import { limit } from \"./rate-limit\";\n\nconst allow = limit(5, 1000);\n\nexport function save(text: string) {\n  if (!allow(performance.now())) {\n    return \"Slow down a little\";\n  }\n  return fetch(\"/api/notes\", { method: \"POST\", body: text });\n}" }] },
  "meeting-planner": { label: "Weekly review (sample data)", width: 50, date: "2026-01-15", places: [{ name: "Lisbon", zone: "Europe/Lisbon" }, { name: "São Paulo", zone: "America/Sao_Paulo" }, { name: "Nairobi", zone: "Africa/Nairobi", work: [8, 16] }, { name: "Mumbai", zone: "Asia/Kolkata", work: [10, 19] }] },
  "gantt-chart": { title: "Shop opening (sample data)", width: 86, today: "2026-03-18", tasks: [
    { id: "lease", name: "Sign the lease", start: "2026-03-02", end: "2026-03-07", done: 100, group: "Place" }, { id: "paint", name: "Paint and floors", start: "2026-03-08", end: "2026-03-21", done: 55, after: ["lease"], group: "Place" }, { id: "shelf", name: "Build the shelves", start: "2026-03-16", end: "2026-03-25", done: 25, group: "Place" },
    { id: "brand", name: "Draw the sign", start: "2026-03-04", end: "2026-03-13", done: 100, group: "Goods" }, { id: "stock", name: "Order the stock", start: "2026-03-09", end: "2026-03-20", done: 70, after: ["lease"], group: "Goods" }, { id: "fill", name: "Fill the shelves", start: "2026-03-26", end: "2026-03-31", after: ["shelf", "stock"], group: "Goods" },
    { id: "open", name: "Open the doors", start: "2026-04-03", after: ["fill"], group: "Launch" }] },
  "cohort-grid": { title: "Newsletter readers (sample data)", width: 72, period: "week", unit: "readers", cohorts: COHORTS },
  "color-picker": { label: "Brand colour (sample data)", width: 48, defaultValue: "#5E9BFF", on: "#FFFFFF", swatches: ["#2F81F7", "#2DA44E", "#BF8700", "#CF222E", "#8250DF"] },
  "availability-grid": { label: "Repair shop (sample data)", width: 68, from: 8, to: 20, defaultValue: [[[9, 12.5], [13.5, 18]], [[9, 12.5], [13.5, 18]], [[13, 20]], [[9, 12.5], [13.5, 18]], [[9, 16]], [[10, 14]], []] },
  "password-field": { label: "New password", width: 48, minLength: 10, avoid: ["Lena Holt", "acme"], defaultValue: "plum-kettle-otter" },
  // 4242… is the number payment providers publish for tests. It belongs to nobody.
  "payment-card": { label: "Card details", width: 48, accept: ["Visa", "Mastercard", "American Express"], value: { number: "4242424242424242", name: "Lena Holt", expiry: "04/29", cvc: "123" } },
  "json-viewer": { name: "order", width: 68, depth: 1, maxRows: 14, active: "order.items[0].price", data: {
    id: 4182, status: "packed", paid: true, placed: "2026-03-14T09:30:00Z",
    customer: { name: "Lena Holt", city: "Lisbon", since: "2024-11-02", notes: null },
    items: [{ sku: "MUG-02", name: "Stoneware mug", qty: 2, price: 18.5, glaze: "#5F8A8B" }, { sku: "BWL-11", name: "Ramen bowl", qty: 1, price: 32, glaze: "#C96F4A" }],
    shipping: { carrier: "Post", weight: 1.84, signed: false }, total: 69 } },
  "callout-tip": { title: "p95", note: "95 of every 100 requests are faster than this. The slow five are left out.", facts: [["Now", "180 ms"], ["Limit", "250 ms"]], width: 36 },
  "weather-card": { place: "Lisbon (sample data)", sky: "partly", now: 19, updated: "at 14:20", width: 50, readings: [["Feels", "18°"], ["Wind", "18 km/h"], ["Humidity", "64%"], ["Sunset", "19:52"]],
    days: [{ day: "Today", sky: "partly", low: 13, high: 20, rain: 10 }, { day: "Tue", sky: "rain", low: 12, high: 16, rain: 80 }, { day: "Wed", sky: "storm", low: 11, high: 15, rain: 90 }, { day: "Thu", sky: "cloudy", low: 10, high: 17, rain: 30 }, { day: "Fri", sky: "clear", low: 12, high: 23 }] },
  "waterfall-chart": { title: "A bakery's year (sample data)", width: 84, prefix: "$", suffix: "k", height: 13, steps: [
    { label: "Sales", value: 420, note: "Shop and market stall together" }, { label: "Orders online", value: 96, note: "New this year" }, { label: "Flour and butter", value: -148 }, { label: "Wages", value: -176, note: "Four people" }, { label: "Rent and power", value: -72 }, { label: "Before tax" }, { label: "Tax", value: -26 }, { label: "Left over" }] },
  "sankey-chart": { title: "A pottery studio's money (sample data)", width: 90, height: 20, prefix: "$", suffix: "k", tones: { Classes: 1, Shop: 2, Commissions: 3, Wages: 1, Materials: 2, Rent: 3, Tax: 4 }, flows: [
    { from: "Classes", to: "Income", value: 52 }, { from: "Shop", to: "Income", value: 38 }, { from: "Commissions", to: "Income", value: 24 }, { from: "Income", to: "Wages", value: 46 }, { from: "Income", to: "Rent", value: 21 }, { from: "Income", to: "Materials", value: 26 }, { from: "Income", to: "Tax", value: 13 }, { from: "Income", to: "Saved", value: 8 },
    { from: "Materials", to: "Clay", value: 11 }, { from: "Materials", to: "Glazes", value: 6 }, { from: "Materials", to: "Firing", value: 9 }] },
  treemap: { title: "Backup drive (sample data)", width: 80, height: 18, bytes: true, items: [
    { name: "Photos", items: [{ name: "2026", items: [{ name: "Raw files", value: 31e9 }, { name: "Edited", value: 12e9 }, { name: "Phone", value: 8.4e9 }] }, { name: "2025", value: 38e9 }, { name: "2024", value: 22e9 }, { name: "Scans", value: 9e9 }, { name: "Older", value: 6e9 }] },
    { name: "Video", items: [{ name: "Workshop", value: 41e9 }, { name: "Family", value: 26e9 }, { name: "Clips", value: 5e9 }] }, { name: "Projects", items: [{ name: "Kiln film", value: 18e9 }, { name: "Website", value: 4e9 }, { name: "Drawings", value: 7e9 }] },
    { name: "Music", value: 19e9 }, { name: "System", value: 14e9 }, { name: "Mail", value: 6.2e9 }, { name: "Documents", value: 4.8e9 }, { name: "Fonts", value: 0.4e9 }, { name: "Logs", value: 0.2e9 }] },
  "schedule-builder": { label: "Send the report (sample data)", now: "2026-01-14T10:20:00Z", defaultValue: "30 8,17 * * 1-5", width: 72 },
  "filter-builder": { label: "Orders (sample data)", width: 78, rows: ORDERS, fields: [{ id: "status", label: "Status", type: "choice", options: ["paid", "late", "draft"] }, { id: "country", label: "Country", type: "choice", options: ["Portugal", "Japan", "Kenya", "Norway"] }, { id: "total", label: "Total", type: "number" }, { id: "placed", label: "Placed", type: "date" }, { id: "gift", label: "Gift", type: "yes" }], defaultValue: { match: "all", items: [{ field: "status", op: "is not", value: "draft" }, { match: "any", items: [{ field: "country", op: "is", value: "Japan" }, { field: "total", op: "over", value: "300" }] }, { field: "placed", op: "after", value: "2025-10-15" }] } },
  poll: { question: "What should we fire in the next workshop? (sample data)", width: 56, note: "Closes on Friday", defaultValue: ["raku"], options: [{ id: "raku", label: "Raku, outdoors", votes: 22 }, { id: "stone", label: "Stoneware", votes: 17 }, { id: "tile", label: "Tiles for the kitchen", votes: 9 }, { id: "bell", label: "Small bells", votes: 4 }] },
  "slide-button": { label: "Slide to pay $48", busyLabel: "Paying", doneLabel: "Paid", width: 46 },
  "event-calendar": { defaultMonth: "2026-01", today: "2026-01-15", width: 92, events: [
    { id: "a", title: "Winter break", start: "2025-12-29", end: "2026-01-04", hue: 5 }, { id: "b", title: "Glaze tests", start: "2026-01-06", time: "10:00", note: "back room", hue: 1 }, { id: "c", title: "Kiln service", start: "2026-01-08", end: "2026-01-09", note: "no firing", hue: 4 }, { id: "d", title: "Open studio", start: "2026-01-13", end: "2026-01-16", note: "drop in, all levels", hue: 2 },
    { id: "e", title: "Throwing class", start: "2026-01-15", time: "18:30", note: "six places", hue: 1 }, { id: "f", title: "Clay delivery", start: "2026-01-15", time: "09:00", note: "side door", hue: 3 }, { id: "g", title: "Shop photos", start: "2026-01-15", time: "14:00", hue: 3 }, { id: "h", title: "Market in Porto", start: "2026-01-17", end: "2026-01-20", note: "stall 14", hue: 3 }, { id: "i", title: "Throwing class", start: "2026-01-22", time: "18:30", hue: 1 }, { id: "j", title: "Big firing", start: "2026-01-23", end: "2026-01-25", hue: 4 }, { id: "k", title: "Accounts", start: "2026-01-28", time: "11:00", hue: 5 }, { id: "l", title: "Throwing class", start: "2026-01-29", time: "18:30", hue: 1 }] },
  "page-ruler": { pages: 121, defaultPage: 24, total: 1204, perPage: 10, width: 72 },
  "compare-slider": { before: views()[0], after: views()[1], beforeLabel: "Sketch", afterLabel: "Finished", alt: "A hut by a mountain lake", defaultValue: 42 },
  "avatar-group": { label: "In this file (sample data)", width: 61, max: 7, people: [{ name: "Lena Holt", note: "writing the menu", status: "here" }, { name: "Ravi Nair", note: "looking at page 3", status: "here" }, { name: "Mia Brandt", note: "back at 14:00", status: "away" }, { name: "Sam Oduya", note: "checking prices", status: "here" }, { name: "Yuki Tan", status: "off" }, { name: "Noor Aziz", note: "adding photos", status: "here" }, { name: "Theo Lund", status: "off" }, { name: "Ines Rocha", status: "away" }, { name: "Karl Weiss", status: "off" }] },
  "slope-chart": { title: "Visits by page (sample data)", columns: ["2024", "2026"], suffix: "k", width: 76, items: [{ name: "Guides", values: [12, 31], note: "Six new ones" }, { name: "Shop", values: [26, 29] }, { name: "Workshops", values: [9, 21] }, { name: "Blog", values: [23, 13], note: "Nothing new since spring" }, { name: "Prices", values: [17, 16] }, { name: "About", values: [8, 6] }, { name: "Gallery", values: [19, 11] }, { name: "Contact", values: [5, 5] }] },
  "org-chart": { title: "The studio (sample data)", width: 98, boxWidth: 22, defaultSelected: "Mia Brandt", root: { name: "Lena Holt", role: "Founder", reports: [{ name: "Ravi Nair", role: "Workshop", hue: 1, reports: [{ name: "Mia Brandt", role: "Throwing" }, { name: "Theo Lund", role: "Kilns" }, { name: "Assistant", role: "from March", open: true }] }, { name: "Sam Oduya", role: "Shop", hue: 2, reports: [{ name: "Yuki Tan", role: "Orders" }, { name: "Noor Aziz", role: "Photos" }] }, { name: "Ines Rocha", role: "Classes", hue: 3, reports: [{ name: "Karl Weiss", role: "Evenings" }, { name: "Ada Moreau", role: "Children" }, { name: "Jun Sato", role: "Glazes" }] }] } },
};
