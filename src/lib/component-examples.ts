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

export const COMPONENT_EXAMPLES: Record<string, Record<string, unknown>> = {
  sparkline: { title: "Signups per day", range: true, values: [42, 48, 45, 51, 58, 55, 49, 61, 67, 64, 72, 69, 75, 82, 78, 71, 88, 94, 90, 97, 105, 101, 96, 112, 118, 114, 109, 126, 133, 129, 141, 152] },
  "bar-chart": { title: "Visits by browser", unit: "%", decimals: 1, data: [{ label: "Chrome", value: 61.4 }, { label: "Safari", value: 24.1 }, { label: "Edge", value: 6.8 }, { label: "Firefox", value: 5.3 }, { label: "Other", value: 2.4 }] },
  "contribution-graph": { noun: "commit", days: contributions() },
  "uptime-bars": { name: "API", days: uptime() },
  "terminal-demo": { loop: true },
};
