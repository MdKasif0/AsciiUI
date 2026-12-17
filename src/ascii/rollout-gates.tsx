"use client";
// AsciiUI · Rollout gates · https://asciiui.site/components/rollout-gates
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from "react";

export type RolloutGate = { name: string; series: (number | null)[]; limit: number; unit?: string; above?: boolean };

export type RolloutGatesProps = {
  /** The share of traffic on the new version at each step, in percent. */
  steps?: number[];
  /** The checks. series runs across the whole rollout (spread evenly over the steps); a value past limit fails the
   *  gate. above: the value must stay at or above limit (success rate) instead of at or below it. */
  gates?: RolloutGate[];
  /** The step reached (index into steps), for a still picture or where autoplay stops while running. */
  current?: number;
  /** The outcome. Leave it out to let the data decide: the first value past a limit rolls back. */
  state?: "running" | "passed" | "rolledBack";
  /** Controlled story step: show the rollout as it stands after this step (index into steps). */
  step?: number;
  /** Play the rollout step by step, then hold and start again. */
  autoplay?: boolean;
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** What is rolling out, for screen readers and the hidden table. */
  title?: string;
  /** Colours for --ascii-1 to --ascii-4: --ascii-2 passing, --ascii-4 failing. */
  palette?: string[];
  /** Frames per second at most. */
  fps?: number;
  /** Playback speed: 2 is twice as fast. */
  speed?: number;
  /** Stop where it is. */
  paused?: boolean;
  color?: string;
  className?: string;
};

type Tone = "fg" | "dim" | "ok" | "bad";
type Grid = { ch: string[]; tn: Tone[] }[];
const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const HIDDEN: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
const ROW: Partial<CSSStyleDeclaration> = { display: "inline-block", height: "1em", overflow: "clip", verticalAlign: "top" };
// Dim is your --ascii-dim, or the text at 45% opacity applied to a run as a whole (a colour in --ascii-dim makes the
// opacity invalid, so it falls back to 1).
const CSS: Record<Tone, string> = { fg: "", dim: "color:var(--ascii-dim,currentColor);opacity:var(--ascii-dim,0.45)", ok: "color:var(--ascii-2,#2DA44E)", bad: "color:var(--ascii-4,#CF222E)" };
const EIGHTHS = "▁▂▃▄▅▆▇█";
const MOVE = 800, CHECK = 380, REST = 500, BACK = 1000, HOLD = 3000, CHART_H = 3;

const ok = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const num = (v: number) => { const s = Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2); return s.includes(".") ? s.replace(/\.?0+$/, "") : s; };
const blank = (w: number, h: number): Grid => Array.from({ length: h }, () => ({ ch: Array(w).fill(" "), tn: Array(w).fill("fg") }));
function put(g: Grid, y: number, x: number, text: string, tone: Tone) {
  const r = g[y];
  if (r) [...text].forEach((c, i) => { if (x + i >= 0 && x + i < r.ch.length) { r.ch[x + i] = c; r.tn[x + i] = tone; } });
}
/** Writes the grid into the <pre>: a clipped inline-block per row, a span per run of a tone, a newline between rows. */
function paint(pre: HTMLElement, g: Grid) {
  while (pre.childElementCount > g.length) { const last = pre.lastElementChild!; if (last.previousSibling?.nodeType === 3) last.previousSibling.remove(); last.remove(); }
  g.forEach((r, y) => {
    const runs: [string, Tone][] = [];
    r.ch.forEach((c, x) => (runs.length && runs[runs.length - 1][1] === r.tn[x] ? (runs[runs.length - 1][0] += c) : runs.push([c, r.tn[x]])));
    let row = pre.children[y] as HTMLElement | undefined;
    if (!row) { if (y) pre.append("\n"); row = pre.appendChild(document.createElement("span")); Object.assign(row.style, ROW); }
    while (row.childElementCount > runs.length) row.lastElementChild!.remove();
    runs.forEach(([text, tone], i) => {
      const s = (row.children[i] as HTMLElement) ?? row.appendChild(document.createElement("span"));
      if (s.textContent !== text) s.textContent = text;
      if (s.dataset.t !== tone) { s.dataset.t = tone; s.style.cssText = CSS[tone]; }
    });
  });
}
function createClock() {
  const c = { t: 0, hold: false, tick(dt: number, end: number) { if (!c.hold) c.t = (c.t + dt) % end; }, set(t: number) { c.t = t; }, holding(h: boolean) { c.hold = h; } };
  return c;
}

