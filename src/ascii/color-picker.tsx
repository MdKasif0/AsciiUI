"use client";
// AsciiUI · Colour picker · https://asciiui.site/components/color-picker
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";

export type ColorPickerProps = {
  /** The colour as #RRGGBB, if you keep it yourself. */
  value?: string;
  defaultValue?: string;
  onChange?: (hex: string) => void;
  label?: string;
  /** The background it will be read on. A line across the colours shows where text stops being readable there. */
  on?: string;
  /** Colours to offer under the picker. */
  swatches?: string[];
  /** The name it is sent under in a form. */
  name?: string;
  disabled?: boolean;
  /** Width in characters, or "auto" to fill the container, up to 64. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: --ascii-2 is readable, --ascii-3 only just, --ascii-4 not. */
  palette?: string[];
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const SHEET: CSSProperties = { position: "relative", minWidth: 0, fontFamily: FONT, lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none" };
/** A place on the grid, in characters and rows. */
const at = (x: number, y: number, more?: CSSProperties): CSSProperties => ({ position: "absolute", left: `${x}ch`, top: `${y}em`, whiteSpace: "pre", ...more });
const BUTTON: CSSProperties = { fontFamily: "inherit", fontSize: "inherit", fontWeight: "inherit", lineHeight: 1, letterSpacing: 0, color: "inherit", textAlign: "left", whiteSpace: "pre", background: "none", border: 0, padding: 0, margin: 0, cursor: "pointer", position: "relative" };
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
const GOOD: CSSProperties = { color: "var(--ascii-2, #2DA44E)" };
const MARK: CSSProperties = { color: "var(--ascii-3, #BF8700)" };
const BAD: CSSProperties = { color: "var(--ascii-4, #CF222E)" };
type Lch = [light: number, chroma: number, hue: number];
const ROWS = 11, TOP = 1, LOW = 0.08, FULL = 4.5;

/** OKLCH to linear red, green and blue. Equal steps in it look like equal steps, which the usual square of colour does not manage. */
function linear([l, c, h]: Lch) {
  const a = c * Math.cos((h * Math.PI) / 180), b = c * Math.sin((h * Math.PI) / 180);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3, M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3, S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S, -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S, -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S];
}
const shows = (c: Lch) => linear(c).every((v) => v > -0.0005 && v < 1.0005);
const hexOf = (c: Lch) => "#" + linear(c).map((v) => { const x = Math.max(0, Math.min(1, v)); return Math.round((x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055) * 255).toString(16).padStart(2, "0"); }).join("").toUpperCase();
/** #RGB or #RRGGBB, with or without the #, as #RRGGBB. Undefined for anything else. */
const clean = (s: string) => { const m = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(s.trim())?.[1]; return m && "#" + (m.length === 3 ? [...m].map((c) => c + c).join("") : m).toUpperCase(); };
const parts = (hex: string) => [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
function lchOf(hex: string): Lch {
  const [r, g, b] = parts(hex), L = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), M = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), S = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const x = 1.9779984951 * L - 2.428592205 * M + 0.4505937099 * S, y = 0.0259040371 * L + 0.7827717662 * M - 0.808675766 * S, c = Math.hypot(x, y);
  return [0.2104542553 * L + 0.793617785 * M - 0.0040720468 * S, c < 0.002 ? 0 : c, c < 0.002 ? 0 : ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360];
}
/** How far apart two colours are in light, 1 to 21, as the accessibility guidelines count it. */
const ratio = (a: string, b: string) => { const [x, y] = [a, b].map((h) => { const [r, g, u] = parts(h); return 0.2126 * r + 0.7152 * g + 0.0722 * u + 0.05; }); return Math.max(x, y) / Math.min(x, y); };
/** The strongest chroma a screen can show at this lightness and hue. */
const reach = (l: number, h: number) => { let a = 0, b = 0.4; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (shows([l, m, h])) a = m; else b = m; } return a; };
const between = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Pick a colour from every one a screen can show at a hue, and see at once whether text in it can be read. If it can't, one press moves it to the nearest that can. */
export default function ColorPicker({ value, defaultValue = "#2F81F7", onChange, label = "Colour", on = "#FFFFFF", swatches = [], name, disabled = false, width = "auto", palette, color, className }: ColorPickerProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), id = useId();
  const [autoCols, setAutoCols] = useState(48), [lch, setLch] = useState<Lch>(() => lchOf(clean(value ?? defaultValue) ?? "#2F81F7")), [seen, setSeen] = useState(value), [draft, setDraft] = useState<string | null>(null);
  const W = Math.min(64, width === "auto" ? autoCols : Math.max(28, Math.round(width))), cols = Math.floor(W / 2), [l, c, h] = lch, hex = hexOf(lch), under = clean(on) ?? "#FFFFFF";
  if (value !== seen) { const v = clean(value ?? ""); setSeen(value); if (v && v !== hex) setLch(lchOf(v)); }

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(28, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  const wide = useMemo(() => Math.max(0.02, ...Array.from({ length: 24 }, (_, i) => reach(0.15 + i * 0.035, h))), [h]);
  // One tile for every colour there is room for. Where the screen can't go, there is no tile: the edge you see is the real one.
  const tiles = useMemo(() => Array.from({ length: ROWS }, (_, y) => Array.from({ length: cols }, (_, x) => { const t: Lch = [TOP - ((y + 0.5) / ROWS) * (TOP - LOW), ((x + 0.5) / cols) * wide, h]; const s = shows(t) ? hexOf(t) : null; return { hex: s, reads: ratio(s ?? hexOf([t[0], reach(t[0], h), h]), under) >= FULL }; })), [cols, wide, h, under]);

  const set = (next: Lch) => { if (disabled) return; const v = hexOf(next); setLch(next); setDraft(null); if (v !== hex) onChange?.(v); };
  const fit = (L: number, C: number, H = h): Lch => { const s = between(L, 0, 1); return [s, between(C, 0, reach(s, H)), H]; };
  const pick = (e: PointerEvent<HTMLElement>, hue: boolean) => {
    if (disabled || (e.type === "pointermove" && !e.currentTarget.hasPointerCapture(e.pointerId))) return;
    if (e.type === "pointerdown") e.currentTarget.setPointerCapture(e.pointerId);
    const r = e.currentTarget.getBoundingClientRect(), x = between((e.clientX - r.left) / r.width, 0, 1), y = between((e.clientY - r.top) / r.height, 0, 1);
    set(hue ? fit(l, (c / wide) * widest(x * 359.9), x * 359.9) : fit(TOP - y * (TOP - LOW), x * wide));
  };
  const widest = (H: number) => Math.max(...Array.from({ length: 12 }, (_, i) => reach(0.2 + i * 0.06, H)));
  const keyed = (e: KeyboardEvent, hue: boolean) => {
    const big = e.shiftKey ? 5 : 1, x = { ArrowRight: 1, ArrowLeft: -1 }[e.key] ?? 0, y = { ArrowUp: 1, ArrowDown: -1 }[e.key] ?? 0;
    if (!x && !y) return;
    e.preventDefault();
    set(hue ? fit(l, c, (h + (x + y) * 2 * big + 360) % 360) : fit(l + y * 0.01 * big, Math.min(c, reach(l, h)) + (x * wide * big) / 50));
  };

  const calls = (v: string) => (v === "#FFFFFF" ? "white" : v === "#000000" ? "black" : v), far = ratio(hex, under), state = far >= FULL ? GOOD : far >= 3 ? MARK : BAD, verdict = far >= FULL ? "reads at any size" : far >= 3 ? "large text only" : "too faint to read";
  // The nearest lightness that can be read, looking both ways from here.
  let near: Lch | null = null;
  for (let d = 0.005; far < FULL && d < 1 && !near; d += 0.005) near = [l - d, l + d].map((v) => fit(v, c)).find((t) => ratio(hexOf(t), under) >= FULL) ?? null;
  const fix = near && hexOf(near), typed = draft ?? hex, wrong = draft !== null && !clean(draft);
  const mx = between(c / wide, 0, 1) * cols * 2, my = between((TOP - l) / (TOP - LOW), 0, 1) * ROWS, D = cols * 2, foot = `oklch(${Math.round(l * 100)}% ${c.toFixed(2)} ${Math.round(h)})`;
  // Where the line runs in each column, and its name in the first empty corner beside it.
  const edge = Array.from({ length: cols }, (_, x) => tiles.findIndex((r, y) => y > 0 && r[x].reads !== tiles[y - 1][x].reads)), said = `reads on ${calls(under)}`, last = edge[cols - 1], down = last > 0 && tiles[last][cols - 1].reads, rows = last < 1 ? [] : down ? tiles.map((_, y) => y).slice(last) : tiles.map((_, y) => y).slice(0, last).reverse(), free = rows.find((y) => tiles[y].filter((t) => t.hex).length * 2 + said.length + 4 <= D);
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));
  const knob = (x: number, y: string, tone: string): CSSProperties => ({ position: "absolute", left: `${x.toFixed(2)}ch`, top: y, width: 14, height: 14, margin: "-7px 0 0 -7px", boxSizing: "border-box", border: "2px solid #fff", boxShadow: "0 0 0 1.5px #000, inset 0 0 0 1px #000", background: tone, borderRadius: 7, pointerEvents: "none" });

  return (
    <div ref={box} role="group" aria-label={label} data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", opacity: disabled ? 0.45 : undefined, ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      {name ? <input type="hidden" name={name} value={hex} disabled={disabled} /> : null}
      <div aria-hidden="true" style={{ position: "relative", height: "2em", marginTop: 4, width: `${D}ch` }}><span style={at(0, 0, { fontWeight: 700 })}>{label}</span>{label.length + foot.length + 3 <= D ? <span style={at(D - foot.length, 0, DIM)}>{foot}</span> : null}</div>
      <div
        role="slider" tabIndex={disabled ? -1 : 0} aria-label={`${label}: lightness and strength`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(l * 100)} aria-valuetext={`${hex}, ${Math.round(l * 100)}% light, ${Math.round((c / wide) * 100)}% strong, ${verdict} on ${calls(under)}`} aria-disabled={disabled || undefined}
        onPointerDown={(e) => pick(e, false)} onPointerMove={(e) => pick(e, false)} onKeyDown={(e) => keyed(e, false)}
        style={{ position: "relative", width: `${D}ch`, height: `${ROWS}em`, touchAction: "none", cursor: disabled ? "not-allowed" : "crosshair", outlineOffset: 5 }}
      >
        {tiles.map((r, y) => (
          <div key={y} aria-hidden="true" style={{ display: "flex", height: "1em" }}>
            {r.map((t, x) => <span key={x} style={{ flex: "none", width: "2ch", height: "1em", overflow: "hidden", borderRight: "2px solid transparent", borderBottom: "2px solid transparent", boxSizing: "border-box", background: t.hex ? `linear-gradient(${t.hex}, ${t.hex}) padding-box` : "none", color: t.hex ?? "color-mix(in srgb, currentColor 22%, transparent)", textAlign: "center" }}>{t.hex ? "██" : y === free && x * 2 > D - said.length - 5 ? "" : "·"}</span>)}
          </div>
        ))}
        {/* The line where text stops being readable, as steps between the tiles. */}
        {edge.map((y, x) => {
          if (y < 0) return null;
          const prev = edge[x - 1] ?? y;
          return <span key={x} aria-hidden="true" style={{ position: "absolute", left: `calc(${x * 2}ch - 2px)`, top: `calc(${Math.min(y, prev < 0 ? y : prev)}em - 2px)`, width: "calc(2ch + 2px)", height: `calc(${Math.abs(y - (prev < 0 ? y : prev))}em + 2px)`, pointerEvents: "none" }}>
            <span style={{ position: "absolute", left: 0, right: 0, [y >= prev ? "bottom" : "top"]: 0, height: 2, background: "currentColor" }} />
            {y !== prev && prev >= 0 ? <span style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 2, background: "currentColor" }} /> : null}
          </span>;
        })}
        {free !== undefined ? <span aria-hidden="true" style={at(D - said.length - 2, free, { pointerEvents: "none" })}>{said} {down ? "↓" : "↑"}</span> : null}
        <span aria-hidden="true" style={knob(mx, `${my.toFixed(2)}em`, hex)} />
      </div>
      <div
        role="slider" tabIndex={disabled ? -1 : 0} aria-label={`${label}: hue`} aria-valuemin={0} aria-valuemax={360} aria-valuenow={Math.round(h)} aria-valuetext={`${Math.round(h)} degrees`} aria-disabled={disabled || undefined}
        onPointerDown={(e) => pick(e, true)} onPointerMove={(e) => pick(e, true)} onKeyDown={(e) => keyed(e, true)}
        style={{ position: "relative", width: `${D}ch`, height: "1.5em", marginTop: "0.75em", touchAction: "none", cursor: disabled ? "not-allowed" : "ew-resize", outlineOffset: 5 }}
      >
        <div aria-hidden="true" style={{ display: "flex" }}>{Array.from({ length: cols }, (_, x) => { const H = (x / cols) * 360, t = hexOf([0.72, Math.min(0.15, reach(0.72, H)), H]); return <span key={x} style={{ flex: "none", boxSizing: "border-box", width: "2ch", height: "1.5em", lineHeight: "1.5em", overflow: "hidden", borderRight: "2px solid transparent", background: `linear-gradient(${t}, ${t}) padding-box`, color: t }}>██</span>; })}</div>
        <span aria-hidden="true" style={knob((h / 360) * D, "0.75em", hexOf([0.72, Math.min(0.15, reach(0.72, h)), h]))} />
      </div>
      <div style={{ position: "relative", height: "5.5em", marginTop: "1.25em", width: `${D}ch` }}>
        <span aria-hidden="true" style={at(0, 0, { width: "9ch", height: "4.5em", background: under, borderRadius: 2, boxShadow: "inset 0 0 0 1px color-mix(in srgb, currentColor 30%, transparent)" })}><span style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: hex, fontSize: "2.2em", fontWeight: 700 }}>Aa</span></span>
        <label htmlFor={`${id}-hex`} style={at(12, 0.25, DIM)}>hex</label>
        <input id={`${id}-hex`} aria-label={`${label} as a hex code`} aria-invalid={wrong || undefined} disabled={disabled} value={typed} maxLength={7} spellCheck={false} autoComplete="off" onChange={(e) => { const v = clean(e.target.value); if (v && e.target.value.replace("#", "").length === 6) set(lchOf(v)); else setDraft(e.target.value); }} onBlur={() => { const v = draft !== null && clean(draft); if (v) set(lchOf(v)); setDraft(null); }} onKeyDown={(e) => { if (e.key === "Enter" && draft !== null) { e.preventDefault(); const v = clean(draft); if (v) set(lchOf(v)); } }} style={{ all: "unset", ...at(16, -0.25), boxSizing: "border-box", width: "9ch", height: "2em", font: "inherit", fontWeight: 700, borderBottom: `1px solid ${wrong ? "var(--ascii-4, #CF222E)" : "color-mix(in srgb, currentColor 45%, transparent)"}`, caretColor: "currentColor" }} />
        <span role="status" style={at(12, 2.1)}><span style={state}>{far >= FULL ? "✓ " : far >= 3 ? "! " : "× "}</span><b>{far.toFixed(1)}</b><span style={DIM}>{` on ${calls(under)}`}</span></span>
        <span style={at(12, 3.5)}>{fix && !disabled ? <button type="button" onClick={() => near && set(near)} aria-label={`${verdict}. Use ${fix}, which reads`} style={BUTTON}><span aria-hidden="true" style={{ position: "absolute", inset: "-0.5em -1ch" }} /><span style={{ display: "inline-block", width: "2ch", height: "1em", verticalAlign: "top", background: fix ?? undefined }} /> <span style={{ textDecoration: "underline", textUnderlineOffset: 3 }}>{`use ${fix}`}</span></button> : <span style={DIM}>{verdict}</span>}</span>
      </div>
      {swatches.length ? <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5em 1ch", width: `${D}ch`, paddingBottom: 6 }}>{swatches.map((s) => { const v = clean(s); return v ? <button key={s} type="button" aria-label={`Use ${v}`} aria-pressed={v === hex} disabled={disabled} onClick={() => set(lchOf(v))} style={{ ...BUTTON, width: "4ch", height: "1.75em", background: v, borderRadius: 2, boxShadow: v === hex ? "0 0 0 2px Canvas, 0 0 0 3.5px currentColor" : "inset 0 0 0 1px color-mix(in srgb, currentColor 30%, transparent)" }} /> : null; })}</div> : null}
    </div>
  );
}
