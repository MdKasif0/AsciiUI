"use client";
// AsciiUI · Log stream · https://asciiui.site/components/log-stream
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useEffectEvent, useImperativeHandle, useRef, useState, type CSSProperties, type Ref } from "react";

export type LogLine = { t: number | string; level: "debug" | "info" | "warn" | "error" | (string & {}); msg: string; source?: string };
/** Call push(line) for each new line. */
export type LogStreamHandle = { push: (line: LogLine) => void };

export type LogStreamProps = {
  /** The lines so far, oldest first. t is a time in ms since 1970 (shown in local time) or a ready string. */
  lines?: LogLine[];
  /** Lines kept; older ones drop off the top. */
  maxLines?: number;
  /** Text to pick out: every match is shown inverted. Not case-sensitive. */
  filter?: string;
  /** Rows of log on screen. */
  height?: number;
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** What the log shows, for screen readers and the hidden table. */
  title?: string;
  /** Colours for --ascii-1 to --ascii-4: warn is --ascii-3, error --ascii-4. */
  palette?: string[];
  /** Frames per second at most while lines slide in. */
  fps?: number;
  /** How fast new lines slide in: 2 is twice as fast. */
  speed?: number;
  /** Hold the view, as hovering does. */
  paused?: boolean;
  /** Gets { push } for live lines. */
  ref?: Ref<LogStreamHandle>;
  color?: string;
  className?: string;
};

type Tone = "fg" | "dim" | "warn" | "error" | "inv";
type Grid = { ch: string[]; tn: Tone[] }[];
type Entry = LogLine & { seq: number };
const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const HIDDEN: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
const BUTTON: CSSProperties = { font: "inherit", color: "inherit", background: "none", border: 0, padding: 0, margin: 0, cursor: "pointer", lineHeight: 1, textDecoration: "underline", textUnderlineOffset: "0.2em" };
const CSS: Record<Tone, string> = {
  fg: "", dim: "color:var(--ascii-dim,color-mix(in srgb,currentColor 45%,transparent))",
  warn: "color:var(--ascii-3,#BF8700)", error: "color:var(--ascii-4,#CF222E)",
  // Inverted on any background: white behind the match, then difference against the page. Clipped to its row, so the
  // block never covers the lines above and below.
  inv: "background:#fff;color:#000;mix-blend-mode:difference;display:inline-block;height:1em;overflow:clip;vertical-align:top",
};

const blank = (w: number, h: number): Grid => Array.from({ length: h }, () => ({ ch: Array(w).fill(" "), tn: Array(w).fill("fg") }));
function put(g: Grid, y: number, x: number, text: string, tone: Tone) {
  const r = g[y];
  if (r) [...text].forEach((c, i) => { if (x + i >= 0 && x + i < r.ch.length) { r.ch[x + i] = c; r.tn[x + i] = tone; } });
}
/** Writes the grid into the <pre>: one span per row, one per run of a tone. Only changed text is touched. */
function paint(pre: HTMLElement, g: Grid) {
  while (pre.childElementCount > g.length) pre.lastElementChild!.remove();
  g.forEach((r, y) => {
    const runs: [string, Tone][] = [];
    r.ch.forEach((c, x) => (runs.length && runs[runs.length - 1][1] === r.tn[x] ? (runs[runs.length - 1][0] += c) : runs.push([c, r.tn[x]])));
    if (y < g.length - 1) runs[runs.length - 1][0] += "\n";
    const row = (pre.children[y] as HTMLElement) ?? pre.appendChild(document.createElement("span"));
    while (row.childElementCount > runs.length) row.lastElementChild!.remove();
    runs.forEach(([text, tone], i) => {
      const s = (row.children[i] as HTMLElement) ?? row.appendChild(document.createElement("span"));
      if (s.textContent !== text) s.textContent = text;
      if (s.dataset.t !== tone) { s.dataset.t = tone; s.style.cssText = CSS[tone]; }
    });
  });
}
const SLIDE = 240; // ms for new lines to slide up into place, eased in and out
const two = (n: number, w = 2) => String(n).padStart(w, "0");
const clock = (t: number | string, ms: boolean) => {
  if (typeof t === "string") return t;
  const d = new Date(t);
  return `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}${ms ? "." + two(d.getMilliseconds(), 3) : ""}`;
};

