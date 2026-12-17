"use client";
// AsciiUI · Git graph · https://asciiui.site/components/git-graph
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties } from "react";

export type GitCommit = { id: string; parents: string[]; branch: string; message: string; author?: string; tag?: string };

export type GitGraphProps = {
  /** The history, newest first. parents are ids; a second parent makes a merge. */
  commits?: GitCommit[];
  /** Let commits added at the top drop in. */
  animate?: boolean;
  /** Controlled story step: show only the oldest this many commits. */
  step?: number;
  /** On first view, build the history up from the oldest commit, one at a time. */
  autoplay?: boolean;
  /** Lanes drawn before the rest fold into the last one (noted in a footer). */
  maxLanes?: number;
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** What the history is, for screen readers and the hidden table. */
  title?: string;
  /** Colours for --ascii-1 to --ascii-4, one per branch in turn; tags use --ascii-1. */
  palette?: string[];
  /** Frames per second at most. */
  fps?: number;
  /** Playback speed: 2 is twice as fast. */
  speed?: number;
  /** Show everything at once, with no movement. */
  paused?: boolean;
  color?: string;
  className?: string;
};

type Tone = "fg" | "dim" | "b0" | "b1" | "b2" | "b3";
type Grid = { ch: string[]; tn: Tone[] }[];
const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const HIDDEN: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
const ROW: Partial<CSSStyleDeclaration> = { display: "inline-block", height: "1em", overflow: "clip", verticalAlign: "top" };
const LANE = ["var(--ascii-1,#2F81F7)", "var(--ascii-2,#2DA44E)", "var(--ascii-3,#BF8700)", "var(--ascii-4,#CF222E)"];
// Dim is your --ascii-dim, or the text at 45% opacity applied to a run as a whole (a colour in --ascii-dim makes the
// opacity invalid, so it falls back to 1).
const CSS: Record<Tone, string> = { fg: "", dim: "color:var(--ascii-dim,currentColor);opacity:var(--ascii-dim,0.45)", b0: `color:${LANE[0]}`, b1: `color:${LANE[1]}`, b2: `color:${LANE[2]}`, b3: `color:${LANE[3]}` };
const DROP = 420, EVERY = 450;

const ease = (p: number) => 1 - (1 - p) ** 3;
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

/** Lanes for a newest-first history: each row's commit lane, the lanes passing through, and the joins drawn on that row. */
function lanes(commits: GitCommit[]) {
  const open: (string | null)[] = [], rows: { col: number; pass: { lane: number; id: string }[]; joins: { lane: number; kind: "in" | "out"; id: string }[] }[] = [];
  let widest = 0;
  commits.forEach((c) => {
    let col = open.indexOf(c.id);
    if (col < 0) { col = open.indexOf(null); if (col < 0) col = open.push(null) - 1; }
    // Branches whose parent is this commit end here, curving in.
    const joins: { lane: number; kind: "in" | "out"; id: string }[] = [];
    open.forEach((id, l) => { if (id === c.id && l !== col) { joins.push({ lane: l, kind: "in", id }); open[l] = null; } });
    const pass = open.map((id, l) => ({ lane: l, id: id! })).filter((p) => p.id && p.lane !== col);
    open[col] = c.parents[0] ?? null;
    // A merge: its other parents get a lane (an existing one if a lane already waits for them), curving out.
    c.parents.slice(1).forEach((p) => {
      let l = open.indexOf(p);
      if (l < 0) { l = open.indexOf(null); if (l < 0) l = open.push(null) - 1; open[l] = p; }
      joins.push({ lane: l, kind: "out", id: p });
    });
    while (open.length && open[open.length - 1] === null) open.pop();
    widest = Math.max(widest, open.length, col + 1);
    rows.push({ col, pass, joins });
  });
  return { rows, widest };
}
function createClock() {
  const c = { t: 0, dropAt: -1e9, dropN: 0, shown: 0, tick(dt: number) { c.t += dt; }, drop(n: number) { c.dropAt = c.t; c.dropN = n; }, show(n: number) { c.shown = n; } };
  return c;
}

