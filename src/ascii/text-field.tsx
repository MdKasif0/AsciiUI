"use client";
// AsciiUI · Text field · https://asciiui.site/components/text-field
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";

export type TextFieldProps = {
  /** What to type here. It rests inside the empty field and rises into the border when someone starts. */
  label?: string;
  type?: "text" | "email" | "password" | "search" | "tel" | "url";
  /** The text, if you keep it yourself. */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** The name it is sent under in a form. */
  name?: string;
  /** An example, shown once the label has moved out of the way. */
  placeholder?: string;
  /** A line of help under the field. */
  hint?: string;
  /** What is wrong, in words. The frame turns to --ascii-4 and this takes the hint's place. */
  error?: string;
  /** What is right, with a tick: "That name is free". */
  ok?: string;
  /** Fixed text before what is typed: "https://". */
  prefix?: string;
  /** The most characters it takes, counted in the bottom border. */
  maxLength?: number;
  /** Lines of text: more than 1 makes it a text area. */
  lines?: number;
  /** For a new password: measures it in the bottom border. A rough guide from its length and mix, not a security check. */
  strength?: boolean;
  required?: boolean;
  disabled?: boolean;
  autoComplete?: string;
  /** Draws it as if it had the focus, for a picture of a form. */
  active?: boolean;
  /** Width in characters, or "auto" to fill the container, up to 72. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 runs round the frame, --ascii-2 to --ascii-4 are good, fair and wrong. */
  palette?: string[];
  /** Speed of the frame and the label: 2 is twice as fast. */
  speed?: number;
  /** Change at once, with no motion. */
  paused?: boolean;
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const BUTTON: CSSProperties = { fontFamily: "inherit", fontSize: "inherit", fontWeight: "inherit", lineHeight: 1, letterSpacing: 0, color: "inherit", textAlign: "left", whiteSpace: "pre", background: "none", border: 0, padding: 0, margin: 0, cursor: "pointer", position: "relative" };
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
// Frames: half strength as one layer, and clipped to the row, so strokes that overlap where they join never show as darker dots.
const LINE: CSSProperties = { color: "var(--ascii-line, currentColor)", opacity: "var(--ascii-line, 0.5)" as unknown as number, display: "inline-block", height: "1em", overflowX: "visible", overflowY: "clip", verticalAlign: "top" };
const HOT: CSSProperties = { color: "var(--ascii-1, #2F81F7)" };
const GOOD: CSSProperties = { color: "var(--ascii-2, #2DA44E)" };
const MARK: CSSProperties = { color: "var(--ascii-3, #BF8700)" };
const BAD: CSSProperties = { color: "var(--ascii-4, #CF222E)" };
const WORDS = ["Too short", "Weak", "Fair", "Good", "Strong"];

type Cell = [string, CSSProperties | undefined];
/** A row of characters as few spans as it takes, each keyed by where it starts: a span that slid along the row would count as layout shift. */
const runs = (cells: Cell[]) => cells.reduce<[...Cell, number][]>((out, [c, s], x) => { const p = out[out.length - 1]; if (p && p[1] === s) p[0] += c; else out.push([c, s, x]); return out; }, []).map(([c, s, x]) => <span key={x} style={s}>{c}</span>);

/** 0 to 4, from the length and the kinds of character: a guide for the person typing. */
function measure(s: string) {
  if (s.length < 8) return 0;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z\d]/].filter((r) => r.test(s)).length;
  return Math.max(1, Math.min(4, (new Set(s).size > 5 ? 1 : 0) + (s.length >= 12 ? 1 : 0) + (s.length >= 16 ? 1 : 0) + (kinds >= 3 ? 1 : 0)));
}