type Tail = {
  buf: Entry[]; seq: number; shown: number; slide: number; from: number; age: number; max: number;
  on: { kick: () => void; draw: () => void; later: () => void };
  reset(lines: LogLine[], max: number): void; add(line: LogLine, live: boolean): void; bind(on: Partial<Tail["on"]>): void;
  /** Eases the slide toward rest; returns the lines still below the bottom edge. */
  step(dt: number): number; still(): void; jump(): void;
};
/** The buffer, kept outside React state: seq counts every line ever pushed, shown is the last one on screen. */
function createTail(): Tail {
  const tail: Tail = {
    buf: [], seq: 0, shown: 0, slide: 0, from: 0, age: 0, max: 200,
    on: { kick: () => {}, draw: () => {}, later: () => {} },
    reset(lines, max) { tail.max = max; tail.buf = lines.slice(-max).map((l, i) => ({ ...l, seq: i + 1 })); tail.seq = tail.shown = tail.buf.length; tail.slide = 0; },
    add(line, live) {
      tail.buf.push({ ...line, seq: ++tail.seq });
      if (tail.buf.length > tail.max) tail.buf.splice(0, tail.buf.length - tail.max);
      if (live) { tail.from = tail.slide = Math.min(tail.slide + 1, 24); tail.age = 0; tail.shown = tail.seq; }
    },
    bind(on) { Object.assign(tail.on, on); },
    step(dt) {
      tail.age += dt;
      const p = Math.min(1, tail.age / SLIDE);
      tail.slide = tail.from * (1 - (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2));
      return tail.slide;
    },
    still() { tail.slide = 0; },
    jump() { tail.shown = tail.seq; tail.slide = 0; },
  };
  return tail;
}

