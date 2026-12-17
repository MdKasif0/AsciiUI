import { Fragment, type CSSProperties } from "react";
// AsciiUI · Contribution graph · https://asciiui.site/components/contribution-graph
// MIT licence. Free for personal and commercial use. No credit needed.

/** Nothing recorded is a dot; four levels of activity are ■ tiles at rising strength. A day with no entry is blank. */
const TILE = "■";
const STRENGTH = [0.35, 0.3, 0.52, 0.76, 1];
const DAY = 86_400_000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export type ContributionDay = { date: string; count: number };

export type ContributionGraphProps = {
  /** One entry per day: an ISO date ("2026-12-17") and a count. Days with no entry stay blank. */
  days?: ContributionDay[];
  /** Show only the last this many weeks of the data. */
  weeks?: number;
  /** 0 starts each column on Sunday, 1 on Monday. */
  weekStart?: 0 | 1;
  /** What is counted, singular: "contribution", "deploy". */
  noun?: string;
  /** Replaces the worked-out period in the summary: "in 2026". */
  period?: string;
  showMonths?: boolean;
  /** The summary and the Less-to-More key under the grid. */
  showLegend?: boolean;
  color?: string;
  className?: string;
};

const hidden: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
/** Midnight UTC of an ISO date, or NaN. UTC throughout, so the grid is the same in every time zone. */
const parse = (s: string) => (/^\d{4}-\d{2}-\d{2}/.test(s) ? Date.parse(s.slice(0, 10) + "T00:00:00Z") : NaN);
const human = (t: number) => new Date(t).toLocaleDateString("en-US", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });

/** A year of activity as a 7-row week grid of ■ tiles at four strengths, with month labels, a summary and a key. */
export default function ContributionGraph({ days = [], weeks, weekStart = 0, noun = "contribution", period, showMonths = true, showLegend = true, color = "currentColor", className }: ContributionGraphProps) {
  const style: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", color };
  // Sum repeated dates; skip entries whose date or count isn't real.
  const counts = new Map<number, number>();
  for (const d of days) {
    const t = parse(String(d.date));
    if (Number.isFinite(t) && Number.isFinite(d.count) && d.count >= 0) counts.set(t, (counts.get(t) ?? 0) + d.count);
  }
  const plural = (n: number) => `${n.toLocaleString("en-US")} ${noun}${n === 1 ? "" : "s"}`;

  if (!counts.size) {
    return (
      <pre className={className} style={style} role="img" aria-label={`No ${noun}s recorded`}>
        <span aria-hidden="true" style={{ opacity: 0.55 }}>{`· · · · · · ·\n· · · · · · ·  no ${noun}s yet\n· · · · · · ·`}</span>
      </pre>
    );
  }

  const last = Math.max(...counts.keys());
  const first = weeks ? Math.max(Math.min(...counts.keys()), last - (Math.round(weeks) * 7 - 1) * DAY) : Math.min(...counts.keys());
  const shown = [...counts].filter(([t]) => t >= first && t <= last).sort((a, b) => a[0] - b[0]);
  const start = first - ((new Date(first).getUTCDay() - weekStart + 7) % 7) * DAY; // back to the week's first day
  const cols = Math.ceil((last - start + DAY) / (7 * DAY));
  const top = Math.max(1, ...shown.map(([, c]) => c));
  const level = (c: number) => (c <= 0 ? 0 : Math.min(4, Math.ceil((c / top) * 4)));

  const total = shown.reduce((s, [, c]) => s + c, 0);
  const span = Math.round((last - first) / DAY) + 1;
  const when = period ?? (span >= 360 && span <= 371 ? "in the last year" : span % 7 === 0 ? `in the last ${span / 7} weeks` : `in the last ${span} days`);
  const summary = `${plural(total)} ${when}`;

  // Month labels sit over the first column of each month, when there is room for them.
  let months = "";
  for (let w = 0, prev = -1; w < cols; w++) {
    const m = new Date(Math.max(start + w * 7 * DAY, first)).getUTCMonth();
    if (m !== prev && months.length <= w * 2 && w * 2 + 3 <= cols * 2 - 1) months = months.padEnd(w * 2) + MONTHS[m] + " ";
    prev = m;
  }
  const names = weekStart ? ["Mon", "", "Wed", "", "Fri", "", ""] : ["", "Mon", "", "Wed", "", "Fri", ""];
  const rows = names.map((name, d) => (
    <Fragment key={d}>
      <span style={{ opacity: 0.6 }}>{name.padEnd(4)}</span>
      {Array.from({ length: cols }, (_, w) => {
        const t = start + (w * 7 + d) * DAY, c = t >= first && t <= last ? counts.get(t) : undefined;
        const sep = w < cols - 1 ? " " : "";
        if (c === undefined) return <Fragment key={w}>{" " + sep}</Fragment>;
        const l = level(c);
        return <span key={w} style={{ opacity: STRENGTH[l] }}>{(l ? TILE : "·") + sep}</span>;
      })}
      {d < 6 ? "\n" : null}
    </Fragment>
  ));
  const keyText = "Less · ■ ■ ■ ■ More", width = 4 + cols * 2 - 1;
  const key = <>{"Less "}{STRENGTH.map((o, l) => <span key={l} style={{ opacity: o }}>{(l ? TILE : "·") + " "}</span>)}{"More"}</>;
  const fits = width >= summary.length + keyText.length + 6;

  return (
    <div className={className} style={{ position: "relative", color }}>
      <pre style={style} role="img" aria-label={`${summary}, ${human(first)} to ${human(last)}`}>
        <span aria-hidden="true">
          {showMonths && <span style={{ opacity: 0.6 }}>{"    " + months.trimEnd() + "\n\n"}</span>}
          {rows}
          {showLegend && (
            <>
              {"\n\n    "}
              <span style={{ opacity: 0.7 }}>{fits ? summary.padEnd(width - 4 - keyText.length) : summary + "\n    "}</span>
              <span style={{ opacity: 0.7 }}>{key}</span>
            </>
          )}
        </span>
      </pre>
      <table style={hidden}>
        <caption>{summary}</caption>
        <thead><tr><th scope="col">Date</th><th scope="col">{noun[0].toUpperCase() + noun.slice(1)}s</th></tr></thead>
        <tbody>
          {shown.map(([t, c]) => <tr key={t}><td>{human(t)}</td><td>{c.toLocaleString("en-US")}</td></tr>)}
        </tbody>
      </table>
    </div>
  );
}
