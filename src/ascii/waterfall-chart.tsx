"use client";
// AsciiUI · Waterfall chart · https://asciiui.site/components/waterfall-chart
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";

export type WaterfallStep = {
  label: string;
  /** What it adds, or takes away when negative. The first is where it starts. Leave it out for a total: the sum so far. */
  value?: number;
  /** Shown while this step is looked at. */
  note?: string;
};
export type WaterfallChartProps = {
  steps?: WaterfallStep[];
  title?: string;
  /** How to write a number: (n) => "$" + n. */
  format?: (n: number) => string;
  /** Text before and after each number, for when you can't pass a function: "$", "k". */
  prefix?: string;
  suffix?: string;
  /** The step to look at, if you decide that yourself. */
  active?: number | null;
  onActiveChange?: (index: number | null) => void;
  /** Rows the columns may take. */
  height?: number;
  /** Width in characters, or "auto" to fill the container, up to 110. Without room for columns it lies on its side. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 is a total, --ascii-2 adds, --ascii-4 takes away. */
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
const HIDE: CSSProperties = { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" };
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);
/** Words over at most two lines of n characters. */
const two = (s: string, n: number) => { const out = [""]; for (const w of s.split(" ")) { const p = out[out.length - 1]; if (!p) out[out.length - 1] = w; else if ((p + " " + w).length <= n) out[out.length - 1] = p + " " + w; else out.push(w); } return (out.length > 2 ? [out[0], out.slice(1).join(" ")] : out).map((l) => cut(l, n)); };

/** How one number became another: each step starts where the last one ended, falls are hatched as well as red, and every step says what share it took. */
export default function WaterfallChart({ steps = [], title = "From start to end", format, prefix = "", suffix = "", active, onActiveChange, height = 13, width = "auto", palette, speed = 1, paused = false, color, className }: WaterfallChartProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), plot = useRef<HTMLDivElement>(null);
  const [autoCols, setAutoCols] = useState(72), [own, setOwn] = useState<number | null>(null), [drawn, setDrawn] = useState(steps.length + 1);
  const W = Math.min(110, width === "auto" ? autoCols : Math.max(28, Math.round(width))), n = steps.length, on = active === undefined ? own : active;

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(28, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  // Step by step the first time it is seen: each bar grows out of the end of the one before.
  useEffect(() => {
    const el = box.current;
    if (!el || !n || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, p = 0, last = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const tick = (now: number) => { p += last ? (Math.min(now - last, 60) * speed) / 150 : 0; last = now; setDrawn(p); if (p < n + 1) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.3 });
    io.observe(el);
    return () => { cancelAnimationFrame(raf); io.disconnect(); setDrawn(n + 1); };
  }, [n, paused, speed]);

  const say = (v: number) => format?.(v) ?? `${v < 0 ? "−" : ""}${prefix}${Math.abs(v).toLocaleString("en-US", { maximumFractionDigits: 1 })}${suffix}`, signed = (v: number) => (v > 0 ? "+" : "") + say(v);
  // Each bar from where it starts to where it ends. A total stands on the ground.
  const bars = steps.reduce<{ from: number; to: number; total: boolean }[]>((out, s) => { const run = out[out.length - 1]?.to ?? 0; return [...out, s.value === undefined || !out.length ? { from: 0, to: s.value ?? run, total: true } : { from: run, to: run + s.value, total: false }]; }, []);
  const lo = Math.min(0, ...bars.flatMap((b) => [b.from, b.to])), hi = Math.max(0, ...bars.flatMap((b) => [b.from, b.to]), lo + 1), span = hi - lo, grown = (i: number) => { const k = Math.max(0, Math.min(1, drawn - i)); return 1 - (1 - k) ** 3; };
  const base = bars.find((b) => b.total || b.from === 0)?.to || 1, share = (v: number) => `${Math.abs((v / base) * 100).toFixed(Math.abs(v / base) < 0.1 ? 1 : 0)}%`;

  const col = Math.min(16, (W + 2) / Math.max(1, n)), longest = Math.max(...bars.map((b, i) => (b.total ? say(b.to) : signed(steps[i].value!)).length), 1), up = col >= Math.max(8, longest + 1), D = col * n - 2;
  const focus = (i: number | null) => { if (i === on) return; if (active === undefined) setOwn(i); onActiveChange?.(i); };
  const find = (e: PointerEvent) => { const r = plot.current!.getBoundingClientRect(), k = up ? (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height; focus(Math.max(0, Math.min(n - 1, Math.floor(k * n)))); };
  const key = (e: KeyboardEvent) => { if (e.key === "Escape") return focus(null); const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], to = e.key === "Home" ? 0 : e.key === "End" ? n - 1 : by ? (on === null ? (by > 0 ? 0 : n - 1) : on + by) : undefined; if (to === undefined) return; e.preventDefault(); focus(Math.max(0, Math.min(n - 1, to))); };

  const hue = (i: number) => (bars[i].total ? "var(--ascii-1, #2F81F7)" : steps[i].value! >= 0 ? "var(--ascii-2, #2DA44E)" : "var(--ascii-4, #CF222E)"), falls = (i: number) => !bars[i].total && steps[i].value! < 0;
  /** A bar is real characters, cut to its exact length. */
  const fill = (i: number, w: number, h: number): ReactNode => <span style={{ position: "absolute", inset: 0, overflow: "hidden", color: hue(i), background: falls(i) ? `color-mix(in srgb, ${hue(i)} 24%, transparent)` : hue(i), opacity: on !== null && on !== i ? 0.45 : 1 }}>{Array.from({ length: Math.ceil(h) }, (_, k) => <span key={k} style={{ display: "block", height: "1em" }}>{(falls(i) ? "╱" : "█").repeat(Math.ceil(w))}</span>)}</span>;
  const words = (i: number) => (bars[i].total ? say(bars[i].to) : signed(steps[i].value!)), H = Math.max(6, Math.round(height)), y = (v: number) => ((hi - v) / span) * H, labels = steps.map((s) => two(s.label, Math.floor(col) - 1)), deep = Math.max(1, ...labels.map((l) => l.length));
  const lw = Math.min(16, Math.max(6, ...steps.map((s) => s.label.length))), X = lw + 1, room = Math.max(6, W - X - longest - 1), x = (v: number) => ((v - lo) / span) * room, ROW = 2;
  const here = on !== null && bars[on] ? on : null, read = here === null ? "" : `${steps[here].label}: ${words(here)}`, more = here === null ? "" : bars[here].total ? (here ? `${share(bars[here].to)} of ${say(base)}` : "where it starts") : `${share(steps[here].value!)} of ${say(base)}, leaves ${say(bars[here].to)}`;
  const first = bars[0]?.to ?? 0, end = bars[n - 1]?.to ?? 0, sum = n > 1 ? `${say(first)} to ${say(end)}` : "";
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div aria-hidden="true" style={{ position: "relative", width: `${W}ch`, height: "2.5em", marginTop: 4 }}><span style={at(0, 0, { fontWeight: 700 })}>{cut(title, W - sum.length - 2)}</span><span style={at(W - sum.length, 0, DIM)}>{sum}</span></div>
      {n ? (
        <div
          ref={plot} role="slider" tabIndex={0} aria-label={`${title}. Arrow keys move over the steps`} aria-valuemin={0} aria-valuemax={n - 1} aria-valuenow={here ?? 0} aria-valuetext={here === null ? sum : `${read}, ${more}${steps[here].note ? `. ${steps[here].note}` : ""}`}
          onPointerMove={find} onPointerDown={find} onPointerLeave={(e) => { if (e.pointerType !== "touch") focus(null); }} onBlur={() => focus(null)} onKeyDown={key}
          style={{ position: "relative", width: `${up ? D : W}ch`, height: up ? `${H + 2.75 + deep * 1.2}em` : `${n * ROW}em`, outlineOffset: 6 }}
        >
          {up ? <span aria-hidden="true" style={at(0, 1.25 + y(0) - 0.5, { ...LINE, width: `${D}ch`, overflow: "hidden" })}>{"─".repeat(Math.ceil(D))}</span> : null}
          {steps.map((s, i) => {
            const b = bars[i], g = grown(i), to = b.from + (b.to - b.from) * g, top = Math.max(b.from, to), low = Math.min(b.from, to), me = here === i, next = i < n - 1 && drawn > i + 1;
            if (up) {
              const t = y(top), h = Math.max(b.from === b.to ? 0.12 : 0, ((top - low) / span) * H), w = col - 2;
              return (
                <span key={i} aria-hidden="true">
                  {g > 0 ? <span style={{ ...at(i * col, 1.25 + t), width: `${w}ch`, height: `${h}em` }}>{fill(i, w, h)}</span> : null}
                  {g > 0.6 ? <span style={at(i * col, t, { width: `${w}ch`, textAlign: "center", fontWeight: me || b.total ? 700 : undefined })}>{words(i)}</span> : null}
                  {next ? <span style={{ ...at(i * col + w, 1.25 + y(b.to)), width: "2ch", borderTop: "1.5px solid color-mix(in srgb, currentColor 45%, transparent)", marginTop: -0.75 }} /> : null}
                  <span style={at(i * col, H + 2.25, { width: `${w + 1}ch`, marginLeft: "-0.5ch", textAlign: "center", lineHeight: 1.2, ...(me ? { fontWeight: 700 } : DIM) })}>{labels[i].join("\n")}</span>
                </span>
              );
            }
            const a = x(low), w = Math.max(b.from === b.to ? 0.3 : 0, ((top - low) / span) * room);
            return (
              <span key={i} aria-hidden="true">
                <span style={at(0, i * ROW + 0.25, me || b.total ? { fontWeight: 700 } : undefined)}>{cut(s.label, lw)}</span>
                {g > 0 ? <span style={{ ...at(X + a, i * ROW), width: `${w}ch`, height: "1.4em" }}>{fill(i, w, 1.4)}</span> : null}
                {next ? <span style={{ ...at(X + x(b.to), i * ROW + 1.4), height: `${ROW - 1.4}em`, borderLeft: "1.5px solid color-mix(in srgb, currentColor 45%, transparent)", marginLeft: -0.75 }} /> : null}
                {g > 0.6 ? <span style={at(W - words(i).length, i * ROW + 0.25, me || b.total ? { fontWeight: 700 } : undefined)}>{words(i)}</span> : null}
              </span>
            );
          })}
        </div>
      ) : <div style={{ ...DIM, padding: "1em 0 2em" }}>No steps to show.</div>}
      <pre aria-hidden="true" hidden={!n} style={{ ...PRE, paddingTop: "0.5em" }}><span style={LINE}>{"─".repeat(W)}</span></pre>
      <div aria-hidden="true" style={{ position: "relative", width: `${W}ch`, height: W < 58 ? "3.25em" : "2em", marginBottom: 4 }}>
        {here !== null ? <><span style={at(0, 0.5)}><b>{cut(steps[here].label, 22)}</b>{`  ${words(here)}`}</span><span style={at(W < 58 ? 0 : Math.min(22, steps[here].label.length) + words(here).length + 5, W < 58 ? 1.75 : 0.5, DIM)}>{cut(steps[here].note && W >= 58 ? `${more}. ${steps[here].note}` : more, W < 58 ? W : W - 27 - words(here).length)}</span></>
          : n ? <span style={at(0, 0.5, DIM)}><span style={{ color: "var(--ascii-2, #2DA44E)" }}>██</span> adds   <span style={{ color: "var(--ascii-4, #CF222E)" }}>╱╱</span> takes away   <span style={{ color: "var(--ascii-1, #2F81F7)" }}>██</span> {W < 48 ? "total" : "start and totals"}</span> : null}
      </div>
      <div style={HIDE}><table><caption>{title}</caption><thead><tr><th scope="col">Step</th><th scope="col">Change</th><th scope="col">Running total</th></tr></thead><tbody>{steps.map((s, i) => <tr key={i}><th scope="row">{s.label}</th><td>{bars[i].total ? (i ? "total" : "start") : signed(s.value!)}</td><td>{say(bars[i].to)}</td></tr>)}</tbody></table></div>
    </div>
  );
}
