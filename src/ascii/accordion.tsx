"use client";
// AsciiUI · Accordion · https://asciiui.site/components/accordion
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";

export type AccordionItem = { title: string; body: string; link?: { label: string; href: string } };

export type AccordionProps = {
  /** The questions and answers. A blank line in body starts a new paragraph; link adds one link under it. */
  items?: AccordionItem[];
  /** Which items are open at first, counting from 0. */
  defaultOpen?: number[];
  /** Which items are open, if you keep it yourself. */
  open?: number[];
  onOpenChange?: (open: number[]) => void;
  /** Let more than one stay open. */
  multiple?: boolean;
  /** Number the rows: 01, 02, 03. */
  numbers?: boolean;
  /** The heading level of each title, to fit your page's outline. */
  level?: 2 | 3 | 4;
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** What the list is, for screen readers. */
  title?: string;
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 marks the open row. */
  palette?: string[];
  /** Speed of the unfolding: 2 is twice as fast. */
  speed?: number;
  /** Open and close at once, with no unfolding. */
  paused?: boolean;
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const BUTTON: CSSProperties = { fontFamily: "inherit", fontSize: "inherit", fontWeight: "inherit", lineHeight: 1, letterSpacing: 0, color: "inherit", textAlign: "left", whiteSpace: "pre", background: "none", border: 0, padding: 0, margin: 0, cursor: "pointer", display: "block" };
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
// Frames: half strength as one layer, and clipped to the row, so strokes that overlap where they join never show as darker dots.
const LINE: CSSProperties = { color: "var(--ascii-line, currentColor)", opacity: "var(--ascii-line, 0.5)" as unknown as number, display: "inline-block", height: "1em", overflowX: "visible", overflowY: "clip", verticalAlign: "top" };
const HOT: CSSProperties = { color: "var(--ascii-1, #2F81F7)" };
const ROW_MS = 42;

/** Words onto lines of at most n characters; a word longer than a line is split. */
function wrap(text: string, n: number) {
  const out: string[] = [];
  text.split("\n").forEach((para) => {
    let line = "";
    for (let w of para.split(/\s+/).filter(Boolean)) {
      while (w) {
        if ((line ? line.length + 1 : 0) + w.length <= n) { line = line ? `${line} ${w}` : w; w = ""; }
        else if (line) { out.push(line); line = ""; }
        else { out.push(w.slice(0, n)); w = w.slice(n); }
      }
    }
    out.push(line);
  });
  return out;
}
const hash = (a: number, b: number) => { let h = Math.imul(a + 7, 0x9e3779b1) ^ Math.imul(b + 13, 0x85ebca6b); h ^= h >>> 15; return ((Math.imul(h, 0x2c1b3c6d) ^ (h >>> 12)) >>> 0) / 4294967296; };

/** Questions in one ruled box. Opening a row unfolds it line by line, its words settling out of ▒ and ░. */
export default function Accordion({ items = [], defaultOpen = [], open, onOpenChange, multiple = false, numbers = true, level = 3, width = "auto", title = "Questions and answers", palette, speed = 1, paused = false, color, className }: AccordionProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null);
  const id = useId(), Heading = `h${level}` as "h3";
  const [autoCols, setAutoCols] = useState(56);
  const [own, setOwn] = useState(defaultOpen);
  const W = width === "auto" ? autoCols : Math.max(24, Math.round(width)), n = W - 2, now = open ?? own;
  const indent = numbers ? 6 : 2, room = n - indent - 3;
  const lines = items.map((it) => [...wrap(it.body, room), ...(it.link ? ["", it.link.label.slice(0, room)] : []), ""]);
  // How many rows of each item are unfolded, in time rather than rows: it runs toward open or shut.
  const [shown, setShown] = useState<number[]>(() => items.map((_, i) => (now.includes(i) ? 1e6 : 0)));
  const key = now.join(), sizes = lines.map((l) => l.length).join();

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(24, Math.floor(el.clientWidth / ch))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  useEffect(() => {
    const isOpen = key ? key.split(",").map(Number) : [], size = sizes ? sizes.split(",").map(Number) : [];
    const still = paused || matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, last = 0, begun = 0;
    const tick = (t: number) => {
      const dt = still ? 1e9 : Math.min(t - (last || t), 50) * speed;
      last = t;
      begun ||= t;
      // Opening runs on past the last row until its words have settled; closing starts from the last row and is quicker.
      setShown((s) => {
        const next = size.map((r, i) => (isOpen.includes(i) ? Math.min((r + 8) * ROW_MS, (s[i] ?? 0) + dt) : Math.max(0, Math.min(r * ROW_MS, s[i] ?? 0) - dt * 2)));
        if (next.every((v, i) => v === s[i]) && s.length === next.length) return s;
        return next;
      });
      if (!still && t - begun < 4000 / Math.max(0.1, speed)) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [key, sizes, paused, speed]);

  const toggle = (i: number) => { const next = now.includes(i) ? now.filter((k) => k !== i) : multiple ? [...now, i] : [i]; setOwn(next); onOpenChange?.(next); };
  const side = <span aria-hidden="true" style={LINE}>│</span>;
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} role="group" aria-label={title} className={className} style={{ position: "relative", minWidth: 0, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <pre aria-hidden="true" style={{ ...PRE, paddingTop: 4 }}><span style={LINE}>{`╭${"─".repeat(n)}╮`}</span></pre>
      {items.length ? items.map((it, i) => {
        const on = now.includes(i), time = shown[i] ?? 0, rows = Math.min(lines[i].length, Math.ceil(time / ROW_MS));
        const num = numbers ? `${String(i + 1).padStart(2, "0")}  ` : "", heads = wrap(it.title, room - 1);
        const bar = (k: string) => <span key={k} aria-hidden="true" style={on ? HOT : LINE}>{on ? "┃" : "│"}</span>;
        return (
          <div key={i}>
            <Heading style={{ ...PRE, fontSize: "inherit", fontWeight: "inherit" }}>
              <button type="button" aria-expanded={on} aria-controls={`${id}-${i}`} aria-label={it.title} onClick={() => toggle(i)} style={{ ...BUTTON, fontFamily: FONT, fontVariantLigatures: "none" }}>
                {/* A blank row above and below the title is part of the button, so it is an easy target. */}
                <span aria-hidden="true">
                  {bar("t")}{" ".repeat(n)}{side}{"\n"}
                  {heads.map((h, r) => (
                    <span key={r}>
                      {bar(`h${r}`)}{"  "}<span style={on ? HOT : DIM}>{r ? " ".repeat(num.length) : num}</span>{h.padEnd(room - 1)}
                      <span style={on ? HOT : undefined}>{r ? "   " : time <= 0 ? " + " : time < 110 ? " × " : " − "}</span>{" "}{side}{"\n"}
                    </span>
                  ))}
                  {bar("b")}{" ".repeat(n)}{side}
                </span>
              </button>
            </Heading>
            <div id={`${id}-${i}`} role="region" aria-label={it.title} hidden={!rows}>
              <pre style={PRE}>
                {lines[i].slice(0, rows).map((text, r) => {
                  const age = time - r * ROW_MS, link = it.link && r === lines[i].length - 2;
                  // Each letter starts as ▒, thins to ░, then is itself; a little ragged, left to right.
                  const settle = (c: string, x: number) => { const a = age - (x / room) * 120 - hash(r, x) * 90; return c === " " || a > 130 ? c : a > 60 ? "░" : a > 0 ? "▒" : " "; };
                  const done = age > 360, body = done ? text : [...text].map(settle).join("");
                  return (
                    <span key={r}>
                      {bar(`r${r}`)}{" ".repeat(indent)}
                      {link ? <a href={it.link!.href} style={{ color: "inherit", textUnderlineOffset: "0.15em" }}>{body}</a> : <span style={DIM}>{body}</span>}
                      {" ".repeat(Math.max(0, n - indent - text.length))}{side}{"\n"}
                    </span>
                  );
                })}
              </pre>
            </div>
            <pre aria-hidden="true" style={{ ...PRE, paddingBottom: i === items.length - 1 ? 4 : 0 }}><span style={LINE}>{i === items.length - 1 ? `╰${"─".repeat(n)}╯` : `├${"─".repeat(n)}┤`}</span></pre>
          </div>
        );
      }) : <pre style={{ ...PRE, paddingBottom: 4 }}>{side}<span style={DIM}>{"  Nothing here yet".padEnd(n)}</span>{side}{"\n"}<span aria-hidden="true" style={LINE}>{`╰${"─".repeat(n)}╯`}</span></pre>}
    </div>
  );
}
