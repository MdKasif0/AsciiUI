import { Fragment, type CSSProperties } from "react";
// AsciiUI · Bar chart · https://asciiui.site/components/bar-chart
// MIT licence. Free for personal and commercial use. No credit needed.

/** Left-aligned eighths of a cell, ▏ (1/8) to ▉ (7/8): the end of a bar lands within an eighth of its value. */
const EIGHTHS = "▏▎▍▌▋▊▉";

export type BarDatum = { label: string; value: number };

export type BarChartProps = {
  /** One bar each, in this order. A value that is not a number gets no bar and a dash. */
  data?: BarDatum[];
  /** Length of the longest bar in characters. */
  width?: number;
  /** The value the longest bar stands for. Defaults to the largest value. */
  max?: number;
  /** Print each value after its bar. */
  showValues?: boolean;
  /** Labels longer than this are cut with an ellipsis. */
  labelWidth?: number;
  /** Digits after the point in the printed values. Default: as many as your numbers have (up to 3), so none is rounded. */
  decimals?: number;
  /** Written after each printed value: "%", " ms". */
  unit?: string;
  /** What the bars show, for screen readers and the hidden table: "Visits by browser". */
  title?: string;
  color?: string;
  className?: string;
};

const hidden: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
const ok = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** The bar in whole blocks plus one partial block, so 12.4 of 24 reads differently from 12.6. Zero and below draw nothing. */
function bar(value: number, max: number, width: number) {
  const eighths = max > 0 && value > 0 ? Math.round((Math.min(value, max) / max) * width * 8) : 0;
  return "█".repeat(Math.floor(eighths / 8)) + (eighths % 8 ? EIGHTHS[(eighths % 8) - 1] : "");
}

/** Horizontal bars of █ with eighth-blocks at the ends on a dotted track, labels right-aligned to the axis, a row of air between bars and the leader at full strength. */
export default function BarChart({ data = [], width = 24, max, showValues = true, labelWidth = 14, decimals, unit = "", title = "Bar chart", color = "currentColor", className }: BarChartProps) {
  const style: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", color };
  const places = decimals ?? Math.min(3, Math.max(0, ...data.map((d) => (Number.isFinite(d.value) ? String(d.value).split(".")[1] ?? "" : "").length)));
  const fmt = (v: number) => v.toLocaleString("en-US", { minimumFractionDigits: places, maximumFractionDigits: places }) + unit;

  if (!data.length) {
    return (
      <pre className={className} style={style} role="img" aria-label={`${title}: no data`}>
        <span aria-hidden="true" style={{ opacity: 0.55 }}>{"┆\n┆ no data\n┆"}</span>
      </pre>
    );
  }

  const W = Math.max(4, Math.round(width));
  const top = max ?? Math.max(0, ...data.map((d) => d.value).filter(ok));
  const cut = (s: string) => (s.length > labelWidth ? s.slice(0, Math.max(1, labelWidth - 1)) + "…" : s);
  const labels = data.map((d) => cut(String(d.label)));
  const L = Math.max(...labels.map((l) => l.length));
  const values = data.map((d) => (ok(d.value) ? fmt(d.value) : "–"));
  const V = Math.max(...values.map((v) => v.length));
  const best = Math.max(...data.map((d) => d.value).filter(ok));

  return (
    <div className={className} style={{ position: "relative", color }}>
      <pre style={style} role="img" aria-label={`${title}: ${data.map((d, i) => `${d.label} ${values[i]}`).join(", ")}`}>
        <span aria-hidden="true">
          {data.map((d, i) => {
            const b = ok(d.value) ? bar(d.value, top, W) : "";
            const lead = ok(d.value) && d.value === best;
            // The rest of the row is a faint dotted track, so every bar reads against the same full width.
            const track = Array.from({ length: W - b.length }, (_, k) => ((b.length + k) % 2 ? "·" : " ")).join("");
            return (
              <Fragment key={i}>
                {i > 0 && <span style={{ opacity: 0.35 }}>{`${" ".repeat(L)} │\n`}</span>}
                <span style={{ opacity: lead ? 1 : 0.7 }}>{labels[i].padStart(L)}</span>
                <span style={{ opacity: 0.35 }}>{" │"}</span>
                <span style={{ opacity: lead ? 1 : 0.8 }}>{b}</span>
                <span style={{ opacity: 0.25 }}>{track}</span>
                {showValues && <span style={{ opacity: lead ? 1 : 0.7 }}>{"  " + values[i].padStart(V)}</span>}
                {i < data.length - 1 ? "\n" : null}
              </Fragment>
            );
          })}
        </span>
      </pre>
      <table style={hidden}>
        <caption>{title}</caption>
        <thead><tr><th scope="col">Label</th><th scope="col">Value</th></tr></thead>
        <tbody>
          {data.map((d, i) => <tr key={i}><th scope="row">{d.label}</th><td>{ok(d.value) ? values[i] : "No value"}</td></tr>)}
        </tbody>
      </table>
    </div>
  );
}