/** A field in a box: the label climbs into the border a letter at a time, and a heavy line runs round the frame while it has the focus. */
export default function TextField({ label = "Your text", type = "text", value, defaultValue = "", onChange, name, placeholder, hint, error, ok, prefix = "", maxLength, lines = 1, strength = false, required, disabled, autoComplete, active, width = "auto", palette, speed = 1, paused = false, color, className }: TextFieldProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null);
  const id = useId();
  const [autoCols, setAutoCols] = useState(44);
  const [own, setOwn] = useState(defaultValue), [focused, setFocused] = useState(false), [bare, setBare] = useState(false);
  const text = value ?? own, many = lines > 1, on = (active ?? focused) && !disabled;
  const W = Math.min(72, width === "auto" ? autoCols : Math.max(20, Math.round(width))), H = many ? 3 + Math.ceil(lines * 1.5) : 4;
  const runTo = on || error ? 1 : 0, liftTo = on || text || many ? 1 : 0;
  // How far the heavy line has run round the frame, and how far the label has climbed: both 0 to 1.
  const [at, setAt] = useState({ run: runTo, lift: liftTo });
  const moving = at.run !== runTo || at.lift !== liftTo;

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(20, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  useEffect(() => {
    if (!moving) return;
    const still = paused || matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, last = 0;
    const tick = (now: number) => {
      const dt = still ? 1e6 : last ? Math.min(now - last, 60) * speed : 0;
      last = now;
      const toward = (v: number, to: number, ms: number) => (v < to ? Math.min(to, v + dt / ms) : Math.max(to, v - dt / (ms / 2)));
      setAt((a) => ({ run: toward(a.run, runTo, 420), lift: toward(a.lift, liftTo, 180) }));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [moving, runTo, liftTo, paused, speed]);

  const eye = type === "password" && !many, full = label + (required ? " *" : ""), name1 = full.length > W - 10 ? full.slice(0, W - 11) + "…" : full;
  const score = measure(text), tone = error ? BAD : HOT, loop = 2 * (W + H) - 4, lit = (1 - (1 - at.run) ** 2) * loop, climbed = at.lift * (name1.length + 3);
  const cells: Cell[][] = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x): Cell => {
    const edgeX = x === 0 || x === W - 1, edgeY = y === 0 || y === H - 1;
    if (!edgeX && !edgeY) return [" ", undefined];
    // Clockwise from the label, the way the heavy line runs.
    const i = y === 0 ? x : x === W - 1 ? W - 1 + y : y === H - 1 ? W + H - 2 + (W - 1 - x) : loop - y, heavy = i < lit;
    const corner = edgeX && edgeY ? (heavy ? "┏┓┗┛" : "╭╮╰╯")[(y ? 2 : 0) + (x ? 1 : 0)] : "";
    return [corner || (edgeY ? (heavy ? "━" : "─") : heavy ? "┃" : "│"), heavy ? tone : LINE];
  }));
  const put = (y: number, x: number, s: string, st?: CSSProperties) => [...s].forEach((c, i) => { if (x + i > 0 && x + i < W - 1) cells[y][x + i] = [c, st]; });
  if (at.lift > 0) { put(0, 2, " "); put(0, 3 + name1.length, " "); }
  [...name1].forEach((c, i) => put(climbed > i + 1 ? 0 : 1, 3 + i, c, climbed > i + 1 ? (on || error ? { fontWeight: 700 } : DIM) : DIM));
  const open = at.lift >= 1;
  if (open && prefix) put(1, 3, prefix, DIM);
  if (open && placeholder && !text && !many) put(1, 3 + prefix.length, placeholder.slice(0, W - 8 - prefix.length), DIM);
  if (ok && !error) put(0, W - 5, " ✓ ", GOOD);
  if (strength && text) {
    const word = ` ${WORDS[score]} `, each = Math.floor((W - word.length - 4) / 4), st = [BAD, BAD, MARK, GOOD, GOOD][score];
    for (let k = 0; k < 4; k++) put(H - 1, 2 + k * each, "━".repeat(each - 1) + " ", k < Math.max(1, score) ? st : LINE);
    for (let k = score || 1; k < 4; k++) put(H - 1, 2 + k * each, "─".repeat(each - 1), LINE);
    put(H - 1, W - 2 - word.length, word, st);
  } else if (maxLength) { const left = ` ${text.length}/${maxLength} `; put(H - 1, W - 2 - left.length, left, text.length >= maxLength ? MARK : DIM); }

  const set = (v: string) => { if (value === undefined) setOwn(v); onChange?.(v); };
  const note = error ?? ok ?? hint, field = {
    id, name, required, disabled, autoComplete, maxLength, value: text, "aria-invalid": error ? true : undefined, "aria-describedby": note ? `${id}-note` : undefined, "aria-placeholder": placeholder,
    onFocus: () => setFocused(true), onBlur: () => setFocused(false),
    style: {
      position: "absolute", boxSizing: "border-box", left: `${3 + prefix.length}ch`, top: many ? "1.25em" : "1em", width: `${W - 5 - prefix.length - (eye ? 6 : 0)}ch`, height: many ? `${Math.ceil(lines * 1.5)}em` : "2em", margin: 0, padding: 0, border: 0, outline: "none", background: "none", borderRadius: 0, appearance: "none", resize: "none",
      font: "inherit", letterSpacing: 0, lineHeight: many ? 1.5 : 1, color: "inherit", caretColor: error ? "var(--ascii-4, #CF222E)" : "var(--ascii-1, #2F81F7)", cursor: disabled ? "not-allowed" : "text",
      // Keeps the browser from painting its own colour behind a filled-in address.
      transition: "background-color 1e6s",
    } as CSSProperties,
  };
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} data-copy="grid" className={className} style={{ position: "relative", minWidth: 0, width: width === "auto" ? "100%" : undefined, fontFamily: FONT, lineHeight: 1, color: color ?? "var(--ascii-fg, currentColor)", opacity: disabled ? 0.45 : undefined, ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div style={{ position: "relative", width: `${W}ch`, marginTop: 4 }}>
        <label htmlFor={id} style={{ display: "block", cursor: "inherit" }}>
          <pre aria-hidden="true" style={PRE}>{/* The words sit half a row down, in the middle of the box. */}{cells.map((r, y) => <span key={y}>{y === 1 ? <>{runs(r.slice(0, 1))}<span style={{ position: "relative", top: "0.5em" }}>{runs(r.slice(1, -1))}</span>{runs(r.slice(-1))}</> : runs(r)}{y < H - 1 ? "\n" : ""}</span>)}</pre>
        </label>
        {many ? <textarea {...field} aria-label={label} onChange={(e) => set(e.target.value)} /> : <input {...field} aria-label={label} type={(eye && bare) || (type === "url" && prefix) ? "text" : type} inputMode={type === "url" ? "url" : undefined} onChange={(e) => set(e.target.value)} />}
        {eye ? <button type="button" aria-pressed={bare} aria-label="Show the password" disabled={disabled} onClick={() => setBare((b) => !b)} style={{ ...BUTTON, position: "absolute", right: "2ch", top: "1.5em", ...DIM }}><span aria-hidden="true" style={{ position: "absolute", inset: "-1em -1ch" }} />{bare ? "hide" : "show"}</button> : null}
      </div>
      <p id={`${id}-note`} role={error || ok ? "status" : undefined} style={{ ...PRE, whiteSpace: "normal", lineHeight: 1.25, padding: "0.5em 2ch 4px 3ch", maxWidth: `${W}ch`, boxSizing: "border-box" }}>
        {error ? <span style={BAD} aria-hidden="true">× </span> : ok ? <span style={GOOD} aria-hidden="true">✓ </span> : null}
        <span style={error || ok ? undefined : DIM}>{note ?? "\u00a0"}</span>
      </p>
    </div>
  );
}
