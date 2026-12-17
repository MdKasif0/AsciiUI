"use client";
// AsciiUI · Stepper · https://asciiui.site/components/stepper
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from "react";

export type Step = { label: string; status: "done" | "current" | "todo"; note?: string };

export type StepperProps = {
  /** The steps in order, each done, current or still to do. */
  steps?: Step[];
  /** Across or down; "auto" goes down when the labels wouldn't fit across. */
  orientation?: "auto" | "horizontal" | "vertical";
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** What the steps are for, for screen readers. */
  title?: string;
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 is the current step. */
  palette?: string[];
  /** Frames per second at most. */
  fps?: number;
  /** Speed of the fill: 2 is twice as fast. */
  speed?: number;
  /** Jump to new steps with no fill. */
  paused?: boolean;
  color?: string;
  className?: string;
};

type Tone = "fg" | "dim" | "cur";
type Grid = { ch: string[]; tn: Tone[] }[];
const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const HIDDEN: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
const ROW: Partial<CSSStyleDeclaration> = { display: "inline-block", height: "1em", overflow: "clip", verticalAlign: "top" };
const CSS: Record<Tone, string> = { fg: "", dim: "color:var(--ascii-dim,currentColor);opacity:var(--ascii-dim,0.45)", cur: "color:var(--ascii-1,#2F81F7)" };
const FILL = 400;

const ease = (p: number) => (p <= 0 ? 0 : p >= 1 ? 1 : p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
const cut = (s: string, n: number) => (n <= 0 ? "" : s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);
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
/** Where the line has got to, in steps: moves toward the target at one step per 400 ms. */
function createProgress() {
  const c = { shown: -1, target: 0, aim(t: number, jump: boolean) { c.target = t; if (jump || c.shown < 0) c.shown = t; }, tick(dt: number) { const d = c.target - c.shown; c.shown = Math.abs(d) <= dt / FILL ? c.target : c.shown + Math.sign(d) * (dt / FILL); }, moving() { return c.shown !== c.target; } };
  return c;
}

/** Progress through steps: nodes joined by a line that fills with ━ as you move on, labels under them or beside them. */
export default function Stepper({ steps = [], orientation = "auto", width = "auto", title = "Progress", palette, fps = 30, speed = 1, paused = false, color, className }: StepperProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), pre = useRef<HTMLPreElement>(null);
  const [autoCols, setAutoCols] = useState(72);
  const [prog] = useState(createProgress);
  const W = width === "auto" ? autoCols : Math.max(20, Math.round(width));
  const n = steps.length, cur = steps.findIndex((s) => s.status === "current"), target = cur >= 0 ? cur : steps.filter((s) => s.status === "done").length;
  // Sized as if every step had its ✓, so finishing one never flips the layout.
  const widest = Math.max(0, ...steps.map((s) => s.label.length + 2));
  const margin = Math.ceil(Math.min(16, widest) / 2), space = n > 1 ? (W - 1 - 2 * margin) / (n - 1) : W;
  const across = orientation === "horizontal" || (orientation === "auto" && n > 1 && space >= widest + 1);
  const notes = steps.some((s) => s.note);
  const rows = !n ? 1 : across ? (notes ? 3 : 2) : steps.reduce((a, s, i) => a + 1 + (s.note ? 1 : 0) + (i < n - 1 ? 1 : 0), 0);

  const draw = useEffectEvent(() => {
    const el = pre.current;
    if (!el) return;
    const g = blank(W, rows), shown = prog.shown;
    if (!n) { put(g, 0, 0, "┆ no steps", "dim"); paint(el, g); return; }
    // While the line travels, steps it hasn't reached yet wait as "to do"; each changes once the line arrives.
    const status = (j: number): Step["status"] => (j > Math.floor(shown + 1e-6) && j <= target ? "todo" : steps[j].status);
    const node = (j: number): [string, Tone] => { const s = status(j); return s === "done" ? ["●", "fg"] : s === "current" ? ["◉", "cur"] : ["○", "dim"]; };
    const fill = (i: number) => ease(Math.max(0, Math.min(1, shown - i)));
    const label = (j: number, room: number, x: number, y: number, centre: boolean) => {
      const s = status(j), t = cut(s === "done" ? `✓ ${steps[j].label}` : steps[j].label, room), x0 = centre ? Math.round(x - t.length / 2) : x;
      const lx = Math.max(0, Math.min(W - t.length, x0));
      if (s === "done") put(g, y, lx, t, "fg"); else put(g, y, lx, t, s === "current" ? "fg" : "dim");
      if (steps[j].note && notes) { const nt = cut(steps[j].note!, room); put(g, y + 1, centre ? Math.max(0, Math.min(W - nt.length, Math.round(x - nt.length / 2))) : x, nt, "dim"); }
    };
    if (across) {
      const X = (j: number) => Math.round(margin + j * space);
      for (let i = 0; i < n - 1; i++) {
        const a = X(i) + 1, b = X(i + 1), len = b - a, f = Math.round(fill(i) * len);
        put(g, 0, a, "━".repeat(f), "fg"); put(g, 0, a + f, "─".repeat(Math.max(0, len - f)), "dim");
      }
      steps.forEach((_, j) => { const [c, t] = node(j); put(g, 0, X(j), c, t); label(j, Math.max(4, Math.floor(space) - 1), X(j), 1, true); });
    } else {
      let y = 0;
      steps.forEach((s, j) => {
        const [c, t] = node(j);
        put(g, y, 0, c, t); label(j, W - 3, 3, y, false);
        const below = (s.note ? 1 : 0) + (j < n - 1 ? 1 : 0), f = Math.round(fill(j) * below);
        for (let k = 0; k < below && j < n - 1; k++) put(g, y + 1 + k, 0, k < f ? "┃" : "│", k < f ? "fg" : "dim");
        y += 1 + below;
      });
    }
    paint(el, g);
  });

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(20, Math.floor(el.clientWidth / ch))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  // A new current step fills the line toward it; the loop runs only while the line is moving.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    prog.aim(target, paused || matchMedia("(prefers-reduced-motion: reduce)").matches);
    draw();
    if (!prog.moving()) return;
    let raf = 0, last = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (last && now - last < 1000 / fps - 2) return;
      prog.tick(last ? Math.min(now - last, 100) * speed : 0);
      last = now;
      draw();
      if (!prog.moving()) cancelAnimationFrame(raf);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [prog, target, paused, fps, speed]);

  useEffect(() => draw(), [steps, W, across, rows]);

  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));
  return (
    <div ref={box} className={className} style={{ position: "relative", width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <ol aria-label={title} style={HIDDEN}>
        {steps.map((s, i) => <li key={i} aria-current={s.status === "current" ? "step" : undefined}>{s.label} ({s.status === "todo" ? "to do" : s.status}){s.note ? `: ${s.note}` : ""}</li>)}
      </ol>
      <pre ref={pre} aria-hidden="true" style={{ ...PRE, paddingBlock: 4, minHeight: `${rows}em` }} />
    </div>
  );
}
