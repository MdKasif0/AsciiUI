import type { CSSProperties } from "react";
// AsciiUI · Sparkline · https://asciiui.site/components/sparkline
// MIT licence. Free for personal and commercial use. No credit needed.

const TICKS = "▁▂▃▄▅▆▇█";

export type SparklineProps = {
  /** The values, oldest first. One character each. A value that is not a number leaves a gap. */
  values?: number[];
  /** Bottom of the scale. Defaults to the smallest value. */
  min?: number;
  /** Top of the scale. Defaults to the largest value. */
  max?: number;
  /** Print the last value after the line. */
  label?: boolean;
  /** Print the lowest and highest values on a second line. */
  range?: boolean;
  /** Digits after the point in the printed values. Default: as many as your numbers have (up to 3), so none is rounded. */
  decimals?: number;
  /** What the values are, for screen readers and the hidden table: "Visitors per day". */
  title?: string;
  color?: string;
  className?: string;
};

const hidden: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
const ok = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** A one-line chart of numbers in ▁▂▃▄▅▆▇█: the history dimmed, the latest point bright, with its value and the range if you want them. */
export default function Sparkline({ values = [], min, max, label = true, range = false, decimals, title = "Values", color = "currentColor", className }: SparklineProps) {
  const real = values.filter(ok);
  const places = decimals ?? Math.min(3, Math.max(0, ...real.map((v) => (String(v).split(".")[1] ?? "").length)));
  const fmt = (v: number) => v.toLocaleString("en-US", { minimumFractionDigits: places, maximumFractionDigits: places });
  const style: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", color };

  if (!real.length) {
    return (
      <pre className={className} style={style} role="img" aria-label={`${title}: no data`}>
        <span aria-hidden="true" style={{ opacity: 0.55 }}>{"╌╌╌╌╌╌ no data"}</span>
      </pre>
    );
  }

  const lo = min ?? Math.min(...real), hi = max ?? Math.max(...real), span = hi - lo;
  // Values outside min..max sit on the bottom or top tick; an even line (span 0) sits in the middle.
  const tick = (v: number) => TICKS[span > 0 ? Math.round(Math.min(1, Math.max(0, (v - lo) / span)) * 7) : 3];
  const line = values.map((v) => (ok(v) ? tick(v) : " ")).join("");
  const last = real[real.length - 1], low = Math.min(...real), high = Math.max(...real);
  const lowText = `min ${fmt(low)}`, highText = `max ${fmt(high)}`;
  const gap = Math.max(2, line.length - lowText.length - highText.length);
  let end = values.length - 1;
  while (end > 0 && !ok(values[end])) end--;

  return (
    <div className={className} style={{ position: "relative", color }}>
      <pre style={style} role="img" aria-label={`${title}: ${real.length} values from ${fmt(low)} to ${fmt(high)}, last ${fmt(last)}`}>
        <span aria-hidden="true">
          {/* The history sits back; the latest point and its value are at full strength. */}
          <span style={{ opacity: 0.55 }}>{line.slice(0, end)}</span>
          {line.slice(end, end + 1)}
          <span style={{ opacity: 0.55 }}>{line.slice(end + 1)}</span>
          {label && ` ${fmt(last)}`}
          {/* A blank row: at line-height 1 the tallest tick would touch the range text. */}
          {range && <span style={{ opacity: 0.55 }}>{`\n\n${lowText}${" ".repeat(gap)}${highText}`}</span>}
        </span>
      </pre>
      <table style={hidden}>
        <caption>{title}</caption>
        <thead><tr><th scope="col">Point</th><th scope="col">Value</th></tr></thead>
        <tbody>
          {values.map((v, i) => <tr key={i}><td>{i + 1}</td><td>{ok(v) ? fmt(v) : "No value"}</td></tr>)}
        </tbody>
      </table>
    </div>
  );
}
