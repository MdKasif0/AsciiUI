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
  "status-ticker": { title: "Status (sample data)", live: true, width: 72, items: [{ label: "Status", text: "All systems normal", tone: "good" }, { label: "New", text: "Dark mode is here", href: "/changelog" }, { label: "Maintenance", text: "Sunday 02:00–03:00 UTC", tone: "warn" }, { label: "Incident", text: "Search was slow from 09:12 to 09:40", tone: "bad" }] },
  countdown: { title: "Until launch (sample data)", to: "2027-03-01T17:00:00Z", doneText: "We are live", width: 72 },
  "credits-roll": { title: "Thank you (sample data)", width: 56, sections: [{ role: "Design", names: ["Ada Moreno", "Kenji Sato"] }, { role: "Engineering", names: ["Lena Brandt", "Omar Haddad", "Priya Rao", "Tom Okafor"] }, { role: "Documentation", names: ["Wen Li"] }, { role: "Sponsors", names: ["Northwind Studio", "Fernhill Coffee"] }] },
  "flow-map": { title: "How a checkout request flows (sample data)", width: 72, ...SHOP_FLOW },
  "rollout-gates": { title: "Checkout v2 rollout (sample data)", width: 72, gates: [{ name: "Error rate", unit: "%", limit: 1, series: gateSeries(0.3, 0.02, 0.9, 61) }, { name: "p95 latency", unit: " ms", limit: 300, series: gateSeries(190, 3, 20, 62) }, { name: "CPU", unit: "%", limit: 80, series: gateSeries(42, 1, 6, 63) }] },
  "cache-path": { title: "Edge cache (sample data)", width: 72, regions: ["us-east", "eu-west", "ap-south"], paths: [{ path: "/", ttl: 60 }, { path: "/pricing", ttl: 120 }, { path: "/docs/start", ttl: 30 }, { path: "/api/plans", ttl: 10 }], originMs: 180, edgeMs: 12 },
  "job-queue": { title: "Image pipeline (sample data)", width: 72, workers: 3, rate: 1.2, failRate: 0.2, maxRetries: 3, seed: 4, labels: ["resize image", "send email", "export csv", "sync crm"] },
  "git-graph": { title: "Release history (sample data)", width: 72, autoplay: true, commits: HISTORY },
  "dot-map": { title: "Edge regions (sample data)", width: 72, points: REGIONS, arcs: [{ from: 0, to: 3 }, { from: 3, to: 5 }, { from: 6, to: 8 }, { from: 1, to: 7 }, { from: 0, to: 2 }] },
};
