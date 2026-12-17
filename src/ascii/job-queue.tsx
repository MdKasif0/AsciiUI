"use client";
// AsciiUI · Job queue · https://asciiui.site/components/job-queue
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties } from "react";

export type JobQueueProps = {
  /** How many workers take jobs from the queue. */
  workers?: number;
  /** New jobs per second. */
  rate?: number;
  /** The chance a single attempt fails, from 0 to 1. */
  failRate?: number;
  /** Retries before a job goes to the dead-letter box. Backoff doubles each time: 2 s, 4 s, 8 s… */
  maxRetries?: number;
  /** How long a job takes on average, in ms. */
  jobMs?: number;
  /** Seed for arrivals, durations and failures: the same seed plays the same run. */
  seed?: number;
  /** Job names, used in turn: "resize image", "send email"… */
  labels?: string[];
  /** Length of one run in seconds; then it holds and starts again. */
  runLength?: number;
  /** Controlled story step: show the system this many seconds into the run. */
  step?: number;
  /** Play the run. */
  autoplay?: boolean;
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** What the queue does, for screen readers and the hidden table. */
  title?: string;
  /** Colours for --ascii-1 to --ascii-4: --ascii-2 done, --ascii-3 retrying, --ascii-4 dead. */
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

type Tone = "fg" | "dim" | "done" | "retry" | "dead";
type Grid = { ch: string[]; tn: Tone[] }[];
type Attempt = { job: number; worker: number; start: number; end: number; fail: boolean; n: number };
const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const HIDDEN: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
const ROW: Partial<CSSStyleDeclaration> = { display: "inline-block", height: "1em", overflow: "clip", verticalAlign: "top" };
// Dim is your --ascii-dim, or the text at 45% opacity applied to a run as a whole (a colour in --ascii-dim makes the
// opacity invalid, so it falls back to 1).
const CSS: Record<Tone, string> = { fg: "", dim: "color:var(--ascii-dim,currentColor);opacity:var(--ascii-dim,0.45)", done: "color:var(--ascii-2,#2DA44E)", retry: "color:var(--ascii-3,#BF8700)", dead: "color:var(--ascii-4,#CF222E)" };
const TICK = 50, HOLD = 3000;
const LINES: Record<number, string> = { 1: "│", 2: "─", 3: "└", 4: "│", 5: "│", 6: "┌", 7: "├", 8: "─", 9: "┘", 10: "─", 11: "┴", 12: "┐", 13: "┤", 14: "┬", 15: "┼" };

function mulberry32(a: number) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const cut = (s: string, n: number) => (n <= 0 ? "" : s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);
const blank = (w: number, h: number): Grid => Array.from({ length: h }, () => ({ ch: Array(w).fill(" "), tn: Array(w).fill("fg") }));
function put(g: Grid, y: number, x: number, text: string, tone: Tone) {
  const r = g[y];
  if (r) [...text].forEach((c, i) => { if (x + i >= 0 && x + i < r.ch.length) { r.ch[x + i] = c; r.tn[x + i] = tone; } });
}
/** A box with its name set into the top border: ┌ name ───┐. */
function frame(g: Grid, x: number, y: number, w: number, h: number, name: string, tone: Tone) {
  const head = name ? `─ ${cut(name, w - 5)} ` : "";
  put(g, y, x, "┌" + head + "─".repeat(Math.max(0, w - 2 - head.length)) + "┐", tone);
  for (let r = 1; r < h - 1; r++) { put(g, y + r, x, "│", tone); put(g, y + r, x + w - 1, "│", tone); }
  put(g, y + h - 1, x, "└" + "─".repeat(w - 2) + "┘", tone);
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

/** Runs the queue once, in 50 ms ticks: arrivals, a FIFO queue, workers, failures with doubling backoff, dead letters. */
function simulate(K: number, rate: number, failRate: number, maxRetries: number, jobMs: number, seed: number, RUN: number) {
  const rnd = mulberry32(seed), attempts: Attempt[] = [], waits: { job: number; from: number; until: number }[] = [];
  const retries: { job: number; from: number; until: number; n: number }[] = [], dead: { job: number; at: number }[] = [];
  const arrivals: number[] = [];
  for (let at = 0, k = 0; at < RUN; k++) { arrivals.push(at); at += (1000 / Math.max(0.05, rate)) * (0.5 + rnd()); }
  const queue: number[] = [], since = new Map<number, number>(), tries = new Map<number, number>(), busy: (Attempt | null)[] = Array(K).fill(null);
  let next = 0;
  for (let t = 0; t <= RUN; t += TICK) {
    while (next < arrivals.length && arrivals[next] <= t) { queue.push(next); since.set(next, arrivals[next]); next++; }
    retries.forEach((r) => { if (r.until > t - TICK && r.until <= t) { queue.push(r.job); since.set(r.job, r.until); } });
    busy.forEach((a, w) => {
      if (!a || a.end > t) return;
      busy[w] = null;
      if (!a.fail) return;
      const n = (tries.get(a.job) ?? 0) + 1;
      tries.set(a.job, n);
      if (n > maxRetries) dead.push({ job: a.job, at: t }); else retries.push({ job: a.job, from: t, until: t + 1000 * 2 ** n, n });
    });
    busy.forEach((a, w) => {
      if (a || !queue.length) return;
      const job = queue.shift()!;
      waits.push({ job, from: since.get(job)!, until: t });
      const att = { job, worker: w, start: t, end: t + jobMs * (0.6 + rnd() * 0.8), fail: rnd() < failRate, n: tries.get(job) ?? 0 };
      attempts.push(att); busy[w] = att;
    });
  }
  queue.forEach((job) => waits.push({ job, from: since.get(job)!, until: Infinity }));
  return { attempts, waits, retries, dead, jobs: arrivals.length };
}
function createClock() {
  const c = { t: 0, hold: false, tick(dt: number, end: number) { if (!c.hold) c.t = (c.t + dt) % end; }, set(t: number) { c.t = t; }, holding(h: boolean) { c.hold = h; } };
  return c;
}

/** Producers, a queue of slots, workers with progress bars, a retry lane with backoff and a dead-letter box, with live counts. */
export default function JobQueue({ workers = 3, rate = 1.2, failRate = 0.2, maxRetries = 3, jobMs = 2200, seed = 1, labels = ["job"], runLength = 30, step, autoplay = true, width = "auto", title = "Background jobs", palette, fps = 20, speed = 1, paused = false, color, className }: JobQueueProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), pre = useRef<HTMLPreElement>(null);
  const [autoCols, setAutoCols] = useState(72);
  const [clock] = useState(createClock);
  const W = width === "auto" ? autoCols : Math.max(40, Math.round(width));
  const K = Math.max(1, Math.min(8, Math.round(workers))), RUN = Math.max(5, runLength) * 1000;
  const sim = useMemo(() => simulate(K, rate, Math.max(0, Math.min(1, failRate)), Math.max(0, maxRetries), Math.max(100, jobMs), seed, RUN), [K, rate, failRate, maxRetries, jobMs, seed, RUN]);
  const name = (job: number) => `#${job + 1} ${labels.length ? labels[job % labels.length] : "job"}`;
  const H = Math.max(3, K * 3), rows = H + 6;

  /** Counts at time t. A job counts as retried once, however many times it retries. */
  const counts = (t: number) => ({
    queued: sim.waits.filter((w) => w.from <= t && t < w.until).length,
    running: sim.attempts.filter((a) => a.start <= t && t < a.end).length,
    done: sim.attempts.filter((a) => !a.fail && a.end <= t).length,
    retried: new Set(sim.retries.filter((r) => r.from <= t).map((r) => r.job)).size,
    dead: sim.dead.filter((d) => d.at <= t).length,
  });

  const draw = useEffectEvent(() => {
    const el = pre.current;
    if (!el) return;
    const g = blank(W, rows), t = clock.t, c = counts(t);
    // Columns: producer (wide only), queue, workers, done.
    const pw = W >= 60 ? 12 : 0, dw = 10, room = W - pw - dw - (pw ? 2 : 0) - 8, qw = Math.max(10, Math.floor(room * 0.4)), ww = room - qw;
    const qx = pw ? pw + 2 : 0, wx = qx + qw + 4, dx = W - dw, mid = Math.floor(H / 2) - 1;
    if (pw) { frame(g, 0, mid, pw, 3, "", "fg"); put(g, mid + 1, 2, "producer", "fg"); put(g, mid + 1, pw, "─▸", "dim"); }
    // The queue: a slot per job waiting, ▣ filled and ▢ free, with the overflow counted.
    frame(g, qx, mid, qw, 3, "queue", "fg");
    const slots = qw - 4, shown = Math.min(c.queued, slots), over = c.queued - shown;
    put(g, mid + 1, qx + 2, "▣".repeat(shown), "fg");
    put(g, mid + 1, qx + 2 + shown, "▢".repeat(Math.max(0, slots - shown - (over ? String(over).length + 1 : 0))), "dim");
    if (over) put(g, mid + 1, qx + qw - 3 - String(over).length, `+${over}`, "fg");
    // Wires from the queue to every worker and from every worker to done, joined by their connection bits.
    const bits = new Map<string, number>(), arrows: [number, number][] = [];
    const line = (x0: number, y0: number, x1: number, y1: number) => {
      const pts: [number, number][] = [[x0, y0]];
      for (let x = x0; x !== x1; ) { x += Math.sign(x1 - x); pts.push([x, y0]); }
      for (let y = y0; y !== y1; ) { y += Math.sign(y1 - y); pts.push([x1, y]); }
      pts.forEach(([px, py], k) => { const nb = (q?: [number, number]) => (!q ? 0 : q[0] > px ? 2 : q[0] < px ? 8 : q[1] > py ? 4 : 1); bits.set(`${px},${py}`, (bits.get(`${px},${py}`) ?? 0) | nb(pts[k - 1]) | nb(pts[k + 1])); });
    };
    const tx = qx + qw + 1, ox = wx + ww + 1;
    for (let w = 0; w < K; w++) {
      const y = w * 3 + 1;
      line(qx + qw, mid + 1, tx, mid + 1); line(tx, mid + 1, tx, y); line(tx, y, wx - 1, y); arrows.push([wx - 1, y]);
      line(wx + ww, y, ox, y); line(ox, y, ox, mid + 1); line(ox, mid + 1, dx - 1, mid + 1);
    }
    arrows.push([dx - 1, mid + 1]);
    bits.forEach((b, key) => { const [x, y] = key.split(",").map(Number); if (x >= qx + qw && x < dx && !(x >= wx && x < wx + ww)) put(g, y, x, LINES[b] ?? "─", "dim"); });
    arrows.forEach(([x, y]) => put(g, y, x, "▸", "dim"));
    // Workers: the job on each and how far along it is; a failed attempt shows ✗ for a moment.
    for (let w = 0; w < K; w++) {
      const y = w * 3, a = sim.attempts.find((x) => x.worker === w && x.start <= t && t < x.end), justFailed = sim.attempts.find((x) => x.worker === w && x.fail && x.end <= t && t - x.end < 500);
      frame(g, wx, y, ww, 3, `${ww >= 14 ? "worker " : "w"}${w + 1}`, "fg");
      if (a) {
        const p = (t - a.start) / (a.end - a.start), bw = Math.max(4, Math.min(10, ww - 16)), f = Math.round(p * bw);
        put(g, y + 1, wx + 2, cut(name(a.job), ww - bw - 5), "fg");
        put(g, y + 1, wx + ww - 2 - bw, "█".repeat(f), a.n ? "retry" : "fg"); put(g, y + 1, wx + ww - 2 - bw + f, "░".repeat(bw - f), "dim");
      } else if (justFailed) put(g, y + 1, wx + 2, cut(`✗ ${name(justFailed.job)}`, ww - 4), "dead");
      else put(g, y + 1, wx + 2, "idle", "dim");
    }
    frame(g, dx, mid, dw, 3, "done", "dim");
    put(g, mid + 1, dx + dw - 2 - String(c.done).length, String(c.done), "done");
    // The retry lane, each job with its backoff counting down, and the dead-letter box.
    const ry = H + 1, lw = W - 12;
    frame(g, 0, ry, lw, 3, "retry", "dim");
    let x = 2;
    sim.retries.filter((r) => r.from <= t && t < r.until).forEach((r) => {
      const item = `↻ ${name(r.job)} ${Math.ceil((r.until - t) / 1000)}s`;
      if (x + item.length > lw - 2) return;
      put(g, ry + 1, x, item, "retry"); x += item.length + 3;
    });
    frame(g, W - 10, ry, 10, 3, "dead", "dim");
    put(g, ry + 1, W - 3 - String(c.dead).length, String(c.dead), "dead");
    // Counters, each right-aligned in its own column.
    const cols: [string, number, Tone][] = [["queued", c.queued, "fg"], ["running", c.running, "fg"], ["done", c.done, "done"], ["retried", c.retried, "retry"], ["dead", c.dead, "dead"]];
    const cw = Math.floor(W / 5);
    cols.forEach(([label, v, tone], k) => { const s = `${W >= 56 ? label + " " : label.slice(0, 1) + " "}${String(v).padStart(3)}`; put(g, rows - 1, k * cw + cw - s.length, s, tone === "fg" ? "dim" : tone); });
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
  const still = step !== undefined ? Math.max(0, Math.min(RUN, step * 1000)) : RUN * 0.6;
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (step !== undefined || !autoplay || matchMedia("(prefers-reduced-motion: reduce)").matches) { clock.set(still); draw(); return; }
    if (paused) { draw(); return; }
    let raf = 0, lastT = 0, seen = true;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (lastT && now - lastT < 1000 / fps - 2) return;
      clock.tick(lastT ? Math.min(now - lastT, 100) * speed : 0, RUN + HOLD);
      lastT = now;
      draw();
    };
    const go = () => { cancelAnimationFrame(raf); raf = 0; lastT = 0; if (seen && !document.hidden) raf = requestAnimationFrame(tick); };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); });
    const on = () => clock.holding(true), off = () => clock.holding(el.matches(":hover") || el.contains(document.activeElement));
    io.observe(el);
    document.addEventListener("visibilitychange", go);
    el.addEventListener("pointerenter", on); el.addEventListener("pointerleave", off); el.addEventListener("focusin", on); el.addEventListener("focusout", off);
    return () => { cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener("visibilitychange", go); el.removeEventListener("pointerenter", on); el.removeEventListener("pointerleave", off); el.removeEventListener("focusin", on); el.removeEventListener("focusout", off); };
  }, [clock, step, still, autoplay, paused, RUN, fps, speed]);

  useEffect(() => draw(), [sim, W]);

  const end = counts(RUN);
  const summary = `${title}: in a ${runLength} s run with ${K} worker${K === 1 ? "" : "s"}, ${sim.jobs} jobs arrive; ${end.done} finish, ${end.retried} need a retry and ${end.dead} go to the dead-letter box after ${maxRetries} retries.`;
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} className={className} tabIndex={autoplay && step === undefined ? 0 : undefined} style={{ position: "relative", width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div role="img" aria-label={summary}>
        <pre ref={pre} aria-hidden="true" style={{ ...PRE, minHeight: `${rows}em` }} />
      </div>
      <table style={HIDDEN}>
        <caption>{title}: totals over one run</caption>
        <thead><tr>{["Arrived", "Done", "Retried", "Dead-lettered", "Still queued"].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody><tr><td>{sim.jobs}</td><td>{end.done}</td><td>{end.retried}</td><td>{end.dead}</td><td>{end.queued}</td></tr></tbody>
      </table>
    </div>
  );
}
