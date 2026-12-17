"use client";
// AsciiUI · Terminal install demo · https://asciiui.site/components/terminal-demo
// MIT licence. Free for personal and commercial use. No credit needed.

import { Fragment, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";

const REDUCE = "(prefers-reduced-motion: reduce)";
const HOLD = 2400; // ms the finished transcript stays up before a loop starts again
const BLINK = 530; // ms per half of the cursor's blink

export type TerminalLine = {
  /** cmd is typed after the prompt; out, ok (✓) and err (✗) print at once. */
  type: "cmd" | "out" | "ok" | "err";
  text: string;
  /** Milliseconds to wait before this line starts. */
  delay?: number;
};

export type TerminalDemoProps = {
  lines?: TerminalLine[];
  prompt?: string;
  title?: string;
  /** Play again from the top after a pause. Off: it stops on the last line. */
  loop?: boolean;
  /** Total width in characters, frame included. Longer lines wrap. */
  cols?: number;
  color?: string;
  className?: string;
  speed?: number;
  paused?: boolean;
};

const DEFAULT_LINES: TerminalLine[] = [
  { type: "cmd", text: "npx shadcn@latest add https://asciiui.site/r/sparkline.json" },
  { type: "ok", text: "Checking registry.", delay: 700 },
  { type: "ok", text: "Created 1 file:", delay: 450 },
  { type: "out", text: "  - components/ascii/sparkline.tsx" },
];

/** Deterministic 0..1 hash: the typing rhythm is the same on every visit, on the server and in the browser. */
function hash(a: number, b: number) {
  let h = Math.imul(a, 374761393) + Math.imul(b, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const subscribe = (cb: () => void) => {
  const mq = matchMedia(REDUCE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/** Hard-wraps to the width; continuation rows are indented by the prompt so commands stay readable. */
function wrap(text: string, width: number, indent: number) {
  const rows = [text.slice(0, width)];
  for (let i = width; i < text.length; i += width - indent) rows.push(" ".repeat(indent) + text.slice(i, i + width - indent));
  return rows;
}

type Step = { line: TerminalLine; start: number; lands: number[]; end: number };

/** When every line starts, when each typed character lands, and when it is done. All in ms. */
function timeline(lines: TerminalLine[]) {
  let at = 0;
  const steps: Step[] = lines.map((line, i) => {
    at += line.delay ?? (line.type === "cmd" ? (i ? 500 : 600) : 90);
    const start = at;
    // A human pace: 45–135 ms a key, longer after spaces and punctuation.
    const lands = line.type === "cmd" ? [...line.text].map((ch, j) => (at += (45 + hash(i * 131 + j, 7) * 90) * (/[ ./:@-]/.test(ch) ? 1.7 : 1))) : [];
    if (line.type === "cmd") at += 260; // Return
    return { line, start, lands, end: at };
  });
  return { steps, total: at };
}

/** A terminal that types commands at a human pace and prints their output, with a Copy button for the commands. */
export default function TerminalDemo({ lines = DEFAULT_LINES, prompt = "$ ", title = "~/my-app", loop = false, cols = 68, color = "currentColor", className, speed = 1, paused = false }: TerminalDemoProps) {
  const still = useSyncExternalStore(subscribe, () => matchMedia(REDUCE).matches, () => false);
  const ref = useRef<HTMLDivElement>(null), clockRef = useRef(0);
  const [t, setT] = useState(0), [copied, setCopied] = useState(false);
  const { steps, total } = timeline(lines);
  const cycle = total + HOLD;

  // A clock in ms, scaled by speed. It stops while paused, off screen and once a non-looping run is done.
  useEffect(() => {
    const el = ref.current;
    if (!el || paused || still) return;
    let raf = 0, last = 0, v = clockRef.current;
    const loopFn = (now: number) => {
      raf = requestAnimationFrame(loopFn);
      const dt = last ? Math.min(100, now - last) : 0;
      if (dt < 33 && last) return; // 30 updates a second is plenty for typing
      last = now;
      const next = loop ? (v + dt * speed) % cycle : v + dt * speed;
      // Once a single run is done, only the cursor's blink changes: re-render on that alone.
      const changed = loop || next < total || v < total || Math.floor(next / BLINK) !== Math.floor(v / BLINK);
      v = clockRef.current = next;
      if (changed) setT(next);
    };
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      last = 0;
      if (e.isIntersecting) raf = requestAnimationFrame(loopFn);
    });
    io.observe(el);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [paused, still, loop, speed, cycle, total]);

  const now = still ? total : t;
  const W = Math.max(cols, 28), inner = W - 4;
  const commands = lines.filter((l) => l.type === "cmd").map((l) => l.text).join("\n");
  const copy = async () => {
    try { await navigator.clipboard.writeText(commands); }
    catch {
      const area = Object.assign(document.createElement("textarea"), { value: commands });
      document.body.append(area); area.select(); document.execCommand("copy"); area.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  // Every row is reserved from the start, so the box never changes height while it types.
  type Row = { text: string; dim?: boolean; cursor?: number };
  const rows: Row[] = [];
  let cursorRow = -1, cursorCol = 0, live = false;
  steps.forEach((s, i) => {
    const mark = s.line.type === "ok" ? "✓ " : s.line.type === "err" ? "✗ " : "";
    const full = s.line.type === "cmd" ? prompt + s.line.text : mark + s.line.text;
    const wrapped = wrap(full, inner, s.line.type === "cmd" ? prompt.length : mark.length);
    const prev = i ? steps[i - 1].end : 0;
    let shown = "";
    if (s.line.type === "cmd") {
      if (now >= prev) {
        const typed = s.lands.filter((at) => at <= now).length;
        shown = prompt + s.line.text.slice(0, typed);
        if (now < s.end) { live = typed > 0 && typed < s.line.text.length; const w = wrap(shown, inner, prompt.length); cursorRow = rows.length + w.length - 1; cursorCol = Math.min(inner - 1, w[w.length - 1].length); }
      }
    } else if (now >= s.start) shown = full;
    const w = shown ? wrap(shown, inner, s.line.type === "cmd" ? prompt.length : mark.length) : [];
    wrapped.forEach((_, k) => rows.push({ text: w[k] ?? "", dim: s.line.type === "out" }));
  });
  const done = now >= total;
  rows.push({ text: done ? prompt : "" });
  if (done) { cursorRow = rows.length - 1; cursorCol = prompt.length; }
  const blinkOn = still || live || Math.floor(now / BLINK) % 2 === 0;

  const head = `─ ${title} `, button = `[ ${copied ? "✓ Copied" : "  Copy  "} ]`;
  const fill = Math.max(1, W - 2 - head.length - button.length - 1);
  const style: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", color };
  const btn: CSSProperties = { margin: 0, padding: 0, border: 0, background: "transparent", color: "inherit", font: "inherit", lineHeight: 1, cursor: "pointer", whiteSpace: "pre", touchAction: "manipulation" };

  return (
    <div ref={ref} className={className} style={{ position: "relative", color }}>
      <pre style={style}>
        <span aria-hidden="true">{"┌" + head + "─".repeat(fill)}</span>
        <button type="button" style={btn} onClick={copy} aria-label={copied ? "Commands copied" : "Copy the commands"}>{button}</button>
        <span aria-hidden="true">{"─┐\n"}</span>
        <span aria-hidden="true">
          {rows.map((r, y) => (
            <Fragment key={y}>
              {"│ "}
              {y === cursorRow ? (
                <>
                  <span>{r.text.slice(0, cursorCol)}</span>
                  <span style={{ opacity: blinkOn ? 1 : 0 }}>█</span>
                  <span>{r.text.slice(cursorCol + 1).padEnd(Math.max(0, inner - cursorCol - 1))}</span>
                </>
              ) : (
                <span style={r.dim ? { opacity: 0.6 } : undefined}>{r.text.padEnd(inner)}</span>
              )}
              {" │\n"}
            </Fragment>
          ))}
          {"└" + "─".repeat(W - 2) + "┘"}
        </span>
      </pre>
      {/* The whole transcript for screen readers, without the typing. */}
      <div style={{ position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 }}>
        <p>Terminal, {title}:</p>
        <ol>{lines.map((l, i) => <li key={i}>{l.type === "cmd" ? `Command: ${l.text}` : l.type === "ok" ? `Done: ${l.text}` : l.type === "err" ? `Error: ${l.text}` : l.text}</li>)}</ol>
      </div>
    </div>
  );
}
