"use client";
// AsciiUI · Code input · https://asciiui.site/components/code-input
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";

export type CodeInputProps = {
  /** How many digits. */
  length?: number;
  /** The digits, if you keep them yourself. */
  value?: string;
  onChange?: (value: string) => void;
  /** Called when the last digit is in. */
  onComplete?: (value: string) => void;
  /** "checking" runs a light along the boxes, "ok" and "error" colour them. */
  status?: "idle" | "checking" | "ok" | "error";
  /** Above the boxes, and the field's name for screen readers. */
  label?: string;
  /** The line under the boxes. Say what went wrong here when status is "error". */
  message?: string;
  /** Digits per group, with a dash between groups; 0 for no groups. */
  group?: number;
  /** The field's name in a form. */
  name?: string;
  disabled?: boolean;
  /** Width in characters, or "auto" to fill the container. Below about 50 the digits get smaller. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: the current box, ok, (unused), error. */
  palette?: string[];
  /** Speed of the digits, the caret and the light: 2 is twice as fast. */
  speed?: number;
  /** Hold still. */
  paused?: boolean;
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
// Frames: half strength as one layer, and clipped to the row, so strokes that overlap where they join never show as darker dots.
const LINE: CSSProperties = { color: "var(--ascii-line, currentColor)", opacity: "var(--ascii-line, 0.5)" as unknown as number, display: "inline-block", height: "1em", overflowX: "visible", overflowY: "clip", verticalAlign: "top" };
const HOT: CSSProperties = { color: "var(--ascii-1, #2F81F7)" };
const GOOD: CSSProperties = { color: "var(--ascii-2, #2DA44E)" };
const BAD: CSSProperties = { color: "var(--ascii-4, #CF222E)" };
// Original digits in two sizes: 5×7 and 3×5 pixels, two pixels to a character.
const BIG = [
  ".###. #...# #..## #.#.# ##..# #...# .###.", "..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.", ".###. #...# ....# ...#. ..#.. .#... #####",
  "##### ...#. ..#.. ...#. ....# #...# .###.", "...#. ..##. .#.#. #..#. ##### ...#. ...#.", "##### #.... ####. ....# ....# #...# .###.",
  "..##. .#... #.... ####. #...# #...# .###.", "##### ....# ...#. ..#.. .#... .#... .#...", ".###. #...# #...# .###. #...# #...# .###.", ".###. #...# #...# .#### ....# ...#. .##..",
].map((d) => d.split(" "));
const SMALL = ["### #.# #.# #.# ###", ".#. ##. .#. .#. ###", "### ..# ### #.. ###", "### ..# .## ..# ###", "#.# #.# ### ..# ..#", "### #.. ### ..# ###", "### #.. ### #.# ###", "### ..# ..# .#. .#.", "### #.# ### #.# ###", "### #.# ### ..# ###"].map((d) => d.split(" "));

/** A digit as rows of half blocks. Only its first `rows` pixel rows are printed, so it can scan in from the top. */
function draw(font: string[][], d: number, rows: number) {
  const g = font[d], w = g[0].length;
  return Array.from({ length: Math.ceil(g.length / 2) }, (_, r) => Array.from({ length: w }, (_, c) => {
    const a = 2 * r < rows && g[2 * r][c] === "#", b = 2 * r + 1 < rows && g[2 * r + 1]?.[c] === "#";
    return a && b ? "█" : a ? "▀" : b ? "▄" : " ";
  }).join(""));
}

/** A one-time code field: one real input underneath, so paste and autofill work, and each digit printed large in its own box. */
export default function CodeInput({ length = 6, value, onChange, onComplete, status = "idle", label = "Enter the code", message, group = 3, name, disabled = false, width = "auto", palette, speed = 1, paused = false, color, className }: CodeInputProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), field = useRef<HTMLInputElement>(null), art = useRef<HTMLPreElement>(null);
  const id = useId();
  const [autoCols, setAutoCols] = useState(54);
  const [own, setOwn] = useState(""), [focused, setFocused] = useState(false);
  const [t, setT] = useState(0);
  // When each digit went in, on the component's own clock, and the status it last saw.
  const [seen, setSeen] = useState<{ code: string; at: number[]; status: string; since: number }>({ code: "", at: [], status: "idle", since: -1e9 });
  const [motion, setMotion] = useState(false);
  const n = Math.max(1, Math.min(10, Math.round(length))), W = width === "auto" ? autoCols : Math.max(20, Math.round(width));
  const code = (value ?? own).replace(/\D/g, "").slice(0, n);

  if (seen.code !== code || seen.status !== status) {
    setSeen({ code, at: [...code].map((c, i) => (seen.code[i] === c && i < seen.code.length ? seen.at[i] : t)), status, since: seen.status === status ? seen.since : t });
  }

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(20, Math.floor(el.clientWidth / ch))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  useEffect(() => {
    const el = box.current, m = matchMedia("(prefers-reduced-motion: reduce)");
    if (!el || paused || m.matches) return;
    let raf = 0, last = 0, on = false;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!on) { last = 0; return; }
      if (last && now - last < 31) return;
      const dt = last ? Math.min(now - last, 100) * speed : 0;
      last = now;
      setMotion(true);
      setT((v) => v + dt);
    };
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; });
    io.observe(el);
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [paused, speed]);

  // A wrong code shakes the row once, a character each way.
  useEffect(() => {
    if (status !== "error" || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    art.current?.animate(["0", "-1ch", "1ch", "-1ch", "1ch", "0"].map((x) => ({ transform: `translateX(${x})` })), { duration: 320, easing: "steps(5, end)" });
  }, [status, paused]);

  const set = (raw: string) => {
    const next = raw.replace(/\D/g, "").slice(0, n);
    setOwn(next);
    if (next !== code) { onChange?.(next); if (next.length === n) onComplete?.(next); }
  };

  // Big digits when they fit, small ones otherwise, and tight boxes when even those don't.
  const groups = group > 0 && group < n ? Math.ceil(n / group) - 1 : 0;
  const big = n * 9 + groups * 3 <= W || (n * 7 + groups * 3 <= W && n * 9 > W), cellW = big ? (n * 9 + groups * 3 <= W ? 9 : 7) : 5, font = big ? BIG : SMALL;
  const glyphW = big ? 5 : 3, pxRows = big ? 7 : 5, inner = big ? 4 : 3, dash = n * cellW + groups * 3 <= W ? 3 : 1, live = motion && !paused;
  const at = status === "idle" && !disabled ? Math.min(code.length, n - 1) : -1, blink = !live || Math.floor(t / 530) % 2 === 0;
  type Run = [string, CSSProperties | undefined];
  const rows: Run[][] = Array.from({ length: inner + 2 }, () => []);
  for (let i = 0; i < n; i++) {
    if (i && groups && i % group === 0) rows.forEach((r, y) => r.push([y === Math.floor((inner + 2) / 2) ? (dash === 3 ? " ━ " : "╺") : " ".repeat(dash), LINE]));
    const age = t - (seen.at[i] ?? 0), has = i < code.length, cur = i === at;
    // The light while checking, and the wave of colour once it is right: both run left to right.
    const lit = status === "checking" && live && Math.floor((t - seen.since) / 110) % (n + 2) === i;
    const tone = status === "ok" ? (!live || t - seen.since > i * 70 ? GOOD : LINE) : status === "error" ? BAD : cur || lit ? HOT : LINE;
    const heavy = cur || lit || status === "ok" || status === "error", [h, v, a, b, c, d] = heavy ? "━┃┏┓┗┛" : "─│╭╮╰╯";
    const glyph = has ? draw(font, +code[i], live ? Math.floor(age / 34) : 99) : [], l = Math.floor((cellW - 2 - glyphW) / 2), r = cellW - 2 - glyphW - l;
    const scan = has && live && Math.floor(age / 34) < pxRows ? Math.floor(age / 68) : -1;
    rows[0].push([a + h.repeat(cellW - 2) + b, tone]);
    for (let y = 0; y < inner; y++) {
      const empty = cur && !has ? (blink && y === inner - 1 ? "▄".repeat(glyphW) : " ".repeat(glyphW)) : y === Math.floor(inner / 2) && !has ? "·".padStart(Math.ceil(glyphW / 2)).padEnd(glyphW) : " ".repeat(glyphW);
      rows[y + 1].push([v, tone], [" ".repeat(l), undefined], y === scan ? ["▀".repeat(glyphW), HOT] : [glyph[y] ?? empty, has ? (status === "ok" ? tone === GOOD ? GOOD : undefined : undefined) : cur ? HOT : DIM], [" ".repeat(r), undefined], [v, tone]);
    }
    rows[inner + 1].push([c + h.repeat(cellW - 2) + d, tone]);
  }
  const total = n * cellW + groups * dash, note = message ?? (status === "checking" ? "Checking" : status === "ok" ? "Code accepted" : status === "error" ? "That code doesn't match" : "");
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} className={className} style={{ position: "relative", minWidth: 0, width: width === "auto" ? "100%" : `${W}ch`, fontFamily: FONT, color: color ?? "var(--ascii-fg, currentColor)", opacity: disabled ? 0.45 : undefined, ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <label htmlFor={id} style={{ ...PRE, display: "block", whiteSpace: "normal", paddingBlock: "4px 1em" }}>{label}</label>
      <div style={{ position: "relative", width: `${total}ch`, maxWidth: "100%" }}>
        <pre ref={art} aria-hidden="true" style={PRE}>
          {rows.map((r, y) => <span key={y}>{r.map(([s, st], i) => <span key={i} style={st}>{s}</span>)}{y < rows.length - 1 ? "\n" : ""}</span>)}
        </pre>
        {/* The real field lies over the art, see-through: 16px text so phones don't zoom, and the caret always at the end. */}
        <input
          ref={field} id={id} name={name} type="text" inputMode="numeric" pattern="[0-9]*" autoComplete="one-time-code" maxLength={n + 8} disabled={disabled} value={code}
          aria-invalid={status === "error" || undefined} aria-describedby={`${id}-note`} readOnly={status === "checking"}
          onChange={(e) => set(e.target.value)} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          onSelect={(e) => { const el = e.currentTarget; if (el.selectionStart !== code.length && el.selectionStart === el.selectionEnd) el.setSelectionRange(code.length, code.length); }}
          style={{ all: "unset", position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0, fontSize: 16, cursor: "text" }}
        />
        {focused ? <span aria-hidden="true" style={{ position: "absolute", inset: "-4px -4px", outline: "1px solid color-mix(in srgb, currentColor 62%, transparent)", pointerEvents: "none" }} /> : null}
      </div>
      <p id={`${id}-note`} role="status" style={{ ...PRE, whiteSpace: "normal", paddingBlock: "1em 4px" }}>{note ? <><span aria-hidden="true" style={status === "ok" ? GOOD : status === "error" ? BAD : HOT}>{status === "ok" ? "✓ " : status === "error" ? "× " : status === "checking" ? `${live ? "◐◓◑◒"[Math.floor(t / 130) % 4] : "◐"} ` : ""}</span>{note}</> : "\u00a0"}</p>
    </div>
  );
}
