import type { CSSProperties } from "react";
// AsciiUI · Uptime bars · https://asciiui.site/components/uptime-bars
// MIT licence. Free for personal and commercial use. No credit needed.

export type UptimeStatus = "up" | "degraded" | "down";
export type UptimeDay = { date: string; status: UptimeStatus };

export type UptimeBarsProps = {
  /** One entry per day, oldest first: an ISO date ("2026-12-17") and its status. */
  days?: UptimeDay[];
  /** The service's name, for the summary: "API". */
  name?: string;
  /** Count degraded days as up when working out the percentage, as most status pages do. */
  degradedIsUp?: boolean;
  /** Colours for up, degraded and down. The defaults keep 3:1 against both white and black. */
  colors?: Partial<Record<UptimeStatus, string>>;
  /** The key, with each status's count. */
  showLegend?: boolean;
  color?: string;
  className?: string;
};

const STATUSES: UptimeStatus[] = ["up", "degraded", "down"];
const NAMES: Record<UptimeStatus, string> = { up: "Up", degraded: "Degraded", down: "Down" };
const COLORS: Record<UptimeStatus, string> = { up: "#2DA44E", degraded: "#BF8700", down: "#CF222E" };
const hidden: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
const human = (s: string) => (/^\d{4}-\d{2}-\d{2}/.test(s) ? new Date(s.slice(0, 10) + "T00:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" }) : s);

/** The uptime as a percentage, cut (not rounded) to two places, so any downtime never shows as 100%. */
const percent = (good: number, total: number) => `${(Math.floor((good / total) * 10000) / 100).toFixed(2).replace(/\.?0+$/, "")}%`;

/** A row of █, one per day, in three colours, with the dates at the ends, a key and the uptime worked out from the days. */
export default function UptimeBars({ days = [], name = "Service", degradedIsUp = true, colors, showLegend = true, color = "currentColor", className }: UptimeBarsProps) {
  const style: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", color };
  const palette = { ...COLORS, ...colors };
  const known = days.filter((d) => STATUSES.includes(d.status));

  if (!known.length) {
    return (
      <pre className={className} style={style} role="img" aria-label={`${name}: no status data`}>
        <span aria-hidden="true" style={{ opacity: 0.55 }}>{"┆┆┆┆┆┆┆┆┆┆┆┆ no status data"}</span>
      </pre>
    );
  }

  const tally = Object.fromEntries(STATUSES.map((s) => [s, known.filter((d) => d.status === s).length])) as Record<UptimeStatus, number>;
  const good = tally.up + (degradedIsUp ? tally.degraded : 0);
  const uptime = percent(good, known.length);
  const summary = `${name}: ${uptime} uptime over ${known.length} day${known.length === 1 ? "" : "s"}`;
  const from = human(days[0].date), to = human(days[days.length - 1].date), W = days.length;
  const ends = from.length + to.length + 1 <= W ? from + " ".repeat(W - from.length - to.length) + to : `${from} to ${to}`;

  return (
    <div className={className} style={{ position: "relative", color }}>
      <pre style={style} role="img" aria-label={`${summary}: ${STATUSES.map((s) => `${tally[s]} ${NAMES[s].toLowerCase()}`).join(", ")}`}>
        <span aria-hidden="true">
          <span>{`${uptime} uptime\n`}</span>
          {/* A day with an unknown status is a dim dot: never drawn as up or down. */}
          {days.map((d, i) => (STATUSES.includes(d.status) ? <span key={i} style={{ color: palette[d.status] }}>█</span> : <span key={i} style={{ opacity: 0.4 }}>·</span>))}
          <span style={{ opacity: 0.6 }}>{"\n" + ends}</span>
          {showLegend && (
            <>
              {"\n\n"}
              {STATUSES.map((s, i) => (
                <span key={s}>
                  <span style={{ color: palette[s] }}>█</span>
                  <span style={{ opacity: 0.7 }}>{` ${NAMES[s]} ${tally[s]}${i < 2 ? "   " : ""}`}</span>
                </span>
              ))}
            </>
          )}
        </span>
      </pre>
      <table style={hidden}>
        <caption>{summary}</caption>
        <thead><tr><th scope="col">Date</th><th scope="col">Status</th></tr></thead>
        <tbody>
          {days.map((d, i) => <tr key={i}><td>{human(d.date)}</td><td>{STATUSES.includes(d.status) ? NAMES[d.status] : "No data"}</td></tr>)}
        </tbody>
      </table>
    </div>
  );
}
