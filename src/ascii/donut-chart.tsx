"use client";
// AsciiUI · Donut chart · https://asciiui.site/components/donut-chart
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties } from "react";

export type DonutSlice = { label: string; value: number };

export type DonutChartProps = {
  /** The parts. Zeros and negative numbers are left out; past the first four largest, the rest are added up as "Other". */
  data?: DonutSlice[];
  title?: string;
  /** Words under the total in the middle. */
  unit?: string;
  /** Put before and after each number: "$", " GB". */
  prefix?: string;
  suffix?: string;
  /** What the parts past the fourth are called together. */
  other?: string;
  /** The part to read alone, counting from 0, if you choose it yourself. null is the whole. */
  active?: number | null;
  /** Rows the ring is tall, from 11 to 25. */
  size?: number;
  /** Width in characters, or "auto" to fill the container, up to 84. Where the key doesn't fit beside the ring, it goes under it. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: one for each part, in order. */
  palette?: string[];
  /** How fast the ring is drawn when it first shows: 2 is twice as fast. */
  speed?: number;
  /** Draw it at once. */
  paused?: boolean;
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
// Frames: half strength as one layer, and clipped to the row, so strokes that overlap where they join never show as darker dots.
const LINE: CSSProperties = { color: "var(--ascii-line, currentColor)", opacity: "var(--ascii-line, 0.5)" as unknown as number, display: "inline-block", height: "1em", overflowX: "visible", overflowY: "clip", verticalAlign: "top" };
const FAINT: CSSProperties = { color: "color-mix(in srgb, currentColor 26%, transparent)" };
const HIDE: CSSProperties = { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" };
// Half blocks, cut to exactly one row and joined sideways, so the ring has no seams.
const BLOCK: CSSProperties = { display: "inline-block", height: "1em", verticalAlign: "top", clipPath: "inset(-0.4px -1px)", textShadow: "0.4px 0 currentColor, -0.4px 0 currentColor" };
const INKS = ["var(--ascii-1, #2F81F7)", "var(--ascii-3, #BF8700)", "var(--ascii-4, #C2489B)", "var(--ascii-2, #2DA44E)", "#8C8C8C"];
// Original digits, 3 by 5 pixels, two pixels to a character.
const DIGITS: Record<string, string> = { "0": "### #.# #.# #.# ###", "1": ".#. ##. .#. .#. ###", "2": "### ..# ### #.. ###", "3": "### ..# .## ..# ###", "4": "#.# #.# ### ..# ..#", "5": "### #.. ### ..# ###", "6": "### #.. ### #.# ###", "7": "### ..# ..# .#. .#.", "8": "### #.# ### #.# ###", "9": "### #.# ### ..# ###", ".": ". . . . #", "%": "#.# ..# .#. #.. #.#", k: "#.. #.# ##. #.# #.#", M: "#.# ### ### #.# #.#" };

/** A whole from its parts: a ring in half blocks, the total in its middle and a key with every number. Point at a part, or step through the key, to read it alone. */
export default function DonutChart({ data = [], title = "Share of the total", unit = "total", prefix = "", suffix = "", other = "Other", active, size = 17, width = "auto", palette, speed = 1, paused = false, color, className }: DonutChartProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), ring = useRef<HTMLPreElement>(null);
  const [autoCols, setAutoCols] = useState(60), [held, setOver] = useState<number | null>(null), [drawn, setDrawn] = useState(1);
  const over = active === undefined ? held : active;
  const W = Math.min(84, width === "auto" ? autoCols : Math.max(24, Math.round(width)));

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(24, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  // The four largest keep their own colour, in the order you gave; the rest are one part.
  const real = data.filter((d) => Number.isFinite(d.value) && d.value > 0), big = real.length > 5 ? [...real].sort((a, b) => b.value - a.value).slice(0, 4) : real, rest = real.filter((d) => !big.includes(d));
  const parts = [...real.filter((d) => big.includes(d)), ...(rest.length ? [{ label: `${other} (${rest.length})`, value: rest.reduce((a, d) => a + d.value, 0) }] : [])], total = parts.reduce((a, d) => a + d.value, 0);
  const some = parts.length > 0;

  useEffect(() => {
    const el = box.current;
    if (!el || !some || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, p = 0, last = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const tick = (now: number) => {
        p = Math.min(1, p + (last ? (Math.min(now - last, 60) * speed) / 1100 : 0));
        last = now;
        setDrawn(p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.3 });
    io.observe(el);
    return () => { cancelAnimationFrame(raf); io.disconnect(); setDrawn(1); };
  }, [some, paused, speed]);

  // Half a character high and a whole one wide, a pixel is a little wider than tall: 0.6 by 0.5 of the font size.
  const R = Math.max(11, Math.min(25, Math.round(size))), C = Math.min(Math.round(R / 0.6) + 1, W), cy = R / 2, cx = (C * 0.6) / 2, r1 = Math.min(cx, cy) - 0.9, r0 = r1 * 0.66;
  const turns = parts.map((_, i) => parts.slice(0, i).reduce((a, d) => a + d.value, 0) / total), end = (i: number) => (i + 1 < parts.length ? turns[i + 1] : 1);
  /** Which part a point belongs to, -1 for none. The part pointed at stands out a little; a thin gap keeps the others apart. */
  const part = (x: number, y: number, whole = false) => {
    const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
    if (d < r0 - 0.2 || d > r1 + 0.8) return -1;
    const turn = (Math.atan2(dx, -dy) / (2 * Math.PI) + 1) % 1, i = parts.findIndex((_, k) => turn >= turns[k] && turn < end(k));
    if (i < 0 || whole) return i;
    const out = i === over ? 0.65 : 0, gap = parts.length > 1 ? 0.3 / (2 * Math.PI * d) : 0;
    if (d > r1 + out || d < r0 || turn > drawn || turn < turns[i] + gap || turn > end(i) - gap) return -1;
    return i;
  };
  const short = (v: number) => (v >= 999_500 ? `${+(v / 1e6).toFixed(1)}M` : v >= 9_950 ? `${Math.round(v / 1e3)}k` : `${+v.toFixed(v < 10 ? 1 : 0)}`), fmt = (v: number) => `${prefix}${v.toLocaleString("en-US", { maximumFractionDigits: 2 })}${suffix}`;
  // Shares to a whole percent that always add up to 100: the largest remainders are rounded up.
  const exact = parts.map((d) => (d.value / total) * 100), share = exact.map(Math.floor), spare = 100 - share.reduce((a, b) => a + b, 0);
  exact.map((e, i) => [e - share[i], i]).sort((a, b) => b[0] - a[0]).slice(0, some ? spare : 0).forEach(([, i]) => { share[i]++; });
  const pct = (i: number) => (share[i] < 1 ? "<1%" : `${share[i]}%`);

  const middle = over === null ? short(total * Math.min(1, drawn)) : pct(over).replace("<", ""), glyphs = [...middle].map((c) => (DIGITS[c] ?? "... ... ... ... ...").split(" "));
  const face = [0, 1, 2].map((r) => glyphs.map((g) => Array.from({ length: g[0].length }, (_, x) => { const a = g[2 * r][x] === "#", b = g[2 * r + 1]?.[x] === "#"; return a && b ? "█" : a ? "▀" : b ? "▄" : " "; }).join("")).join(" "));
  const hole = Math.max(4, Math.floor((r0 * 2) / 0.6) - 3), words = (over === null ? unit : parts[over]?.label ?? "").slice(0, hole);

  type Dot = { c: string; fg?: string; bg?: string };
  const rows = Array.from({ length: R }, (_, y) => {
    const line = Array.from({ length: C }, (_, x): Dot => {
      const px = (x + 0.5) * 0.6, a = part(px, y + 0.25), b = part(px, y + 0.75);
      if (!some) { const d = Math.hypot(px - cx, y + 0.5 - cy); return { c: d > r0 && d < r1 && (x + y) % 2 ? "·" : " ", fg: FAINT.color }; }
      if (a < 0 && b < 0) return { c: " " };
      if (a === b) return { c: "█", fg: INKS[a] };
      return a < 0 ? { c: "▄", fg: INKS[b] } : b < 0 ? { c: "▀", fg: INKS[a] } : { c: "▀", fg: INKS[a], bg: INKS[b] };
    });
    const put = (s: string, fg?: string) => [...s].forEach((c, i) => { const x = Math.floor((C - s.length) / 2) + i; if (c !== " ") line[x] = { c, fg }; });
    const m = Math.floor(R / 2) - 2;
    if (!some) { if (y === Math.floor(R / 2)) put("no data yet", DIM.color); }
    else if (y >= m && y < m + 3) put(face[y - m], over === null ? undefined : INKS[over]);
    else if (y === m + 4) put(words, DIM.color);
    return line.reduce<Dot[]>((out, d) => { const p = out.at(-1); if (p && p.fg === d.fg && p.bg === d.bg) p.c += d.c; else out.push({ ...d }); return out; }, []);
  });

  const beside = W >= C + 24, K = beside ? W - C - 3 : W, nums = parts.map((d) => fmt(d.value)), nw = Math.max(0, ...nums.map((s) => s.length)), lw = K - nw - 9, kw = beside ? Math.min(K, Math.max(...parts.map((d) => d.label.length), 8) + nw + 12) : K;
  const find = (e: { clientX: number; clientY: number }) => { const b = ring.current!.getBoundingClientRect(), em = parseFloat(getComputedStyle(ring.current!).fontSize); const i = part(((e.clientX - b.left) / b.width) * C * 0.6, (e.clientY - b.top) / em, true); setOver(i < 0 ? null : i); };
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} role="group" aria-label={title} className={className} style={{ position: "relative", minWidth: 0, width: width === "auto" ? "100%" : undefined, fontFamily: FONT, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <pre aria-hidden="true" style={{ ...PRE, paddingBlock: "4px 1em", fontWeight: 700 }}>{title.slice(0, W)}</pre>
      <div aria-hidden="true" style={{ display: "flex", flexDirection: beside ? "row" : "column", alignItems: "center", gap: beside ? "3ch" : "1em", width: beside ? undefined : `${W}ch` }}>
        <pre ref={ring} onPointerMove={some ? find : undefined} onPointerLeave={() => setOver(null)} style={{ ...PRE, width: `${C}ch` }}>
          {rows.map((r, y) => <span key={y}>{r.map((d, i) => <span key={i} style={{ color: d.fg, background: d.bg, ...(d.c.trim() && !/[·a-z]/i.test(d.c) ? BLOCK : null) }}>{d.c}</span>)}{y < R - 1 ? "\n" : ""}</span>)}
        </pre>
        <pre onPointerLeave={() => setOver(null)} style={{ ...PRE, paddingBottom: 4 }}>
          {parts.map((d, i) => {
            const name = d.label.length > lw ? d.label.slice(0, lw - 1) + "…" : d.label, w = kw - nw - 9;
            return (
              <span key={i} onPointerEnter={() => setOver(i)} style={{ opacity: over === null || over === i ? 1 : 0.5 }}>
                <span style={{ color: INKS[i], textShadow: "0.4px 0 currentColor, -0.4px 0 currentColor" }}>██</span>{"  "}<span style={over === i ? { fontWeight: 700 } : undefined}>{name.padEnd(Math.max(name.length, w))}</span><span style={DIM}>{nums[i].padStart(nw)}</span>{pct(i).padStart(5)}{i < parts.length - 1 ? "\n" : ""}
                {i < parts.length - 1 ? <><span style={LINE}>{"─".repeat(kw)}</span>{"\n"}</> : null}
              </span>
            );
          })}
        </pre>
      </div>
      <div style={HIDE}><table><caption>{title}</caption><thead><tr><th scope="col">Part</th><th scope="col">Value</th><th scope="col">Share</th></tr></thead><tbody>{parts.map((d, i) => <tr key={i}><th scope="row">{d.label}</th><td>{fmt(d.value)}</td><td>{pct(i)}</td></tr>)}{some ? <tr><th scope="row">Total</th><td>{fmt(total)}</td><td>100%</td></tr> : <tr><td colSpan={3}>No data yet</td></tr>}</tbody></table></div>
    </div>
  );
}
