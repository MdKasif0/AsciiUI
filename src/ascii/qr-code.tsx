"use client";
// AsciiUI · QR code · https://asciiui.site/components/qr-code
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

export type QrCodeProps = {
  /** What it opens or says: usually a link. Up to about 120 to 270 characters, depending on level. */
  value?: string;
  /** How much damage it survives: "L" 7%, "M" 15%, "Q" 25%, "H" 30%. Higher means more squares. */
  level?: "L" | "M" | "Q" | "H";
  /** Printed under the code: where it goes, so people can decide to scan. */
  caption?: string;
  /** Makes the caption a link, for visitors already on the device. */
  href?: string;
  /** The four corners around the code, which breathe in and out. */
  corners?: boolean;
  /** Which squares are printed: "auto" prints the light ones in light text and the dark ones in dark text, so it scans either way. */
  print?: "auto" | "light" | "dark";
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 is the corners. */
  palette?: string[];
  /** Speed of the drawing and the corners: 2 is twice as fast. */
  speed?: number;
  /** Hold still, fully drawn. */
  paused?: boolean;
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
const HOT: CSSProperties = { color: "var(--ascii-1, #2F81F7)" };

// The QR standard (ISO/IEC 18004), versions 1 to 10: error-correction words per block, and blocks, for each level.
const WORDS = { L: [7, 10, 15, 20, 26, 18, 20, 24, 30, 18], M: [10, 16, 26, 18, 24, 16, 18, 22, 22, 26], Q: [13, 22, 18, 26, 18, 24, 18, 22, 20, 24], H: [17, 28, 22, 16, 22, 28, 26, 26, 24, 28] };
const BLOCKS = { L: [1, 1, 1, 1, 1, 2, 2, 2, 2, 4], M: [1, 1, 1, 2, 2, 4, 4, 4, 5, 5], Q: [1, 1, 2, 2, 4, 4, 6, 6, 8, 8], H: [1, 1, 2, 4, 4, 4, 5, 6, 8, 8] };
const LEVEL_BITS = { L: 1, M: 0, Q: 3, H: 2 };
const MASKS: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0, (_, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];
/** Data modules in a version: everything but the finder, timing, alignment, format and version patterns. */
const capacity = (v: number) => { let n = (16 * v + 128) * v + 64; if (v > 1) { const a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; if (v > 6) n -= 36; } return n; };
const times = (x: number, y: number) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; };
/** Reed–Solomon error-correction words for one block. */
function correction(data: number[], n: number) {
  const div = Array(n).fill(0);
  div[n - 1] = 1;
  for (let i = 0, root = 1; i < n; i++, root = times(root, 2)) for (let j = 0; j < n; j++) { div[j] = times(div[j], root); if (j + 1 < n) div[j] ^= div[j + 1]; }
  const out: number[] = Array(n).fill(0);
  for (const b of data) { const f = b ^ out.shift()!; out.push(0); div.forEach((d, i) => { out[i] ^= times(d, f); }); }
  return out;
}