/** A staged release: the traffic split, the step ladder, a chart per gate against its limit, and checks that tick — or roll it back. */
export default function RolloutGates({ steps = [1, 5, 25, 50, 100], gates = [], current, state, step, autoplay = true, width = "auto", title = "Release rollout", palette, fps = 20, speed = 1, paused = false, color, className }: RolloutGatesProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), pre = useRef<HTMLPreElement>(null);
  const [autoCols, setAutoCols] = useState(72);
  const [clock] = useState(createClock);
  const W = width === "auto" ? autoCols : Math.max(40, Math.round(width));
  const S = steps.length, G = gates.length, last = Math.max(0, S - 1);
  const stepOf = (n: number, j: number) => Math.min(last, Math.floor((j * S) / Math.max(1, n)));
  const bad = (g: RolloutGate, v: number | null) => ok(v) && (g.above ? v < g.limit : v > g.limit);
  // Where the data rolls it back: the first step, then the first gate in order, with a value past its limit.
  let failAt = -1, failGate = -1;
  for (let i = 0; i <= last && failAt < 0; i++) gates.forEach((g, k) => { if (failAt < 0 && g.series.some((v, j) => stepOf(g.series.length, j) === i && bad(g, v))) { failAt = i; failGate = k; } });
  if (state === "passed") failAt = -1;
  // Told it rolled back with no breach in the data: blame the gate that came closest to its limit.
  const strain = (g: RolloutGate) => Math.max(0, ...g.series.filter(ok).map((v) => (g.above ? g.limit / Math.max(v, 1e-9) : v / (g.limit || 1))));
  if (state === "rolledBack" && failAt < 0 && G) { failAt = clamp(current ?? last, 0, last); failGate = gates.reduce((w, g, k) => (strain(g) > strain(gates[w]) ? k : w), 0); }
  const end = failAt >= 0 ? failAt : state === "running" ? clamp(current ?? last, 0, last) : last;
  const STEP = MOVE + G * CHECK + REST, backAt = failAt >= 0 ? failAt * STEP + MOVE + (failGate + 1) * CHECK + 300 : Infinity;
  const total = (failAt >= 0 ? backAt + BACK : (end + 1) * STEP) + HOLD;

  /** The rollout at time t: step shown, share on new, checks ticked at that step, and whether it has rolled back. */
  const at = (t: number) => {
    const i = Math.min(end, Math.floor(t / STEP)), local = t - i * STEP, from = i ? steps[i - 1] : 0;
    const ticks = clamp(Math.floor((local - MOVE) / CHECK) + 1, 0, G), back = t >= backAt;
    const pct = back ? steps[failAt] * (1 - ease(clamp((t - backAt) / BACK))) : from + (steps[i] - from) * ease(clamp(local / MOVE));
    return { i, pct, ticks: t >= (end + 1) * STEP ? G : ticks, back, reveal: i + clamp(local / MOVE) };
  };
  const still = step !== undefined ? Math.min(clamp(step, 0, last), end) * STEP + STEP - 1 + (failAt >= 0 && step >= failAt ? BACK + 400 : 0) : total - HOLD;

  const draw = useEffectEvent(() => {
    const el = pre.current;
    if (!el) return;
    const rows = 4 + (G ? CHART_H + 2 : 0) + G + 1, g = blank(W, S ? rows : 1);
    if (!S) { put(g, 0, 0, "┆ no steps", "dim"); paint(el, g); return; }
    const f = at(clock.t), failed = f.back || (f.i === failAt && f.ticks > failGate);
    // The split: new on the left in solid blocks, stable on the right in light shade.
    const pctTxt = `${f.pct > 0 && f.pct < 1 ? num(f.pct) : Math.round(f.pct)}%`, left = `new ${pctTxt.padStart(4)} `, right = ` ${String(100 - Number(pctTxt.slice(0, -1))).padStart(3)}% stable`;
    const bw = W - left.length - right.length, fill = Math.round((f.pct / 100) * bw * 8);
    put(g, 0, 0, left, "fg");
    put(g, 0, left.length, "█".repeat(fill >> 3) + (fill & 7 ? "▏▎▍▌▋▊▉"[(fill & 7) - 1] : ""), failed ? "bad" : "fg");
    put(g, 0, left.length + Math.ceil(fill / 8), "░".repeat(Math.max(0, bw - Math.ceil(fill / 8))), "dim");
    put(g, 0, W - right.length, right, "dim");
    // The ladder: ✓ for steps passed, ▸ for the one in progress, ✗ where it rolled back, · ahead.
    const marks = steps.map((p, k) => {
      const done = k < f.i || (k === f.i && f.ticks === G && !failed);
      return { text: `${failed && k === failAt ? "✗" : done ? "✓" : k === f.i ? "▸" : "·"} ${num(p)}%`, tone: (failed && k === failAt ? "bad" : done ? "ok" : k === f.i ? "fg" : "dim") as Tone };
    });
    const textW = marks.reduce((s, m) => s + m.text.length, 0), sep = Math.max(1, Math.min(4, Math.floor((W - textW) / Math.max(1, S - 1)) - 2));
    let x = 0;
    marks.forEach((m, k) => { put(g, 2, x, m.text, m.tone); x += m.text.length; if (k < last) { put(g, 2, x + 1, "─".repeat(sep), k < f.i ? "ok" : "dim"); x += sep + 2; } });
    // One small chart per gate: values in eighth blocks over three rows, the limit as a dashed line, breaches in red.
    if (G) {
      const per = Math.min(G, Math.max(1, Math.floor((W + 2) / 20))), cw = Math.floor((W - (per - 1) * 2) / per), y0 = 4;
      gates.forEach((gt, k) => {
        if (k >= per) return;
        // A point shows once the rollout reaches its share of the timeline.
        const x0 = k * (cw + 2), vals = gt.series, n = vals.length, shown = vals.map((v, j) => ((j * S) / Math.max(1, n) < f.reveal ? v : null));
        // The scale spans the values and the limit with a little room, so changes show and the limit sits inside.
        const a = Math.min(gt.limit, ...vals.filter(ok)), z = Math.max(gt.limit, ...vals.filter(ok)), pad = (z - a) * 0.15 || Math.abs(z) * 0.1 || 1, lo = a - pad, hi = z + pad, lv = (v: number) => Math.round(((v - lo) / (hi - lo)) * (CHART_H * 8 - 1));
        put(g, y0, x0, gt.name.slice(0, cw), "dim");
        const ly = y0 + CHART_H - Math.floor(lv(gt.limit) / 8);
        for (let c = 0; c < cw; c++) put(g, ly, x0 + c, c % 2 ? " " : "╌", "dim");
        for (let c = 0; c < cw; c++) {
          const j = Math.floor((c * n) / cw), v = shown[j];
          if (!ok(v)) continue;
          const l = lv(v);
          put(g, y0 + CHART_H - Math.floor(l / 8), x0 + c, EIGHTHS[l % 8], bad(gt, v) ? "bad" : "fg");
        }
      });
      if (per < G) put(g, y0, W - `+${G - per} more below`.length, `+${G - per} more below`, "dim");
    }
    // The checks, ticked one by one at each step, with the latest value against the limit.
    const cy = 4 + (G ? CHART_H + 2 : 0), nameW = Math.max(0, ...gates.map((gt) => gt.name.length));
    gates.forEach((gt, k) => {
      const seen = gt.series.filter((v, j) => ok(v) && stepOf(gt.series.length, j) <= f.i), v = seen.length ? (seen[seen.length - 1] as number) : null;
      // Each step checks the gates again, one by one; after a rollback the gates before the failing one stay ticked.
      const past = ok(v) && (gt.above ? v < gt.limit : v > gt.limit), checked = failed ? k <= failGate : k < f.ticks;
      const isBad = (failed && k === failGate) || (past && checked), mark = isBad ? "✗" : checked ? "✓" : "·";
      put(g, cy + k, 0, mark, isBad ? "bad" : mark === "✓" ? "ok" : "dim");
      put(g, cy + k, 2, gt.name.slice(0, Math.max(4, W - 26)), "fg");
      const val = `${ok(v) ? num(v) : "–"}${gt.unit ?? ""} ${gt.above ? "≥" : "≤"} ${num(gt.limit)}${gt.unit ?? ""}`;
      put(g, cy + k, Math.max(nameW + 4, W - val.length), val, isBad ? "bad" : "dim");
    });
    const status = !G ? "┆ no gates to check" : f.back ? `Rolled back · ${gates[failGate]?.name ?? "a gate"} went past its limit at ${num(steps[failAt])}%` : failed ? `Failing · ${gates[failGate]?.name}` : f.i === last && f.ticks === G ? `Passed · ${num(steps[last])}% on the new version` : "";
    put(g, rows - 1, 0, status.slice(0, W), f.back || failed ? "bad" : f.i === last && f.ticks === G ? "ok" : "dim");
    paint(el, g);
  });

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(40, Math.floor(el.clientWidth / ch))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  // Plays while on screen and the tab is visible; holds on hover or focus. Reduced motion, step or no autoplay: a still.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (step !== undefined || !autoplay || matchMedia("(prefers-reduced-motion: reduce)").matches) { clock.set(still); draw(); return; }
    if (paused) { draw(); return; }
    let raf = 0, lastT = 0, seen = true;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (lastT && now - lastT < 1000 / fps - 2) return;
      clock.tick(lastT ? Math.min(now - lastT, 100) * speed : 0, total);
      lastT = now;
      draw();
    };
    const run = () => { cancelAnimationFrame(raf); raf = 0; lastT = 0; if (seen && !document.hidden) raf = requestAnimationFrame(tick); };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); });
    const on = () => clock.holding(true), off = () => clock.holding(el.matches(":hover") || el.contains(document.activeElement));
    io.observe(el);
    document.addEventListener("visibilitychange", run);
    el.addEventListener("pointerenter", on); el.addEventListener("pointerleave", off); el.addEventListener("focusin", on); el.addEventListener("focusout", off);
    return () => { cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener("visibilitychange", run); el.removeEventListener("pointerenter", on); el.removeEventListener("pointerleave", off); el.removeEventListener("focusin", on); el.removeEventListener("focusout", off); };
  }, [clock, step, still, autoplay, paused, total, fps, speed]);

  useEffect(() => draw(), [steps, gates, W, end]);

  const summary = !S ? `${title}: no steps` : !G ? `${title}: no gates` : failAt >= 0 ? `${title}: rolled back at ${num(steps[failAt])}% because ${gates[failGate]?.name ?? "a gate"} went past ${num(gates[failGate]?.limit ?? 0)}${gates[failGate]?.unit ?? ""}.`
    : end === last ? `${title}: passed every gate through ${S} steps to ${num(steps[last])}%.` : `${title}: running at ${num(steps[end])}%, ${G} gate${G === 1 ? "" : "s"} holding.`;
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} className={className} tabIndex={autoplay && step === undefined ? 0 : undefined} style={{ position: "relative", width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div role="img" aria-label={summary}>
        <pre ref={pre} aria-hidden="true" style={{ ...PRE, minHeight: `${S ? 4 + (G ? CHART_H + 2 : 0) + G + 1 : 1}em` }} />
      </div>
      <table style={HIDDEN}>
        <caption>{title}</caption>
        <thead><tr><th scope="col">Gate</th><th scope="col">Limit</th>{steps.map((p, k) => <th key={k} scope="col">At {num(p)}%</th>)}</tr></thead>
        <tbody>{gates.map((gt, k) => <tr key={k}><th scope="row">{gt.name}</th><td>{gt.above ? "at least" : "at most"} {num(gt.limit)}{gt.unit ?? ""}</td>{steps.map((_, i) => { const v = gt.series.filter((x, j) => ok(x) && stepOf(gt.series.length, j) === i) as number[]; return <td key={i}>{v.length ? v.map(num).join(", ") : "–"}</td>; })}</tr>)}</tbody>
      </table>
    </div>
  );
}