/** Commit history as lanes, one colour per branch, merges curving in and out, tags in brackets; new commits drop in at the top. */
export default function GitGraph({ commits = [], animate = true, step, autoplay = false, maxLanes = 6, width = "auto", title = "Commit history", palette, fps = 20, speed = 1, paused = false, color, className }: GitGraphProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), pre = useRef<HTMLPreElement>(null);
  const [autoCols, setAutoCols] = useState(72);
  const [clock] = useState(createClock);
  const [revealed, setRevealed] = useState<number | null>(null);
  const W = width === "auto" ? autoCols : Math.max(40, Math.round(width));
  const n = commits.length, count = Math.max(0, Math.min(n, step ?? revealed ?? n));
  const list = useMemo(() => commits.slice(n - count), [commits, n, count]);
  const L = useMemo(() => lanes(list), [list]);
  const cap = Math.max(2, Math.min(6, maxLanes)), folded = Math.max(0, L.widest - cap);
  const branchTone = useMemo(() => { const names = [...new Set([...commits].reverse().map((c) => c.branch))]; return new Map(names.map((b, i) => [b, `b${i % 4}` as Tone])); }, [commits]);
  const byId = useMemo(() => new Map(commits.map((c) => [c.id, c])), [commits]);
  const toneOf = (id: string): Tone => branchTone.get(byId.get(id)?.branch ?? "") ?? "dim";
  const rows = list.length + (folded ? 1 : 0);

  const draw = useEffectEvent(() => {
    const el = pre.current;
    if (!el) return;
    const g = blank(W, Math.max(1, rows));
    if (!list.length) { put(g, 0, 0, "┆ no commits", "dim"); paint(el, g); return; }
    const X = (lane: number) => Math.min(lane, cap - 1) * 2, gw = Math.min(L.widest, cap) * 2 + 1;
    const wide = W >= 60, idW = W >= 56 ? 8 : 0, aw = wide ? Math.min(14, Math.max(0, ...list.map((c) => (c.author ?? "").length))) : 0;
    list.forEach((c, r) => {
      const row = L.rows[r], tone = toneOf(c.id);
      row.pass.forEach((p) => put(g, r, X(p.lane), "│", p.lane >= cap - 1 && folded ? "dim" : toneOf(p.id)));
      // Joins: a horizontal run from the commit to the lane, ending in a curve (╯ ╮ to the right, ╰ ╭ to the left).
      row.joins.forEach((j) => {
        const a = X(row.col), b = X(j.lane), right = b > a, jt: Tone = j.kind === "in" ? (r ? g[r - 1].tn[b] : tone) : toneOf(j.id);
        if (a === b) return;
        for (let x = Math.min(a, b) + 1; x < Math.max(a, b); x++) put(g, r, x, ({ "│": "┼", "╯": "┴", "╰": "┴", "╮": "┬", "╭": "┬" } as Record<string, string>)[g[r].ch[x]] ?? "─", jt);
        put(g, r, b, j.kind === "in" ? (right ? "╯" : "╰") : right ? "╮" : "╭", jt);
      });
      put(g, r, X(row.col), "●", tone);
      // Text columns: short id, message (with its tag), author on the right.
      let x = gw + 1;
      if (idW) { put(g, r, x, c.id.slice(0, 7), "dim"); x += idW; }
      const tag = c.tag ? ` [${c.tag}]` : "", room = W - x - (aw ? aw + 2 : 0);
      const msg = cut(c.message, room - tag.length);
      put(g, r, x, msg, "fg");
      if (tag) put(g, r, x + msg.length, tag, "b0");
      if (aw && c.author) put(g, r, W - Math.min(aw, c.author.length), cut(c.author, aw), "dim");
    });
    if (folded) put(g, rows - 1, 0, cut(`${folded} more lane${folded === 1 ? "" : "s"} folded into the last column`, W), "dim");
    // New commits at the top slide down from above as the rows below make room.
    const p = ease(Math.min(1, (clock.t - clock.dropAt) / DROP));
    el.style.transform = p < 1 ? `translateY(${-(1 - p) * clock.dropN}em)` : "";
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

  // Autoplay: on first view, reveal the history from the oldest commit, one every 450 ms (scaled by speed).
  useEffect(() => {
    const el = box.current;
    if (!el || !autoplay || step !== undefined || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let id = 0, k = Math.min(n, 1);
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || id) return;
      io.disconnect();
      setRevealed(k);
      id = window.setInterval(() => { k += 1; setRevealed(k); if (k >= n) window.clearInterval(id); }, EVERY / Math.max(0.1, speed));
    });
    io.observe(el);
    return () => { io.disconnect(); window.clearInterval(id); };
  }, [autoplay, step, paused, n, speed]);

  // Commits that appear at the top drop in over DROP ms; nothing runs between drops.
  useEffect(() => {
    const el = pre.current;
    const added = Math.max(0, list.length - clock.shown);
    clock.show(list.length);
    if (!el || !added || clock.shown === added || !animate || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) { draw(); return; }
    clock.drop(added);
    let raf = 0, last = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (last && now - last < 1000 / fps - 2) return;
      clock.tick(last ? Math.min(now - last, 100) * speed : 0);
      last = now;
      draw();
      if (clock.t - clock.dropAt >= DROP) cancelAnimationFrame(raf);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [list, clock, animate, paused, fps, speed]);

  useEffect(() => draw(), [L, W, branchTone]);

  const merges = commits.filter((c) => c.parents.length > 1).length, branches = new Set(commits.map((c) => c.branch)).size, tagged = commits.find((c) => c.tag);
  const summary = !n ? `${title}: no commits` : `${title}: ${n} commit${n === 1 ? "" : "s"} on ${branches} branch${branches === 1 ? "" : "es"}, ${merges} merge${merges === 1 ? "" : "s"}. Latest: ${commits[0].message}.${tagged ? ` Latest tag ${tagged.tag} on “${tagged.message}”.` : ""}${folded ? ` ${folded} lanes folded.` : ""}`;
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} className={className} style={{ position: "relative", width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div role="img" aria-label={summary} style={{ overflow: "hidden" }}>
        <pre ref={pre} aria-hidden="true" style={{ ...PRE, minHeight: `${Math.max(1, rows)}em` }} />
      </div>
      <table style={HIDDEN}>
        <caption>{title}, newest first</caption>
        <thead><tr>{["Commit", "Branch", "Message", "Author", "Tag", "Parents"].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{commits.map((c) => <tr key={c.id}><th scope="row">{c.id.slice(0, 7)}</th><td>{c.branch}</td><td>{c.message}</td><td>{c.author ?? "–"}</td><td>{c.tag ?? "–"}</td><td>{c.parents.map((p) => p.slice(0, 7)).join(", ") || "none"}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