/** The code as rows of squares, true for dark; null when the text is too long for version 10. */
function encode(text: string, level: "L" | "M" | "Q" | "H"): boolean[][] | null {
  const bytes = [...new TextEncoder().encode(text)];
  let v = 1;
  const room = (k: number) => Math.floor(capacity(k) / 8) - WORDS[level][k - 1] * BLOCKS[level][k - 1];
  while (v <= 10 && 4 + (v < 10 ? 8 : 16) + bytes.length * 8 > room(v) * 8) v++;
  if (v > 10) return null;
  // The bytes, with their mode and length in front and padding behind.
  const bits: number[] = [], add = (val: number, n: number) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
  add(4, 4); add(bytes.length, v < 10 ? 8 : 16); bytes.forEach((b) => add(b, 8));
  add(0, Math.min(4, room(v) * 8 - bits.length)); add(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < room(v) * 8; pad ^= 0xec ^ 0x11) add(pad, 8);
  const words = Array.from({ length: bits.length / 8 }, (_, i) => bits.slice(i * 8, i * 8 + 8).reduce((a, b) => (a << 1) | b, 0));
  // Split into blocks, correct each, and interleave.
  const nb = BLOCKS[level][v - 1], ec = WORDS[level][v - 1], total = Math.floor(capacity(v) / 8), short = nb - (total % nb), size = Math.floor(total / nb) - ec;
  const blocks: { d: number[]; e: number[] }[] = [];
  for (let i = 0, k = 0; i < nb; i++) { const d = words.slice(k, (k += size + (i < short ? 0 : 1))); blocks.push({ d, e: correction(d, ec) }); }
  const stream: number[] = [];
  for (let i = 0; i <= size; i++) blocks.forEach((b) => { if (i < b.d.length) stream.push(b.d[i]); });
  for (let i = 0; i < ec; i++) blocks.forEach((b) => stream.push(b.e[i]));

  const n = v * 4 + 17, grid: boolean[][] = Array.from({ length: n }, () => Array(n).fill(false)), fixed = grid.map((r) => r.map(() => false));
  const set = (x: number, y: number, dark: boolean) => { if (x >= 0 && y >= 0 && x < n && y < n) { grid[y][x] = dark; fixed[y][x] = true; } };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)); set(cx + dx, cy + dy, d !== 2 && d !== 4); }
  const marks = v === 1 ? [] : v < 7 ? [6, n - 7] : [6, Math.floor((n - 1) / 4) * 2, n - 7];
  marks.forEach((y, i) => marks.forEach((x, j) => {
    if ((i === 0 && j === 0) || (i === 0 && j === marks.length - 1) || (i === marks.length - 1 && j === 0)) return;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }));
  if (v >= 7) {
    let rem = v;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const info = (v << 12) | rem;
    for (let i = 0; i < 18; i++) { const bit = ((info >>> i) & 1) === 1, a = n - 11 + (i % 3), b = Math.floor(i / 3); set(a, b, bit); set(b, a, bit); }
  }
  const format = (mask: number) => {
    const data = (LEVEL_BITS[level] << 3) | mask;
    let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const info = ((data << 10) | rem) ^ 0x5412, bit = (i: number) => ((info >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(n - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, n - 15 + i, bit(i));
    set(8, n - 8, true);
  };
  format(0);
  let k = 0;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let s = 0; s < n; s++) for (let j = 0; j < 2; j++) {
      const x = right - j, y = ((right + 1) & 2) === 0 ? n - 1 - s : s;
      if (!fixed[y][x] && k < stream.length * 8) { grid[y][x] = ((stream[k >>> 3] >>> (7 - (k & 7))) & 1) === 1; k++; }
    }
  }
  // Try the eight masks and keep the one that looks least like a pattern.
  const flip = (m: number) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fixed[y][x] && MASKS[m](x, y)) grid[y][x] = !grid[y][x]; };
  const cost = () => {
    let c = 0, dark = 0;
    for (const at of [(a: number, b: number) => grid[a][b], (a: number, b: number) => grid[b][a]]) for (let a = 0; a < n; a++) {
      let line = "", run = 1;
      for (let b = 0; b < n; b++) { line += at(a, b) ? 1 : 0; if (b && at(a, b) === at(a, b - 1)) { run++; if (run === 5) c += 3; else if (run > 5) c++; } else run = 1; }
      c += 40 * (line.match(/(?=10111010000|00001011101)/g)?.length ?? 0);
    }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (grid[y][x]) dark++; if (x && y && grid[y][x] === grid[y - 1][x] && grid[y][x] === grid[y][x - 1] && grid[y][x] === grid[y - 1][x - 1]) c += 3; }
    return c + Math.floor(Math.abs((dark * 100) / (n * n) - 50) / 5) * 10;
  };
  let best = 0, least = Infinity;
  for (let m = 0; m < 8; m++) { flip(m); format(m); const c = cost(); if (c < least) { least = c; best = m; } flip(m); }
  flip(best); format(best);
  return grid;
}
const hash = (a: number, b: number) => { let h = Math.imul(a + 3, 0x9e3779b1) ^ Math.imul(b + 11, 0x85ebca6b); h ^= h >>> 15; return ((Math.imul(h, 0x2c1b3c6d) ^ (h >>> 12)) >>> 0) / 4294967296; };

