"use client";
// AsciiUI · Diff view · https://asciiui.site/components/diff-view
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type FocusEvent } from "react";

export type DiffViewProps = {
  /** The text before the change. */
  before?: string;
  /** The text after the change (what Copy copies). */
  after?: string;
  /** A label for what this is: "ts", "nginx.conf"… */
  language?: string;
  /** One column with both, or before and after side by side (unified below 80 columns). */
  mode?: "unified" | "split";
  /** Play the change: one hunk at a time, removed lines collapse, added lines type in. */
  play?: boolean;
  /** Unchanged lines kept around each change; longer runs fold into one line. */
  context?: number;
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: --ascii-2 added, --ascii-4 removed. */
  palette?: string[];
  /** Frames per second at most. */
  fps?: number;
  /** Typing speed: 2 is twice as fast. */
  speed?: number;
  /** Stop where it is. */
  paused?: boolean;
  color?: string;
  className?: string;
};

type Op = { t: "same" | "del" | "add"; a: number; b: number; words?: boolean[] };
type Seg = [string, string];
const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const HIDDEN: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
const ROW: Partial<CSSStyleDeclaration> = { display: "inline-block", height: "1em", overflow: "clip", verticalAlign: "top" };
const S = { fg: "", dim: "color:var(--ascii-dim,currentColor);opacity:var(--ascii-dim,0.45)", del: "color:var(--ascii-4,#CF222E)", add: "color:var(--ascii-2,#2DA44E)",
  delW: "background:var(--ascii-4,#CF222E);color:var(--ascii-inverse,#fff)", addW: "background:var(--ascii-2,#2DA44E);color:var(--ascii-inverse,#fff)" };
const BTN: CSSProperties = { font: "inherit", color: "inherit", background: "transparent", border: "1px solid", borderRadius: 0, padding: "2px 1ch", cursor: "pointer", outlineOffset: 2 };
const ring = (e: FocusEvent<HTMLElement>) => { e.currentTarget.style.outline = e.type === "focus" ? "1px solid currentColor" : ""; };

/** Longest common subsequence as a list of same / del / add steps. */
function lcs<T>(A: T[], B: T[]) {
  const n = A.length, m = B.length;
  // Past about four million cells the table is too big for a page: show everything as removed, then added.
  if (n * m > 4e6) return [...A.map((_, i): Op => ({ t: "del", a: i, b: 0 })), ...B.map((_, j): Op => ({ t: "add", a: n, b: j }))];
  const L = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: Op[] = [];
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && A[i] === B[j]) out.push({ t: "same", a: i++, b: j++ });
    else if (j < m && (i >= n || L[i][j + 1] > L[i + 1][j])) out.push({ t: "add", a: i, b: j++ });
    else out.push({ t: "del", a: i++, b: j });
  }
  return out;
}
const words = (s: string) => s.match(/\s+|\w+|[^\w\s]/g) ?? [];
/** Marks which words of a removed and an added line differ. */
function wordDiff(a: string, b: string) {
  const A = words(a), B = words(b), ops = lcs(A, B), da: boolean[] = [], db: boolean[] = [];
  ops.forEach((o) => { if (o.t === "same") { da.push(false); db.push(false); } else if (o.t === "del") da.push(true); else db.push(true); });
  return [da, db] as const;
}
function segs(text: string, base: string, marks: boolean[] | undefined, inv: string): Seg[] {
  if (!marks) return [[text, base]];
  return words(text).map((w, i): Seg => [w, marks[i] && w.trim() ? inv : base]);
}
/** Writes rows of [text, style] into the <pre>: a clipped inline-block per row, a span per segment, a newline between rows. */
function paint(pre: HTMLElement, rows: Seg[][]) {
  while (pre.childElementCount > rows.length) { const last = pre.lastElementChild!; if (last.previousSibling?.nodeType === 3) last.previousSibling.remove(); last.remove(); }
  rows.forEach((segsRow, y) => {
    const runs: Seg[] = [];
    segsRow.forEach(([t, s]) => (runs.length && runs[runs.length - 1][1] === s ? (runs[runs.length - 1][0] += t) : runs.push([t, s])));
    let row = pre.children[y] as HTMLElement | undefined;
    if (!row) { if (y) pre.append("\n"); row = pre.appendChild(document.createElement("span")); Object.assign(row.style, ROW); }
    while (row.childElementCount > runs.length) row.lastElementChild!.remove();
    runs.forEach(([text, style], i) => {
      const s = (row.children[i] as HTMLElement) ?? row.appendChild(document.createElement("span"));
      if (s.textContent !== text) s.textContent = text;
      if (s.dataset.s !== style) { s.dataset.s = style; s.style.cssText = style; }
    });
  });
}
function mulberry32(a: number) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function createClock() {
  const c = { t: 0, hold: false, tick(dt: number) { if (!c.hold) c.t += dt; }, set(t: number) { c.t = t; }, holding(h: boolean) { c.hold = h; } };
  return c;
}

