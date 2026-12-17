import type { CSSProperties } from "react";
// AsciiUI · Uptime bars · https://asciiui.site/components/uptime-bars
// MIT licence. Free for personal and commercial use. No credit needed.

export type UptimeStatus = "up" | "degraded" | "down";
export type UptimeDay = { date: string; status: UptimeStatus };

export type UptimeBarsProps = {
  /** One entry per day, oldest first: an ISO date ("2026-12-17") and its status. */
  days?: UptimeDay[];
  /** The service's name, shown above the strip and in the summary: "API". */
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

/**
 * A status strip: the name and the uptime on one line, then one ▌ per day in three colours (the half block leaves
 * a hairline between days, like a status page), the first and last dates under it, and a key with each count.
 * Blank rows keep text clear of the strip: at line-height 1 a block touches the line next to it.
 */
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
  // Every row is padded to the strip's width (at least 32), so name and uptime, and the two dates, sit at its ends.
  const W = Math.max(days.length, 32);
  const spread = (l: string, r: string) => (l.length + r.length + 2 <= W ? l + " ".repeat(W - l.length - r.length) + r : `${l}  ${r}`);
  const from = human(days[0].date), to = human(days[days.length - 1].date);

  return (
    <div className={className} style={{ position: "relative", color }}>
      <pre style={style} role="img" aria-label={`${summary}: ${STATUSES.map((s) => `${tally[s]} ${NAMES[s].toLowerCase()}`).join(", ")}`}>
        <span aria-hidden="true">
          <span>{name}</span>
          <span>{" ".repeat(Math.max(2, W - name.length - uptime.length - 7))}</span>
          <span>{uptime}</span>
          <span style={{ opacity: 0.55 }}>{" uptime"}</span>
          {"\n\n"}
          {/* A day with an unknown status is a dim dot: never drawn as up or down. */}
          {days.map((d, i) => (STATUSES.includes(d.status) ? <span key={i} style={{ color: palette[d.status] }}>▌</span> : <span key={i} style={{ opacity: 0.4 }}>·</span>))}
          {"\n\n"}
          <span style={{ opacity: 0.55 }}>{from === to ? from : spread(from, to)}</span>
          {showLegend && (
            <>
              {"\n\n"}
              {STATUSES.map((s, i) => (
                <span key={s}>
                  <span style={{ color: palette[s] }}>▌</span>
                  <span style={{ opacity: 0.7 }}>{` ${NAMES[s]} `}</span>
                  <span>{tally[s]}</span>
                  {i < 2 && "   "}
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