/** A real, scannable QR code in half blocks. Works out its own squares, in the browser or on the server, and sends nothing anywhere. */
export default function QrCode({ value = "", level = "M", caption, href, corners = true, print = "auto", palette, speed = 1, paused = false, color, className }: QrCodeProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null);
  const grid = useMemo(() => (value ? encode(value, level) : null), [value, level]);
  const [look, setLook] = useState({ light: true, squash: 0.8333 });
  const [t, setT] = useState<number | null>(null);
  const QUIET = 4;

  // Light text prints the light squares, dark text the dark ones. And a character is wider than half its height: squeeze to square.
  useEffect(() => {
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const read = () => {
      const x = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      if (!x) return;
      x.fillStyle = getComputedStyle(el).color;
      x.fillRect(0, 0, 1, 1);
      const [r, g, b] = x.getImageData(0, 0, 1, 1).data, light = 0.2126 * r + 0.7152 * g + 0.0722 * b > 127;
      const em = parseFloat(getComputedStyle(p).fontSize), ch = p.getBoundingClientRect().width / 10, squash = ch > 0 ? Math.round((em / 2 / ch) * 1000) / 1000 : 0.8333;
      setLook((l) => (l.light === light && l.squash === squash ? l : { light, squash }));
    };
    const id = requestAnimationFrame(read);
    // Read again when the page changes theme, and once any colour transition has finished.
    const scheme = matchMedia("(prefers-color-scheme: dark)"), theme = new MutationObserver(read);
    const ended = (e: TransitionEvent) => { if (e.propertyName === "color") read(); };
    scheme.addEventListener("change", read);
    document.addEventListener("transitionend", ended);
    for (const root of [document.documentElement, document.body]) theme.observe(root, { attributes: true });
    return () => { cancelAnimationFrame(id); scheme.removeEventListener("change", read); document.removeEventListener("transitionend", ended); theme.disconnect(); };
  }, [color]);

  const has = !!grid;
  useEffect(() => {
    const el = box.current;
    if (!el || !has || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, last = 0, seen = false;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!seen) { last = 0; return; }
      if (last && now - last < 38) return;
      const dt = last ? Math.min(now - last, 100) * speed : 0;
      last = now;
      setT((v) => (v ?? 0) + dt);
    };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; });
    io.observe(el);
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [has, paused, speed, value]);

  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));
  const shell: CSSProperties = { position: "relative", display: "inline-block", color: color ?? "var(--ascii-fg, currentColor)", ...vars };
  const measure = <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>;
  if (!grid) {
    return <div ref={box} className={className} style={shell}>{measure}<pre role="img" aria-label={value ? "This text is too long for a QR code" : "No QR code yet"} style={{ ...PRE, ...DIM, paddingBlock: 4 }}><span aria-hidden="true">{`┏╸      ╺┓\n\n${value ? " too long " : " no value "}\n\n┗╸      ╺┛`}</span></pre></div>;
  }

  const light = print === "auto" ? look.light : print === "light", n = grid.length, cols = n + QUIET * 2;
  // A wave from the top left turns noise into the code; after that it never changes, so it can always be scanned.
  const on = (x: number, y: number) => {
    const inside = x >= 0 && y >= 0 && x < n && y < n, dark = inside && grid[y][x];
    if (t !== null && inside) { const age = t - ((x + y) / (2 * n)) * 900 - hash(x, y) * 220; if (age < 0) return hash(x + Math.floor(t / 90) * 7, y) > 0.72; }
    return dark !== light;
  };
  const art = Array.from({ length: Math.ceil(cols / 2) }, (_, r) => Array.from({ length: cols }, (_, c) => {
    const a = on(c - QUIET, 2 * r - QUIET), b = 2 * r + 1 < cols && on(c - QUIET, 2 * r + 1 - QUIET);
    return a && b ? "█" : a ? "▀" : b ? "▄" : " ";
  }).join("")).join("\n");
  const breathe = corners && t !== null && Math.floor(t / 700) % 2 === 1 ? 1 : 0, rows = Math.ceil(cols / 2);
  const arm = (flipX: boolean, flipY: boolean) => {
    const c = flipY ? (flipX ? "┛" : "┗") : flipX ? "┓" : "┏", o = `${(1 - breathe) * 0.45}em`;
    const bar = "━━━", text = flipY ? (flipX ? `   ┃\n${bar}${c}` : `┃\n${c}${bar}`) : flipX ? `${bar}${c}\n   ┃` : `${c}${bar}\n┃`;
    return <pre key={c} aria-hidden="true" style={{ ...PRE, ...HOT, position: "absolute", [flipX ? "right" : "left"]: o, [flipY ? "bottom" : "top"]: o }}>{text}</pre>;
  };
  return (
    <div ref={box} className={className} style={shell}>
      {measure}
      <div role="img" aria-label={`QR code for ${caption ?? value}`} style={{ position: "relative", padding: corners ? "1.5em" : 0, width: "fit-content" }}>
        {corners ? [arm(false, false), arm(true, false), arm(false, true), arm(true, true)] : null}
        <div style={{ width: `${cols * look.squash}ch`, fontFamily: FONT, height: `${rows}em`, overflow: "hidden" }}>
          <pre aria-hidden="true" style={{ ...PRE, transform: `scaleX(${look.squash})`, transformOrigin: "0 0", WebkitTextStroke: "0.5px currentColor", textShadow: "0.4px 0 currentColor, -0.4px 0 currentColor" }}>{art}</pre>
        </div>
      </div>
      {caption ? <p style={{ ...PRE, whiteSpace: "normal", textAlign: "center", paddingBlock: "0.5em 4px", lineHeight: 1.25, overflowWrap: "anywhere" }}>{href ? <a href={href} style={{ color: "inherit", textUnderlineOffset: "0.2em" }}>{caption}</a> : caption}</p> : null}
    </div>
  );
}
