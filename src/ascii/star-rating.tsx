"use client";
// AsciiUI · Star rating · https://asciiui.site/components/star-rating
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";

export type StarRatingProps = {
  /** Stars given, if you keep the number yourself. */
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  /** What is being rated. */
  label?: string;
  /** A word for each star, shown as you choose. */
  words?: string[];
  /** Let half stars be given. */
  half?: boolean;
  /** Show a score instead of asking for one: any number, 4.3 fills the last star by a third. */
  readOnly?: boolean;
  /** How many people gave 5, 4, 3, 2 and 1 stars, in that order. Draws the spread, and works out the score when you give no value. */
  counts?: number[];
  /** What one count is, in the singular and the plural. */
  unit?: [string, string];
  /** The name it is sent under in a form. */
  name?: string;
  disabled?: boolean;
  /** Rows a star is tall: 3 to 7. Narrow places get smaller ones. */
  size?: number;
  /** Width in characters, or "auto" to fill the container, up to 72. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 is the lit star. */
  palette?: string[];
  /** Speed of the light that runs over the stars: 2 is twice as fast. */
  speed?: number;
  /** No light. */
  paused?: boolean;
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const SHEET: CSSProperties = { position: "relative", minWidth: 0, fontFamily: FONT, lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none" };
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
const FAINT: CSSProperties = { color: "color-mix(in srgb, currentColor 26%, transparent)" };
const LIT = "var(--ascii-1, #C98B00)";
// Quarter blocks at half size: four pixels to a character each way, cut to their row and joined sideways so a star has no seams.
const QUARTERS = " ▘▝▀▖▌▞▛▗▚▐▜▄▙▟█", FINE: CSSProperties = { ...PRE, fontSize: "0.5em" }, ROWS: CSSProperties = { display: "block", height: "1em", clipPath: "inset(-0.4px -1px)", textShadow: "0.3px 0 currentColor, -0.3px 0 currentColor" };
const WORDS = ["Poor", "Fair", "Good", "Very good", "Excellent"];

/** A star `rows` high as rows of quarter blocks. A pixel is 0.15 wide and 0.25 tall, in font sizes. */
function star(rows: number) {
  const cols = Math.round((rows * 1.08) / 0.6), w = cols * 4, h = rows * 4, R = rows * 0.552, cx = (cols * 0.6) / 2, cy = rows * 0.545;
  const pts = Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? R * 0.49 : R; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
  const inside = (x: number, y: number) => { let on = false; for (let i = 0, j = 9; i < 10; j = i++) { const [a, b] = pts[i], [c, d] = pts[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) on = !on; } return on; };
  const px = (x: number, y: number) => (inside((x + 0.5) * 0.15, (y + 0.5) * 0.25) ? 1 : 0);
  return { cols, art: Array.from({ length: h / 2 }, (_, y) => Array.from({ length: w / 2 }, (_, x) => QUARTERS[px(x * 2, y * 2) | (px(x * 2 + 1, y * 2) << 1) | (px(x * 2, y * 2 + 1) << 2) | (px(x * 2 + 1, y * 2 + 1) << 3)]).join("")) };
}

/** Five drawn stars to give, by whole or half, with pointer or arrow keys. Or a score with the spread of who gave what. */
export default function StarRating({ value, defaultValue = 0, onChange, label = "Your rating", words = WORDS, half = false, readOnly = false, counts, unit = ["review", "reviews"], name, disabled = false, size = 5, width = "auto", palette, speed = 1, paused = false, color, className }: StarRatingProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null);
  const [autoCols, setAutoCols] = useState(60), [own, setOwn] = useState(defaultValue), [over, setOver] = useState<number | null>(null), [sweep, setSweep] = useState<number | null>(null), [focus, setFocus] = useState(false);
  const W = Math.min(72, width === "auto" ? autoCols : Math.max(20, Math.round(width)));
  const five = counts?.slice(0, 5) ?? [], people = five.reduce((a, b) => a + b, 0), mean = people ? five.reduce((a, n, i) => a + n * (5 - i), 0) / people : 0;
  const given = Math.max(0, Math.min(5, value ?? (readOnly && counts ? mean : own))), ask = !readOnly && !disabled, seen = ask && over !== null ? over : given;

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(20, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  // The largest star of which five fit, at most the size asked for.
  let rows = Math.max(3, Math.min(7, Math.round(size)));
  while (rows > 3 && star(rows).cols * 5 + 8 > W) rows--;
  const { cols, art } = star(rows), gap = cols * 5 + 8 <= W ? 2 : 1, across = cols * 5 + gap * 4;

  // A band of light runs over the lit stars when a rating is given, and once when a score comes into view.
  const [run, setRun] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el || (!run && !readOnly) || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, last = 0, x = -rows * 2;
    const tick = (now: number) => {
      x += last ? (Math.min(now - last, 60) * speed * (across + rows * 4)) / 620 : 0;
      last = now;
      setSweep(x < across + rows * 2 ? x : null);
      if (x < across + rows * 2) raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); raf = requestAnimationFrame(tick); } }, { threshold: 0.5 });
    io.observe(el);
    return () => { cancelAnimationFrame(raf); io.disconnect(); setSweep(null); };
  }, [run, readOnly, paused, speed, across, rows]);

  const give = (v: number) => {
    if (!ask) return;
    // The same rating again takes it back.
    const next = v === given ? 0 : v;
    if (value === undefined) setOwn(next);
    setOver(null);
    setRun((r) => r + 1);
    onChange?.(next);
  };
  const from = (e: PointerEvent<HTMLElement> | { currentTarget: HTMLElement; clientX: number }) => {
    const r = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * across, i = Math.max(0, Math.min(4, Math.floor((x + gap / 2) / (cols + gap))));
    return i + (half && x - i * (cols + gap) < cols / 2 ? 0.5 : 1);
  };
  const key = (e: KeyboardEvent) => {
    const step = half ? 0.5 : 1, to = { ArrowRight: given + step, ArrowUp: given + step, ArrowLeft: given - step, ArrowDown: given - step, Home: 0, End: 5 }[e.key] ?? (/^[0-5]$/.test(e.key) ? +e.key : undefined);
    if (to === undefined || !ask) return;
    e.preventDefault();
    const next = Math.max(0, Math.min(5, to));
    if (next === given) return;
    if (value === undefined) setOwn(next);
    setRun((r) => r + 1);
    onChange?.(next);
  };

  // The five as whole rows, and over them the part that is lit: up to the score, counted across the stars and not the gaps.
  const across5 = art.map((r) => Array(5).fill(r).join(" ".repeat(gap * 2)));
  const lit = across5.map((r, y) => [...r].map((c, x) => {
    const i = Math.floor(x / 2 / (cols + gap)), at = i + (x / 2 - i * (cols + gap) + 0.25) / cols;
    return at > seen ? ["", ""] : [c, c !== " " && sweep !== null && Math.abs(x / 2 + y * 0.4 - sweep) < 1.6 ? "currentColor" : LIT];
  }).reduce<[string, string][]>((out, [c, fg]) => { const p = out[out.length - 1]; if (p && (p[1] === fg || c === " ")) p[0] += c; else if (c) out.push([c, fg]); return out; }, []));

  const word = seen ? words[Math.ceil(seen) - 1] ?? "" : "", score = readOnly ? given.toFixed(1) : `${seen}`, crowd = people ? `${people.toLocaleString("en-US")} ${unit[people === 1 ? 0 : 1]}` : "";
  const said = given || people ? `${score} out of 5${word ? `, ${word}` : ""}${crowd ? `, ${crowd}` : ""}` : "Not rated yet", most = Math.max(1, ...five), nw = Math.max(...five.map((n) => n.toLocaleString("en-US").length), 1), bar = Math.max(6, across - nw - 6);
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", opacity: disabled ? 0.45 : undefined, ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      {name && !readOnly ? <input type="hidden" name={name} disabled={disabled} value={given || ""} /> : null}
      <pre aria-hidden="true" style={{ ...PRE, padding: "4px 0 1em" }}><span style={{ fontWeight: 700 }}>{label.slice(0, W)}</span></pre>
      <pre
        role={readOnly ? "img" : "slider"} tabIndex={ask ? 0 : undefined} aria-label={readOnly ? `${label}: ${said}` : label} aria-disabled={disabled || undefined}
        {...(readOnly ? null : { "aria-valuemin": 0, "aria-valuemax": 5, "aria-valuenow": given, "aria-valuetext": given ? said : "Not rated yet" })}
        onPointerMove={(e) => { if (ask && e.pointerType !== "touch") setOver(from(e)); }} onPointerLeave={() => setOver(null)} onClick={(e) => give(from(e))} onKeyDown={key} onFocus={(e) => setFocus(e.currentTarget.matches(":focus-visible"))} onBlur={() => setFocus(false)}
        style={{ ...PRE, position: "relative", width: `${across}ch`, height: `${rows}em`, cursor: ask ? "pointer" : disabled ? "not-allowed" : undefined, outline: focus ? "1px solid currentColor" : "none", outlineOffset: 6, touchAction: "manipulation" }}
      >
        <span aria-hidden="true" style={{ ...FINE, display: "block", opacity: 0.22 }}>{across5.map((r, y) => <span key={y} style={ROWS}>{r}</span>)}</span>
        <span aria-hidden="true" style={{ ...FINE, position: "absolute", left: 0, top: 0 }}>{lit.map((r, y) => <span key={y} style={ROWS}>{r.length ? r.map(([c, fg], i) => <span key={i} style={{ color: fg }}>{c}</span>) : " "}</span>)}</span>
      </pre>
      <pre aria-hidden="true" style={{ ...PRE, padding: "1em 0 4px" }}>
        {seen ? <><span style={{ fontWeight: 700 }}>{score}</span><span style={DIM}>{" of 5"}</span>{word ? `   ${word}` : ""}{crowd ? <span style={DIM}>{`   ${crowd}`}</span> : null}</> : <span style={DIM}>{readOnly ? `No ${unit[1]} yet` : half ? "Press a star, or half of one" : "Press a star"}</span>}
      </pre>
      {people ? (
        <pre role="img" aria-label={five.map((n, i) => `${5 - i} stars: ${n}`).join(", ")} style={{ ...PRE, paddingBlock: "0.75em 4px" }}>
          <span aria-hidden="true">{five.map((n, i) => {
            const e = n ? Math.max(1, Math.round((n / most) * bar)) : 0;
            return <span key={i} style={{ display: "block", height: "1.5em" }}><span style={DIM}>{5 - i}  </span><span style={{ color: LIT }}>{"━".repeat(e)}</span><span style={FAINT}>{"─".repeat(bar - e)}</span>{`   ${n.toLocaleString("en-US").padStart(nw)}`}</span>;
          })}</span>
        </pre>
      ) : null}
    </div>
  );
}
