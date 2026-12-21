"use client";
// AsciiUI · Command palette · https://asciiui.site/components/command-palette
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";

export type Command = { label: string; icon?: string; keys?: string; group?: string; keywords?: string; onSelect?: () => void };

export type CommandPaletteProps = {
  /** The commands: a label, and optionally a one-character icon, its keys ("⌘ D"), a group, extra search words and onSelect. */
  commands?: Command[];
  /** Called with the chosen command, after its own onSelect. */
  onSelect?: (command: Command) => void;
  /** Leave out to draw it in the page. true or false makes it a modal dialog you open and close. */
  open?: boolean;
  /** Called when a visitor closes the dialog: Escape, the backdrop or a choice. */
  onClose?: () => void;
  /** The search text, if you keep it yourself. */
  query?: string;
  onQueryChange?: (query: string) => void;
  /** Commands shown at once; the rest scroll. */
  visible?: number;
  placeholder?: string;
  /** What it says when nothing matches. */
  empty?: string;
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** In the top border, and the list's name for screen readers. */
  title?: string;
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 is the prompt and the bar's edge. */
  palette?: string[];
  /** Speed of the bar as it moves: 2 is twice as fast. */
  speed?: number;
  /** Move the bar without gliding, and stop the caret. */
  paused?: boolean;
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const HIDDEN: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
// Frames: half strength as one layer, and clipped to the row, so strokes that overlap where they join never show as darker dots.
const LINE: CSSProperties = { color: "var(--ascii-line, currentColor)", opacity: "var(--ascii-line, 0.5)" as unknown as number, display: "inline-block", height: "1em", overflowX: "visible", overflowY: "clip", verticalAlign: "top" };
const HOT: CSSProperties = { color: "var(--ascii-1, #2F81F7)" };
const len = (s: string) => [...s].length;
const cut = (s: string, n: number) => (len(s) > n ? [...s].slice(0, Math.max(0, n - 1)).join("") + "…" : s);

/** How well a label matches: which letters, and a score (lower is better). Falls back to the group and the extra words. */
function match(c: Command, query: string): { at: number[]; score: number } | null {
  const q = query.trim().toLowerCase(), s = c.label.toLowerCase();
  if (!q) return { at: [], score: 0 };
  const i = s.indexOf(q);
  if (i >= 0) return { at: Array.from({ length: q.length }, (_, k) => i + k), score: i === 0 ? 0 : /\W/.test(s[i - 1]) ? 1 : 2 };
  const at: number[] = [];
  for (const ch of q.replace(/\s+/g, "")) {
    const from = at.length ? at[at.length - 1] + 1 : 0, start = [...s].findIndex((x, k) => k >= from && x === ch && (k === 0 || /\W/.test(s[k - 1])));
    const k = s[from] === ch && at.length ? from : start >= 0 ? start : s.indexOf(ch, from);
    if (k < 0) { at.length = 0; break; }
    at.push(k);
  }
  // Loose letters only count when they start near the beginning of words, so "dep" never lights up half the list.
  if (at.length && at.filter((k, n) => k === 0 || /\W/.test(s[k - 1]) || at[n - 1] === k - 1).length === at.length) return { at, score: 3 };
  return `${c.group ?? ""} ${c.keywords ?? ""}`.toLowerCase().includes(q) ? { at: [], score: 4 } : null;
}

/** A ⌘K menu in box lines: type to filter, arrow keys to glide the bar, Enter to run. In the page or as a modal dialog. */
export default function CommandPalette({ commands = [], onSelect, open, onClose, query, onQueryChange, visible = 5, placeholder = "Type a command", empty = "Nothing matches", width = "auto", title = "Commands", palette, speed = 1, paused = false, color, className }: CommandPaletteProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), dialog = useRef<HTMLDialogElement>(null), caret = useRef<HTMLSpanElement>(null);
  const id = useId();
  const [autoCols, setAutoCols] = useState(56);
  const [own, setOwn] = useState("");
  const [pos, setPos] = useState({ q: "", active: 0, start: 0 });
  const [focused, setFocused] = useState(false);
  const W = width === "auto" ? autoCols : Math.max(28, Math.round(width)), n = W - 2, modal = open !== undefined;
  const q = query ?? own, show = Math.max(1, Math.round(visible));
  const found = commands.map((c, i) => ({ c, i, m: match(c, q) })).filter((f) => f.m).sort((a, b) => a.m!.score - b.m!.score || a.i - b.i);
  // A new search starts again from its best match.
  const fresh = pos.q !== q, active = fresh ? 0 : Math.min(pos.active, Math.max(0, found.length - 1)), start = fresh ? 0 : Math.max(0, Math.min(pos.start, found.length - show));
  const rows = found.slice(start, start + show);

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(28, Math.floor(el.clientWidth / ch))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  // The drawn caret blinks while the field isn't focused; once it is, the browser's own caret takes over.
  useEffect(() => {
    const el = caret.current;
    if (!el || paused || focused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1060, iterations: Infinity, easing: "steps(2, jump-none)" });
    return () => a.cancel();
  }, [paused, focused]);

  const type = (v: string) => { setOwn(v); onQueryChange?.(v); };
  const go = (to: number) => {
    const a = (to + found.length) % Math.max(1, found.length);
    setPos({ q, active: a, start: a < start ? a : a >= start + show ? a - show + 1 : start });
  };
  const run = (c?: Command) => { if (!c) return; c.onSelect?.(); onSelect?.(c); if (modal) onClose?.(); };
  const key = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    const move = { ArrowDown: active + 1, ArrowUp: active - 1, PageDown: Math.min(found.length - 1, active + show), PageUp: Math.max(0, active - show) }[e.key];
    if (move !== undefined) { e.preventDefault(); if (found.length) go(move); }
    else if (e.key === "Enter") { e.preventDefault(); run(found[active]?.c); }
    else if (e.key === "Escape" && q) { e.preventDefault(); type(""); }
  };

  const side = <span aria-hidden="true" style={LINE}>│</span>, gap = " ".repeat(n);
  const count = q.trim() ? `${found.length} of ${commands.length}` : `${commands.length}`;
  const head = cut(title, n - count.length - 8), field = n - 6, typed = len(q) < field ? q : "";
  // The thumb on the right border: where the window sits in a longer list.
  const track = 2 * show + 1, thumb = Math.max(2, Math.round((show / Math.max(show, found.length)) * track)), top = Math.round((start / Math.max(1, found.length - show)) * (track - thumb));
  const edge = (y: number) => (found.length > show && y >= top && y < top + thumb ? <span aria-hidden="true">┃</span> : side);
  const keysHelp = n >= 40 ? [["↑↓", "move"], ["↵", "run"], ["esc", modal && !q ? "close" : "clear"]] : [["↑↓", "move"], ["↵", "run"]];
  const help = keysHelp.map((k) => k.join(" ")).join("   ");
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  const panel = (
    <div ref={box} className={className} style={{ position: "relative", minWidth: 0, width: width === "auto" ? "100%" : undefined, color: color ?? `var(--ascii-fg, ${modal ? "CanvasText" : "currentColor"})`, ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <span role="status" style={HIDDEN}>{q.trim() ? (found.length ? `${found.length} found` : empty) : ""}</span>
      <pre style={{ ...PRE, paddingBlock: 4 }}>
        <span aria-hidden="true"><span style={LINE}>╭─ </span>{head}<span style={LINE}>{` ${"─".repeat(Math.max(0, n - len(head) - count.length - 6))} `}</span><span style={DIM}>{count}</span><span style={LINE}> ─╮</span>{"\n"}{side}{gap}{side}{"\n"}</span>
        {side}<span aria-hidden="true" style={HOT}>{"  > "}</span>
        <span style={{ position: "relative" }}>
          <span aria-hidden="true">
            {typed}
            {focused ? "" : <span ref={caret} style={HOT}>▌</span>}
            <span style={DIM}>{q ? "" : cut(placeholder, field - 1)}</span>
            {" ".repeat(Math.max(0, field + 2 - len(typed) - (focused ? 0 : 1) - (q ? 0 : len(cut(placeholder, field - 1)))))}
          </span>
          <input
            type="text" role="combobox" aria-expanded="true" aria-controls={`${id}-list`} aria-activedescendant={rows.length ? `${id}-${found[active].i}` : undefined} aria-autocomplete="list" aria-label={placeholder}
            autoComplete="off" autoCapitalize="off" spellCheck={false} value={q} onChange={(e) => type(e.target.value)} onKeyDown={key} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
            style={{ all: "unset", position: "absolute", left: 0, top: "-0.5em", width: `${field}ch`, height: "2em", lineHeight: "2em", fontFamily: "inherit", fontSize: "inherit", fontWeight: "inherit", whiteSpace: "pre", cursor: "text", color: typed || !q ? "transparent" : "inherit", caretColor: focused ? "var(--ascii-1, #2F81F7)" : "transparent" }}
          />
        </span>
        {side}{"\n"}
        <span aria-hidden="true">{side}{gap}{side}{"\n"}<span style={LINE}>{`├${"─".repeat(n)}┤`}</span>{"\n"}</span>
        <span role="listbox" id={`${id}-list`} aria-label={title} style={{ position: "relative" }}>
          {rows.length ? (
            <span aria-hidden="true" style={{ position: "absolute", left: "1ch", top: "0.5em", width: `${n}ch`, height: "2em", background: "color-mix(in srgb, currentColor 14%, transparent)", boxShadow: "inset 0.6ch 0 0 var(--ascii-1, #2F81F7)", transform: `translateY(${2 * (active - start)}em)`, transition: paused ? undefined : `transform ${120 / Math.max(0.1, speed)}ms cubic-bezier(.2,.8,.2,1)` }} data-glide="" />
          ) : null}
          {Array.from({ length: show }, (_, r) => {
            const f = rows[r], y = 2 * r, on = f && start + r === active;
            if (!f) {
              const text = r === Math.floor((show - 1) / 2) && !rows.length ? cut(`${empty}${q.trim() ? ` “${q.trim()}”` : ""}`, n - 4) : "", l = Math.floor((n - len(text)) / 2);
              return <span key={r} aria-hidden="true">{side}{gap}{edge(y)}{"\n"}{side}{" ".repeat(l)}<span style={DIM}>{text}</span>{" ".repeat(n - l - len(text))}{edge(y + 1)}{"\n"}</span>;
            }
            const icon = f.c.icon ? `${[...f.c.icon][0]}  ` : "", room = n - 5 - len(icon), side2 = f.c.keys ?? f.c.group ?? "", right = room - len(side2) >= 14 ? side2 : "", label = cut(f.c.label, room - (right ? len(right) + 2 : 0));
            return (
              <span key={r}>
                {side}<span aria-hidden="true">{gap}</span>{edge(y)}{"\n"}{side}
                <span
                  role="option" id={`${id}-${f.i}`} aria-selected={on} aria-label={f.c.group ? `${f.c.label}, ${f.c.group}` : f.c.label}
                  onPointerMove={() => { if (!on) setPos({ q, active: start + r, start }); }} onClick={() => run(f.c)}
                  style={{ position: "relative", cursor: "pointer" }}
                >
                  <span aria-hidden="true" style={{ position: "absolute", inset: "-0.5em 0" }} />
                  {"   "}<span style={on ? undefined : DIM}>{icon}</span>
                  {[...label].map((ch, k) => <span key={k} style={q.trim() && f.m!.at.length && !f.m!.at.includes(k) ? DIM : f.m!.at.includes(k) ? { textDecoration: "underline", textUnderlineOffset: "0.15em" } : undefined}>{ch}</span>)}
                  {" ".repeat(Math.max(0, room - len(label) - len(right)))}<span style={on ? undefined : DIM}>{right}</span>{"  "}
                </span>
                {edge(y + 1)}{"\n"}
              </span>
            );
          })}
        </span>
        <span aria-hidden="true">
          {side}{gap}{edge(2 * show)}{"\n"}<span style={LINE}>{`├${"─".repeat(n)}┤`}</span>{"\n"}
          {side}{"   "}{keysHelp.map(([k, t], i) => <span key={k}>{i ? "   " : ""}{k}<span style={DIM}> {t}</span></span>)}{" ".repeat(Math.max(0, n - 3 - len(help)))}{side}{"\n"}
          <span style={LINE}>{`╰${"─".repeat(n)}╯`}</span>
        </span>
      </pre>
      <style>{"@media (prefers-reduced-motion: reduce) { [data-glide] { transition: none !important } }"}</style>
    </div>
  );
  if (!modal) return panel;
  return (
    <dialog ref={dialog} aria-label={title} onClose={() => onClose?.()} onClick={(e) => { if (e.target === e.currentTarget) onClose?.(); }} style={{ padding: 0, border: 0, width: width === "auto" ? "min(560px, calc(100vw - 32px))" : "fit-content", maxWidth: "calc(100vw - 32px)", margin: "12vh auto auto", overflow: "hidden", background: "var(--ascii-bg, Canvas)" }}>
      <div style={{ padding: 8 }}>{panel}</div>
    </dialog>
  );
}
