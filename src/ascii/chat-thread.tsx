"use client";
// AsciiUI · Chat thread · https://asciiui.site/components/chat-thread
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";

export type ChatMessage = {
  id: string;
  /** "tool" is a step the assistant took: text is its name, detail what it did with it. */
  role: "user" | "assistant" | "tool";
  text: string;
  detail?: string;
  /** For a tool. */
  status?: "running" | "done" | "error";
  /** For a tool: how long it took, as you want it printed. */
  time?: string;
};

export type ChatThreadProps = {
  /** The conversation, oldest first. Add to it, or grow the last text as tokens arrive, and the new part is typed out. */
  messages?: ChatMessage[];
  /** The assistant is still writing: keeps the caret at the end of its text, and shows it thinking before any text. */
  busy?: boolean;
  /** Called with what the visitor typed. Leave out to hide the field. */
  onSend?: (text: string) => void;
  /** Show the field even without onSend, for a demo. */
  field?: boolean;
  /** The assistant's name. */
  name?: string;
  placeholder?: string;
  /** Rows for the conversation; older messages scroll. */
  height?: number;
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** What the conversation is, for screen readers. */
  title?: string;
  /** Characters typed out per second. */
  rate?: number;
  /** Colours for --ascii-1 to --ascii-4: the assistant, a finished step, (unused), a failed step. */
  palette?: string[];
  /** Speed of the typing and the spinner: 2 is twice as fast. */
  speed?: number;
  /** Hold still, with all text shown. */
  paused?: boolean;
  color?: string;
  className?: string;
};

type Run = [string, CSSProperties | undefined];
const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const HIDDEN: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
// Frames: half strength as one layer, and clipped to the row, so strokes that overlap where they join never show as darker dots.
const LINE: CSSProperties = { color: "var(--ascii-line, currentColor)", opacity: "var(--ascii-line, 0.5)" as unknown as number, display: "inline-block", height: "1em", overflowX: "visible", overflowY: "clip", verticalAlign: "top" };
const HOT: CSSProperties = { color: "var(--ascii-1, #2F81F7)" };
const GOOD: CSSProperties = { color: "var(--ascii-2, #2DA44E)" };
const BAD: CSSProperties = { color: "var(--ascii-4, #CF222E)" };
const SPIN = "◐◓◑◒";

/** Words onto lines of at most n characters; a word longer than a line is split. */
function wrap(text: string, n: number) {
  const out: string[] = [];
  text.split("\n").forEach((para) => {
    let line = "";
    for (let w of para.split(" ")) {
      while (line.length + (line ? 1 : 0) + w.length > n) {
        if (line) { out.push(line); line = ""; } else { out.push(w.slice(0, n)); w = w.slice(n); }
      }
      line = line ? `${line} ${w}` : w;
    }
    out.push(line);
  });
  return out;
}
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);