/** A live tail: aligned times, coloured levels, matches inverted. New lines slide in; hover or focus holds the view. */
export default function LogStream({ lines = [], maxLines = 200, filter = "", height = 12, width = "auto", title = "Log", palette, fps = 20, speed = 1, paused = false, ref, color, className }: LogStreamProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), pre = useRef<HTMLPreElement>(null), note = useRef<HTMLSpanElement>(null);
  const [tail] = useState(createTail);
  const [autoCols, setAutoCols] = useState(80);
  const [hover, setHover] = useState(false);
  const [snap, setSnap] = useState<{ from: LogLine[]; buf: Entry[] } | null>(null);
  const held = hover || paused;
  const W = width === "auto" ? autoCols : Math.max(32, Math.round(width)), H = Math.max(1, Math.round(height));

  useEffect(() => tail.reset(lines, maxLines), [tail, lines, maxLines]);

  const draw = useEffectEvent((dt: number) => {
    const el = pre.current;
    if (!el) return false;
    const slide = tail.step(dt * speed);
    const view = tail.buf.filter((l) => l.seq <= tail.shown), extra = Math.ceil(slide), rows = view.slice(-(H + extra));
    const ms = W >= 60, src = W >= 48 && rows.some((l) => l.source);
    const T = Math.max(ms ? 12 : 8, ...rows.map((l) => (typeof l.t === "string" ? l.t.length : 0)));
    const S = src ? Math.min(12, Math.max(...rows.map((l) => (l.source ?? "").length))) : 0;
    const g = blank(W, rows.length);
    const needle = filter.trim().toLowerCase();
    rows.forEach((l, y) => {
      const lvl = String(l.level).toLowerCase(), tone: Tone = lvl === "error" ? "error" : lvl === "warn" ? "warn" : "dim";
      const time = clock(l.t, ms).padEnd(T), name = (l.source ?? "").length > S ? l.source!.slice(0, S - 1) + "…" : (l.source ?? "").padEnd(S);
      const head = T + 7 + (S ? S + 2 : 0), room = W - head, msg = l.msg.length > room ? l.msg.slice(0, Math.max(0, room - 1)) + "…" : l.msg;
      put(g, y, 0, time, "dim");
      put(g, y, T + 1, String(l.level).toUpperCase().slice(0, 5).padEnd(5), tone);
      if (S) put(g, y, T + 7, name, "dim");
      put(g, y, head, msg, lvl === "error" ? "error" : "fg");
      if (needle) {
        const text = g[y].ch.join("").toLowerCase();
        for (let at = text.indexOf(needle); at >= 0; at = text.indexOf(needle, at + needle.length)) for (let k = 0; k < needle.length; k++) g[y].tn[at + k] = "inv";
      }
    });
    paint(el, rows.length ? g : [{ ch: [..."┆ no lines yet"], tn: Array(14).fill("dim") }]);
    el.style.transform = `translateY(${(slide - Math.max(0, rows.length - H)).toFixed(3)}em)`;
    if (note.current) note.current.textContent = held ? `Paused · ${tail.seq - tail.shown} new` : "Live";
    return slide > 0;
  });

  useImperativeHandle(ref, () => ({
    push(line: LogLine) {
      if (!line || typeof line.msg !== "string") return;
      tail.add(line, !held);
      if (held || matchMedia("(prefers-reduced-motion: reduce)").matches) { tail.still(); tail.on.draw(); } else tail.on.kick();
      tail.on.later();
    },
  }), [tail, held]);

  // The label and hidden table follow the buffer at most once a second.
  const refresh = useEffectEvent(() => setSnap({ from: lines, buf: tail.buf.slice() }));
  useEffect(() => {
    let t = 0;
    tail.bind({ draw: () => draw(0), later: () => { if (!t) t = globalThis.setTimeout(() => { t = 0; refresh(); }, 1000) as unknown as number; } });
    return () => clearTimeout(t);
  }, [tail]);

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(32, Math.floor(el.clientWidth / ch))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  // The loop runs only while lines are sliding, on screen and in a visible tab.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (!held) tail.jump();
    draw(0);
    let raf = 0, last = 0, seen = true;
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (last && now - last < 1000 / fps - 2) return;
      const dt = last ? Math.min(now - last, 100) : 0;
      last = now;
      if (!draw(dt)) stop();
    };
    const go = () => { if (!raf && seen && !document.hidden) { last = 0; raf = requestAnimationFrame(tick); } };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) go(); else { stop(); tail.still(); draw(0); } });
    const vis = () => (document.hidden ? stop() : go());
    tail.bind({ kick: go });
    io.observe(el);
    document.addEventListener("visibilitychange", vis);
    return () => { stop(); io.disconnect(); document.removeEventListener("visibilitychange", vis); tail.bind({ kick: () => {} }); };
  }, [tail, held, W, H, filter, fps, lines]);

  const buf = snap && snap.from === lines ? snap.buf : lines.slice(-maxLines);
  const count = (lvl: string) => buf.filter((l) => String(l.level).toLowerCase() === lvl).length;
  const latest = buf[buf.length - 1];
  const summary = !latest ? `${title}: no lines yet` : `${title}: ${buf.length} lines, ${count("error")} errors and ${count("warn")} warnings. Latest: ${latest.level} ${latest.msg}`;
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div
      ref={box}
      className={className}
      tabIndex={0}
      aria-label={`${title}: hover or focus to pause`}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHover(false)}
      style={{ position: "relative", width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}
    >
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div role="img" aria-label={summary} style={{ height: `${H}em`, overflow: "hidden", fontFamily: FONT, lineHeight: 1 }}>
        <pre ref={pre} aria-hidden="true" style={{ ...PRE, willChange: "transform" }} />
      </div>
      <pre style={{ ...PRE, color: "var(--ascii-dim, color-mix(in srgb, currentColor 45%, transparent))" }}>
        <span ref={note} aria-live="off">{held ? "Paused" : "Live"}</span>
        {held && (
          <>
            {"  "}
            <button type="button" style={{ ...BUTTON, color: "var(--ascii-fg, currentColor)" }} onClick={() => { tail.jump(); tail.on.draw(); }}>Jump to latest</button>
          </>
        )}
      </pre>
      <table style={HIDDEN}>
        <caption>{title}</caption>
        <thead><tr>{["Time", "Level", "Source", "Message"].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{buf.map((l, i) => <tr key={i}><td>{clock(l.t, true)}</td><td>{l.level}</td><td>{l.source ?? ""}</td><td>{l.msg}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