/** A line diff with old and new line numbers, changed words inverted, and an optional replay of the edit. */
export default function DiffView({ before = "", after = "", language = "", mode = "unified", play = false, context = 3, width = "auto", palette, fps = 20, speed = 1, paused = false, color, className }: DiffViewProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), pre = useRef<HTMLPreElement>(null);
  const [autoCols, setAutoCols] = useState(80);
  const [copied, setCopied] = useState(false);
  const [clock] = useState(createClock);
  const W = width === "auto" ? autoCols : Math.max(30, Math.round(width));
  const A = before.replace(/\t/g, "  ").split("\n"), B = after.replace(/\t/g, "  ").split("\n");
  const ops = lcs(A, B);
  // Pair each run of removed lines with the added lines after it, line by line, for the word marks.
  for (let i = 0; i < ops.length; ) {
    if (ops[i].t !== "del") { i++; continue; }
    let d = i; while (d < ops.length && ops[d].t === "del") d++;
    let e = d; while (e < ops.length && ops[e].t === "add") e++;
    for (let k = 0; k < Math.min(d - i, e - d); k++) { const [x, y] = wordDiff(A[ops[i + k].a], B[ops[d + k].b]); ops[i + k].words = x; ops[d + k].words = y; }
    i = e;
  }
  const added = ops.filter((o) => o.t === "add").length, removed = ops.filter((o) => o.t === "del").length;
  const nw = String(Math.max(A.length, B.length)).length, split = mode === "split" && W >= 80;
  // Which unchanged lines to keep: those within `context` of a change; the rest fold.
  const near = ops.map((_, i) => !added && !removed ? true : ops.slice(Math.max(0, i - context), i + context + 1).some((o) => o.t !== "same"));

  /** The rows at play time t (Infinity: the whole diff; play's end state drops removed lines). */
  const frame = (t: number, playing: boolean) => {
    const rnd = mulberry32(7), rows: Seg[][] = [];
    let time = 400, fold = 0;
    const flush = () => { if (fold) rows.push([[" ".repeat(nw * 2 + 3), S.dim], [`⋯ ${fold} unchanged line${fold === 1 ? "" : "s"}`, S.dim]]); fold = 0; };
    const gut = (o: Op, mark: string, st: string): Seg[] => [[`${o.t === "add" ? " ".repeat(nw) : String(o.a + 1).padStart(nw)} ${o.t === "del" ? " ".repeat(nw) : String(o.b + 1).padStart(nw)} `, S.dim], [`${mark} `, st]];
    const half = Math.floor((W - 1) / 2), side = (o: Op | undefined, txt: string[], st: string, inv: string): Seg[] => {
      if (!o) return [[" ".repeat(half), ""]];
      const at = txt === B ? o.b : o.a, num = String(at + 1).padStart(nw), mark = o.t === "same" ? " " : o.t === "del" ? "−" : "+", body = txt[at];
      const room = half - nw - 3, cutBody = body.length > room ? body.slice(0, room - 1) + "…" : body.padEnd(room);
      return [[`${num} `, S.dim], [`${mark} `, st], ...segs(cutBody, st, body.length > room ? undefined : o.words, inv)];
    };
    for (let i = 0; i < ops.length; i++) {
      const o = ops[i];
      if (o.t === "same") { if (!near[i]) { fold++; continue; } flush(); rows.push(split ? [...side(o, A, S.dim, S.dim), [" ", ""], ...side(o, B, S.dim, S.dim)] : [...gut(o, " ", S.dim), [A[o.a], S.dim]]); continue; }
      flush();
      let j = i; while (j < ops.length && ops[j].t !== "same") j++;
      const hunk = ops.slice(i, j), dels = hunk.filter((h) => h.t === "del"), adds = hunk.filter((h) => h.t === "add");
      i = j - 1;
      if (split && !playing) { for (let k = 0; k < Math.max(dels.length, adds.length); k++) rows.push([...side(dels[k], A, S.del, S.delW), [" ", ""], ...side(adds[k], B, S.add, S.addW)]); continue; }
      if (!playing) { hunk.forEach((h) => rows.push([...gut(h, h.t === "del" ? "−" : "+", h.t === "del" ? S.del : S.add), ...segs(h.t === "del" ? A[h.a] : B[h.b], h.t === "del" ? S.del : S.add, h.words, h.t === "del" ? S.delW : S.addW)])); continue; }
      // Playing: removed lines show red for a beat, then go one by one; added lines type in, then the next hunk.
      const t0 = time, gone = t0 + 900;
      dels.forEach((h, k) => { if (t < gone + (k + 1) * 90) rows.push(t < t0 ? [...gut({ ...h, t: "same" }, " ", S.dim), [A[h.a], S.dim]] : [...gut(h, "−", S.del), [A[h.a], S.del]]); });
      let at = gone + dels.length * 90 + 120;
      for (const h of adds) {
        const text = B[h.b], times = [...text].map(() => (at += (18 + rnd() * 36) / Math.max(0.1, speed)));
        const shown = times.filter((x) => x <= t).length;
        if (t >= (times[0] ?? at)) rows.push([...gut(h, "+", S.add), [text.slice(0, shown), S.add], [shown < text.length ? "▌" : "", S.add]]);
        at += 140;
      }
      time = at + 300;
    }
    flush();
    return { rows, end: time };
  };
  const total = play ? frame(Infinity, true).end : 0;

  const draw = useEffectEvent((still: boolean) => {
    const el = pre.current;
    if (!el) return;
    if (!before && !after) { paint(el, [[["┆ nothing to compare", S.dim]]]); return; }
    paint(el, frame(still ? Infinity : clock.t, play && !still).rows);
  });

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(30, Math.floor(el.clientWidth / ch))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  // Plays once on first view; holds on hover or focus. No play or reduced motion: the whole diff.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!play || reduce) { draw(true); return; }
    clock.set(0); draw(false);
    if (paused) return;
    let raf = 0, last = 0, seen = false;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (last && now - last < 1000 / fps - 2) return;
      clock.tick(last ? Math.min(now - last, 100) : 0);
      last = now;
      draw(false);
      if (clock.t > total) cancelAnimationFrame(raf);
    };
    const go = () => { cancelAnimationFrame(raf); raf = 0; last = 0; if (seen && !document.hidden && clock.t <= total) raf = requestAnimationFrame(tick); };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); });
    const on = () => clock.holding(true), off = () => clock.holding(el.matches(":hover") || el.contains(document.activeElement));
    io.observe(el);
    document.addEventListener("visibilitychange", go);
    el.addEventListener("pointerenter", on); el.addEventListener("pointerleave", off); el.addEventListener("focusin", on); el.addEventListener("focusout", off);
    return () => { cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener("visibilitychange", go); el.removeEventListener("pointerenter", on); el.removeEventListener("pointerleave", off); el.removeEventListener("focusin", on); el.removeEventListener("focusout", off); };
  }, [clock, play, paused, fps, total]);

  useEffect(() => draw(!play), [before, after, W, split, context, play]);

  const copy = async () => { try { await navigator.clipboard.writeText(after); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* clipboard blocked: leave the label as it is */ } };
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));
  return (
    <div ref={box} className={className} style={{ position: "relative", width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div style={{ ...PRE, display: "flex", alignItems: "center", gap: "2ch", marginBottom: 8 }}>
        {language ? <span style={{ opacity: 0.6 }}>{language}</span> : null}
        <span><span style={{ color: "var(--ascii-2,#2DA44E)" }}>+{added}</span> <span style={{ color: "var(--ascii-4,#CF222E)" }}>−{removed}</span></span>
        <span style={{ flex: 1 }} />
        <button type="button" style={BTN} onFocus={ring} onBlur={ring} onClick={copy}>{copied ? "✓ Copied" : "Copy"}</button>
      </div>
      <p style={HIDDEN}>{`${language ? `${language}: ` : ""}${added} line${added === 1 ? "" : "s"} added, ${removed} removed.`}</p>
      <div style={{ ...HIDDEN, whiteSpace: "pre-line" }}>{ops.filter((o) => o.t !== "same").map((o) => (o.t === "del" ? `Removed line ${o.a + 1}: ${A[o.a]}` : `Added line ${o.b + 1}: ${B[o.b]}`)).join("\n")}</div>
      <div style={{ overflowX: "auto", overflowY: "hidden" }}><pre ref={pre} aria-hidden="true" style={{ ...PRE, paddingBlock: 8 }} /></div>
    </div>
  );
}