/** A conversation with an assistant: your words in bubbles, its steps as a tree with a spinner on the running one, and its answer typed out as it arrives. */
export default function ChatThread({ messages = [], busy = false, onSend, field = false, name = "Assistant", placeholder = "Ask a question", height = 16, width = "auto", title = "Conversation", rate = 60, palette, speed = 1, paused = false, color, className }: ChatThreadProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), view = useRef<HTMLDivElement>(null), stuck = useRef(true);
  const [autoCols, setAutoCols] = useState(50);
  const [draft, setDraft] = useState("");
  const last = messages[messages.length - 1], writing = last?.role === "assistant" ? last : undefined, running = messages.some((m) => m.status === "running");
  // How much of the newest answer is typed. What was there from the start is shown whole.
  const [typed, setTyped] = useState({ id: writing?.id ?? "", n: writing?.text.length ?? 0 }), [t, setT] = useState(0);
  const W = width === "auto" ? autoCols : Math.max(28, Math.round(width));
  if (writing && typed.id !== writing.id) setTyped({ id: writing.id, n: 0 });
  const goal = writing?.text.length ?? 0, at = writing && typed.id === writing.id ? Math.min(typed.n, goal) : 0, typing = !!writing && at < goal;

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(28, Math.floor(el.clientWidth / ch))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  const active = typing || busy || running;
  useEffect(() => {
    if (!active) return;
    const still = paused || matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, prev = 0;
    const tick = (now: number) => {
      if (still) { setTyped((v) => (v.n >= goal ? v : { ...v, n: goal })); return; }
      raf = requestAnimationFrame(tick);
      if (prev && now - prev < 31) return;
      const dt = prev ? Math.min(now - prev, 100) * speed : 0;
      prev = now;
      setT((v) => v + dt);
      // Types faster when it has fallen far behind a quick stream, so it always catches up.
      setTyped((v) => (v.n >= goal ? v : { ...v, n: Math.min(goal, v.n + (dt / 1000) * Math.max(rate, (goal - v.n) / 3)) }));
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, goal, paused, speed, rate]);

  const side = (r: Run[][], x: Run[]) => { r.push(x); };
  const rows: Run[][] = [], inner = Math.min(Math.floor(W * 0.78), W - 6) - 4;
  messages.forEach((m, i) => {
    const before = messages[i - 1], after = messages[i + 1], turn = m.role !== "user" && (!before || before.role === "user");
    if (m.role === "user") {
      const ls = wrap(m.text, inner), w = Math.max(...ls.map((s) => s.length), 3), pad = " ".repeat(W - w - 4);
      if (i) side(rows, []);
      side(rows, [[pad, undefined], [`╭${"─".repeat(w + 2)}╮`, LINE]]);
      ls.forEach((s) => side(rows, [[pad, undefined], ["│ ", LINE], [s.padEnd(w), undefined], [" │", LINE]]));
      side(rows, [[pad, undefined], [`╰${"─".repeat(w + 2)}┘`, LINE]]);
      side(rows, []);
      return;
    }
    if (turn) { side(rows, [["◆ ", HOT], [cut(name, W - 2), { fontWeight: 700 }]]); side(rows, [["│", LINE]]); }
    const more = after && after.role !== "user";
    if (m.role === "tool") {
      const st = m.status ?? "done", icon: Run = st === "running" ? [SPIN[Math.floor(t / 110) % 4], HOT] : st === "error" ? ["×", BAD] : ["✓", GOOD], time = st === "running" ? "" : m.time ?? "";
      const room = W - 5 - (time ? time.length + 1 : 0), head = cut(m.text, room), tail = m.detail && room - head.length > 6 ? cut(m.detail, room - head.length - 2) : "";
      side(rows, [[more || busy ? "├─ " : "╰─ ", LINE], icon, [` ${head}`, undefined], [tail ? `  ${tail}` : "", DIM], [" ".repeat(Math.max(0, room - head.length - (tail ? tail.length + 2 : 0))) + (time ? ` ${time}` : ""), DIM]]);
      if (after?.role === "assistant" || (busy && !after)) side(rows, [["│", LINE]]);
      return;
    }
    const text = m === writing ? m.text.slice(0, Math.floor(at)) : m.text, ls = wrap(text, W - 4), end = m === writing && (typing || busy);
    ls.forEach((s, k) => side(rows, [[k ? (more ? "│  " : "   ") : more ? "├─ " : "╰─ ", LINE], [s, undefined], ...(end && k === ls.length - 1 ? [["▌", HOT] as Run] : [])]));
    if (more) side(rows, [["│", LINE]]);
  });
  // Asked, and nothing back yet.
  if (busy && !writing) {
    if (last?.role === "user") { side(rows, [["◆ ", HOT], [cut(name, W - 2), { fontWeight: 700 }]]); side(rows, [["│", LINE]]); }
    side(rows, [["╰─ ", LINE], [[0, 1, 2].map((k) => (Math.floor(t / 180) % 4 === k ? "●" : "·")).join(" "), HOT]]);
  }
  if (!messages.length && !busy) side(rows, [["┆ no messages yet", DIM]]);

  // Follows the newest line, unless the visitor has scrolled up to read.
  const count = rows.length;
  useEffect(() => { const el = view.current; if (el && stuck.current) el.scrollTop = el.scrollHeight; }, [count, height]);

  const send = (e: FormEvent) => { e.preventDefault(); const s = draft.trim(); if (!s || busy) return; stuck.current = true; onSend?.(s); setDraft(""); };
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));
  const H = Math.max(4, Math.round(height)), composer = !!onSend || field, ready = draft.trim().length > 0 && !busy;

  return (
    <div ref={box} className={className} style={{ position: "relative", minWidth: 0, width: width === "auto" ? "100%" : `${W}ch`, fontFamily: FONT, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      {/* Read out message by message, each once it is complete, not letter by letter. */}
      <ol role="log" aria-label={title} style={HIDDEN}>
        {messages.map((m) => (m === writing && (typing || busy) ? null : <li key={m.id}>{m.role === "user" ? "You" : name}: {m.text}{m.detail ? `, ${m.detail}` : ""}{m.role === "tool" ? ` (${m.status ?? "done"})` : ""}</li>))}
      </ol>
      <div ref={view} tabIndex={0} role="group" aria-label={`${title}, scrollable`} onScroll={(e) => { const el = e.currentTarget; stuck.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24; }} style={{ height: `${H}em`, overflowY: "auto", overflowX: "hidden", scrollbarWidth: "none", outlineOffset: 4 }}>
        <pre aria-hidden="true" style={{ ...PRE, paddingBlock: 4 }}>
          {rows.map((r, y) => <span key={y}>{r.map(([s, st], i) => <span key={i} style={st}>{s}</span>)}{y < rows.length - 1 ? "\n" : ""}</span>)}
        </pre>
      </div>
      {composer ? (
        <form onSubmit={send}>
          <pre style={{ ...PRE, paddingBlock: 4 }}>
            <span aria-hidden="true" style={LINE}>{`╭${"─".repeat(W - 2)}╮`}</span>{"\n"}<span aria-hidden="true" style={LINE}>{"│ "}</span>
            <span style={{ position: "relative", display: "inline-block", width: `${W - 8}ch`, height: "1em", verticalAlign: "top" }}>
              <input type="text" aria-label={placeholder} placeholder={placeholder} value={draft} onChange={(e) => setDraft(e.target.value)} autoComplete="off" style={{ fontFamily: "inherit", fontSize: "inherit", fontWeight: "inherit", letterSpacing: 0, color: "inherit", background: "none", border: 0, borderRadius: 0, outline: "none", padding: 0, margin: 0, position: "absolute", left: 0, top: "-0.75em", width: "100%", height: "2.5em", caretColor: "var(--ascii-1, #2F81F7)" }} />
            </span>
            <button type="submit" aria-label="Send" disabled={!ready} style={{ fontFamily: "inherit", fontSize: "inherit", fontWeight: "inherit", lineHeight: 1, letterSpacing: 0, whiteSpace: "pre", background: "none", border: 0, padding: 0, margin: 0, position: "relative", cursor: ready ? "pointer" : "default", ...(ready ? HOT : DIM) }}><span aria-hidden="true" style={{ position: "absolute", inset: "-0.75em 0" }} />{" [↵] "}</button>
            <span aria-hidden="true" style={LINE}>│</span>{"\n"}<span aria-hidden="true" style={LINE}>{`╰${"─".repeat(W - 2)}╯`}</span>
          </pre>
        </form>
      ) : null}
    </div>
  );
}
