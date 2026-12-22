"use client";
// AsciiUI · Cohort grid · https://asciiui.site/components/cohort-grid
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";

export type Cohort = {
  /** When they joined: "Jan", "Week 12". */
  label: string;
  /** How many joined. */
  size: number;
  /** How many were still there after 1, 2, 3 periods, as counts. Leave out what has not happened yet. */
  kept: number[];
};
export type CohortGridProps = {
  cohorts?: Cohort[];
  title?: string;
  /** What a period is called in the header and when it is read out: "week", "month". */
  period?: string;
  /** What is counted. */
  unit?: string;
  /** The cell to look at, cohort then period from 0, if you decide that yourself. */
  active?: [cohort: number, period: number] | null;
  onActiveChange?: (cell: [cohort: number, period: number] | null) => void;
  /** Width in characters, or "auto" to fill the container, up to 110. Periods that don't fit are reached by scrolling. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 is the heat, --ascii-2 is above the average, --ascii-4 below it. */
  palette?: string[];
  /** How fast it is drawn the first time it is seen: 2 is twice as fast. */
  speed?: number;
  /** Show it whole at once. */
  paused?: boolean;
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const SHEET: CSSProperties = { position: "relative", minWidth: 0, fontFamily: FONT, lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none" };
/** A place on the grid, in characters and rows. */
const at = (x: number, y: number, more?: CSSProperties): CSSProperties => ({ position: "absolute", left: `${x}ch`, top: `${y}em`, whiteSpace: "pre", ...more });
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
// Frames: half strength as one layer, and clipped to the row, so strokes that overlap where they join never show as darker dots.
const LINE: CSSProperties = { color: "var(--ascii-line, currentColor)", opacity: "var(--ascii-line, 0.5)" as unknown as number, display: "inline-block", height: "1em", overflowX: "visible", overflowY: "clip", verticalAlign: "top" };
const HOT: CSSProperties = { color: "var(--ascii-1, #2F81F7)" };
const HIDE: CSSProperties = { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" };
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);
const BARS = "▁▂▃▄▅▆▇█";
const BLOCK: CSSProperties = { display: "inline-block", height: "1em", verticalAlign: "top", clipPath: "inset(-0.4px -1px)", textShadow: "0.4px 0 currentColor, -0.4px 0 currentColor" };
const ROW = 1.75;

/** Who came back: a row for everyone who joined together, a column for each period since. Colour shows how many stayed, the curve on top is the average. */
export default function CohortGrid({ cohorts = [], title = "Who comes back", period = "week", unit = "people", active, onActiveChange, width = "auto", palette, speed = 1, paused = false, color, className }: CohortGridProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), pane = useRef<HTMLDivElement>(null), cells = useRef<HTMLDivElement>(null);
  const [autoCols, setAutoCols] = useState(72), [own, setOwn] = useState<[number, number] | null>(null);
  const W = Math.min(110, width === "auto" ? autoCols : Math.max(28, Math.round(width))), on = active === undefined ? own : active;

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(28, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  const rows = cohorts.filter((c) => c.size > 0), cols = Math.max(0, ...rows.map((c) => c.kept.length)) + 1, some = rows.length > 0;
  /** 0 to 1 the first time it is seen, 1 from then on. */
  const [drawn, setDrawn] = useState(1);
  useEffect(() => {
    const el = box.current;
    if (!el || !some || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, p = 0, last = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const tick = (now: number) => { p = Math.min(1, p + (last ? (Math.min(now - last, 60) * speed) / 900 : 0)); last = now; setDrawn(p); if (p < 1) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.25 });
    io.observe(el);
    return () => { cancelAnimationFrame(raf); io.disconnect(); setDrawn(1); };
  }, [some, paused, speed]);
  /** The share still there: period 0 is everyone. Undefined for what is still to come. */
  const share = (r: number, c: number) => { const k = rows[r], v = c === 0 ? k?.size : k?.kept[c - 1]; return v === undefined || !k ? undefined : Math.min(1, Math.max(0, v / k.size)); };
  // The average counts people, not cohorts, so a large one weighs more.
  const mean = Array.from({ length: cols }, (_, c) => { const have = rows.filter((_, r) => share(r, c) !== undefined), all = have.reduce((a, k) => a + k.size, 0); return all ? have.reduce((a, k) => a + (c ? k.kept[c - 1] : k.size), 0) / all : 0; });
  const seen = rows.flatMap((_, r) => Array.from({ length: cols - 1 }, (_, c) => share(r, c + 1)).filter((v) => v !== undefined)), lo = seen.length ? Math.min(...seen) : 0, hi = Math.max(lo + 0.01, ...seen);

  const short = (v: number) => (v >= 9950 ? `${Math.round(v / 1e3)}k` : v.toLocaleString("en-US")), lw = Math.min(12, Math.max(6, ...rows.map((r) => r.label.length))), sw = Math.max(4, ...rows.map((r) => short(r.size).length)), least = lw + sw + 3, cw = Math.max(5, Math.min(8, Math.floor((W - least) / Math.max(1, cols)))), D = cw * cols, scrolls = D > W - least, H = rows.length * ROW;
  // The columns end at the right edge; what is left over goes between the names and the numbers.
  const L = scrolls ? least : W - D, room = W - L;

  const focus = (c: [number, number] | null) => { if (c?.[0] === on?.[0] && c?.[1] === on?.[1]) return; if (active === undefined) setOwn(c); onActiveChange?.(c); };
  const find = (e: PointerEvent) => { const b = cells.current!.getBoundingClientRect(), c = Math.floor(((e.clientX - b.left) / b.width) * cols), r = Math.floor(((e.clientY - b.top) / b.height) * rows.length); focus(share(r, c) === undefined ? null : [r, c]); };
  const key = (e: KeyboardEvent) => {
    if (e.key === "Escape") return focus(null);
    const [r, c] = on ?? [0, -1], to = { ArrowRight: [r, c + 1], ArrowLeft: [r, c - 1], ArrowDown: [r + 1, Math.max(0, c)], ArrowUp: [r - 1, Math.max(0, c)], Home: [r, 0], End: [r, rows[r]?.kept.length ?? 0] }[e.key];
    if (!to) return;
    e.preventDefault();
    if (to[0] < 0 || to[0] >= rows.length) return;
    const next: [number, number] = [to[0], Math.max(0, Math.min(rows[to[0]].kept.length, to[1]))], el = pane.current;
    focus(next);
    if (el) { const ch = el.scrollWidth / D, x = next[1] * cw * ch; if (x < el.scrollLeft) el.scrollLeft = x; else if (x + cw * ch > el.scrollLeft + el.clientWidth) el.scrollLeft = x + cw * ch - el.clientWidth; }
  };

  const pct = (v: number) => `${Math.round(v * 100)}%`, when = (c: number) => (c === 0 ? "at the start" : `after ${c} ${period}${c === 1 ? "" : "s"}`), here = on && share(on[0], on[1]) !== undefined ? on : null;
  const v = here ? share(here[0], here[1])! : 0, row = here ? rows[here[0]] : null, off = here ? Math.round(v * 100) - Math.round(mean[here[1]] * 100) : 0, stay = here ? (here[1] ? row!.kept[here[1] - 1] : row!.size) : 0;
  const read = here ? [`${row!.label}, ${when(here[1])}`, `${stay.toLocaleString("en-US")} of ${row!.size.toLocaleString("en-US")} ${unit}`] : [], gap = here && here[1] ? (off === 0 ? "average" : `${Math.abs(off)} ${off > 0 ? "over" : "under"} average`) : "";
  const last = cols - 1, sum = some && last > 0 ? `${pct(mean[last])} stay ${last} ${period}${last === 1 ? "" : "s"}` : "";
  const cap = (s: string) => s[0]?.toUpperCase() + s.slice(1), tall = 3;
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div aria-hidden="true" style={{ position: "relative", width: `${W}ch`, height: "2.5em", marginTop: 4 }}><span style={at(0, 0, { fontWeight: 700 })}>{cut(title, W - sum.length - 2)}</span><span style={at(W - sum.length, 0, DIM)}>{sum}</span></div>
      {some ? (
        <div style={{ display: "flex", width: `${W}ch` }}>
          <div aria-hidden="true" style={{ position: "relative", flex: "none", width: `${L}ch`, height: `${tall + 2 + H}em` }}>
            <span style={at(0, tall - 1, DIM)}>average</span>
            <span style={at(0, tall + 0.5, DIM)}>joined</span>
            {rows.map((r, i) => <span key={i} style={at(0, tall + 2 + i * ROW, { height: `${ROW}em`, lineHeight: `calc(${ROW}em - 2px)`, fontWeight: here?.[0] === i ? 700 : undefined })}>{cut(r.label, lw).padEnd(L - sw - 2)}<span style={DIM}>{short(r.size).padStart(sw)}</span></span>)}
          </div>
          <div ref={pane} style={{ width: `${Math.min(room, D)}ch`, overflowX: scrolls ? "auto" : undefined, overflowY: "hidden", overscrollBehaviorX: "contain" }}>
            <div style={{ position: "relative", width: `${D}ch`, height: `${tall + 2 + H}em` }}>
              {mean.map((m, c) => {
                // Two characters of column to a period, up to three rows high.
                const e = Math.max(1, Math.round(m * tall * 8)), hot = here?.[1] === c;
                return (
                  <span key={c} aria-hidden="true">
                    {/* One layer to a bar, so see-through blocks never overlap into bands. */}
                    <span style={{ position: "absolute", left: `${c * cw}ch`, top: 0, width: `${cw - 1}ch`, height: `${tall}em`, ...(hot ? HOT : { opacity: 0.34 }) }}>{Array.from({ length: tall }, (_, k) => { const f = Math.min(8, e - k * 8); return f > 0 ? <span key={k} style={at(0, tall - 1 - k, { ...BLOCK, position: "absolute" })}>{BARS[f - 1].repeat(cw - 1)}</span> : null; })}</span>
                    <span style={at(c * cw, tall + 0.5, { width: `${cw - 1}ch`, textAlign: "center", ...(hot ? { fontWeight: 700 } : DIM) })}>{c === 0 ? "new" : `${period[0].toUpperCase()}${c}`}</span>
                  </span>
                );
              })}
              <div ref={cells} role="slider" tabIndex={0} aria-label={`${title}. Arrow keys move over the cells`} aria-valuemin={0} aria-valuemax={rows.length * cols - 1} aria-valuenow={here ? here[0] * cols + here[1] : 0} aria-valuetext={here ? `${read.join(": ")}, ${pct(v)}${gap ? `, ${gap}` : ""}` : sum || title} onPointerMove={find} onPointerDown={find} onPointerLeave={() => focus(null)} onBlur={() => focus(null)} onKeyDown={key} style={{ position: "absolute", left: 0, top: `${tall + 2}em`, width: `${D}ch`, height: `${H}em`, outlineOffset: -1 }}>
                {rows.flatMap((_, r) => Array.from({ length: cols }, (_, c) => {
                  const s = share(r, c), me = here?.[0] === r && here[1] === c, heat = s === undefined ? 0 : c === 0 ? 0 : Math.round((12 + ((s - lo) / (hi - lo)) * 58) * Math.max(0, Math.min(1, drawn * 3 - ((r + c) / (rows.length + cols)) * 2)));
                  return (
                    <span key={`${r}-${c}`} aria-hidden="true" style={{ position: "absolute", left: `${c * cw}ch`, top: `${r * ROW}em`, width: `calc(${cw}ch - 2px)`, height: `calc(${ROW}em - 2px)`, lineHeight: `calc(${ROW}em - 2px)`, textAlign: "center", borderRadius: 2, background: heat ? `color-mix(in srgb, var(--ascii-1, #2F81F7) ${heat}%, transparent)` : undefined, boxShadow: me ? "inset 0 0 0 1px currentColor" : undefined, fontWeight: me ? 700 : undefined, color: s === undefined ? "color-mix(in srgb, currentColor 30%, transparent)" : c === 0 ? DIM.color : undefined }}>{s === undefined ? "·" : pct(s)}</span>
                  );
                }))}
              </div>
            </div>
          </div>
        </div>
      ) : <div style={{ ...DIM, padding: "1em 0 2em" }}>Nobody has joined yet.</div>}
      <pre aria-hidden="true" hidden={!some} style={{ ...PRE, paddingTop: "0.5em" }}><span style={LINE}>{"─".repeat(W)}</span></pre>
      <div aria-hidden="true" style={{ position: "relative", width: `${W}ch`, height: W < 58 ? "3.25em" : "2em", marginBottom: 4 }}>
        {here ? <><span style={at(0, 0.5, { fontWeight: 700 })}>{pct(v)}</span><span style={at(5, 0.5)}>{cut(read[0], W - 6)}</span><span style={at(W < 58 ? 5 : read[0].length + 8, W < 58 ? 1.75 : 0.5, DIM)}>{read[1]}{gap ? <span style={{ color: off > 0 ? "var(--ascii-2, #2DA44E)" : off < 0 ? "var(--ascii-4, #CF222E)" : undefined }}>{W < 58 ? "" : `   ${off > 0 ? "▲" : off < 0 ? "▼" : "="} ${gap}`}</span> : null}</span></>
          : some ? <span style={at(0, 0.5, DIM)}>{`${pct(lo)} `}<span>{[12, 26, 41, 55, 70].map((h) => <span key={h} style={{ display: "inline-block", width: "3ch", height: "1em", verticalAlign: "top", background: `color-mix(in srgb, var(--ascii-1, #2F81F7) ${h}%, transparent)` }}>{"   "}</span>)}</span>{` ${pct(hi)}`}</span> : null}
      </div>
      <div style={HIDE}><table><caption>{title}</caption><thead><tr><th scope="col">Joined</th><th scope="col">{cap(unit)}</th>{Array.from({ length: Math.max(0, cols - 1) }, (_, c) => <th key={c} scope="col">{cap(period)} {c + 1}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}><th scope="row">{r.label}</th><td>{r.size}</td>{Array.from({ length: cols - 1 }, (_, c) => <td key={c}>{share(i, c + 1) === undefined ? "" : pct(share(i, c + 1)!)}</td>)}</tr>)}</tbody></table></div>
    </div>
  );
}
