"use client";
// AsciiUI · Text effects · https://asciiui.site/animations/text-effect
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, type CSSProperties, type ElementType } from "react";

export const meta = {
  slug: "text-effect",
  name: "Text effects",
  job: "Interaction and states",
  use: "Headlines and links that decode",
  description: "Real text that decodes from scrambling glyphs as it scrolls into view, glitches on hover, or types itself out. The words stay in the page for search engines, screen readers and copy and paste, and the layout never shifts.",
  tags: ["text", "headline", "link", "hover", "scroll"],
  aspect: "16 / 9",
  defaultPreset: "mono",
  posterT: 0.9,
  layers: ["Text"],
} as const;

export type TextEffectProps = {
  text?: string;
  /** decode: glyphs settle left to right. glitch: a short scramble, for links and buttons. type: a typewriter with a cursor. */
  effect?: "decode" | "glitch" | "type";
  /** view: the first time it scrolls into view. hover: on pointer hover and keyboard focus. load: straight away. */
  trigger?: "view" | "hover" | "load";
  /** The element to render. With href it is a link. */
  as?: "h1" | "h2" | "h3" | "p" | "span" | "a" | "button";
  href?: string;
  /** Seconds the whole effect takes (type: per character is duration / length). */
  duration?: number;
  /** Seconds to wait first. */
  delay?: number;
  /** The glyphs it scrambles through: a preset or your own string. */
  glyphs?: "symbols" | "blocks" | "binary" | "letters" | (string & {});
  /** Colour of the glyphs that have not settled yet (default: the text colour, dimmed). */
  scrambleColor?: string;
  onDone?: () => void;
  className?: string;
  style?: CSSProperties;
  /** Shared with the canvas pieces; speed scales the duration, paused holds it. */
  speed?: number;
  paused?: boolean;
  /** With paused: show the moment this many seconds in, for a still. */
  seek?: number;
};

export const defaults = { text: "Built from characters, not pixels.", effect: "decode", trigger: "view", as: "h2", duration: 1.4, delay: 0.1, glyphs: "symbols" } as const;

const SETS: Record<string, string> = { symbols: "!<>-_\\/[]{}=+*^?#%&$@", blocks: "░▒▓█▌▐▀▄", binary: "01", letters: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz" };
/** A stable pseudo-random number from integers, so every run looks the same. */
const hash = (a: number, b: number) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); return ((h ^ (h >>> 12)) >>> 0) / 4294967296; };

export default function TextEffect(props: TextEffectProps) {
  const p = { ...defaults, ...props };
  const chars = useMemo(() => Array.from(p.text), [p.text]);
  const root = useRef<HTMLElement>(null), cells = useRef<(HTMLSpanElement | null)[]>([]), caret = useRef<HTMLSpanElement>(null);
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const set = SETS[latest.current.glyphs] ?? latest.current.glyphs ?? SETS.symbols;
    let raf = 0, start = -1, run = 0, done = false;
    const n = chars.length, o = () => latest.current;

    // Each character has its own settle time: left to right, with a little spread so it doesn't march.
    const settleAt = (i: number) => {
      const { effect, duration } = o();
      if (effect === "type") return (i / Math.max(1, n)) * duration;
      if (effect === "glitch") return 0.12 + (i / Math.max(1, n)) * duration * 0.55 + hash(i, run) * duration * 0.3;
      return (i / Math.max(1, n)) * duration * 0.65 + hash(i, 7) * duration * 0.35;
    };
    const paint = (t: number) => {
      const { effect, duration } = o();
      for (let i = 0; i < n; i++) {
        const c = cells.current[i];
        if (!c) continue;
        const at = settleAt(i), ch = chars[i];
        let show: string | null = null, mode = "settled";
        if (t < at && ch.trim()) {
          // Before settling: type hides it; decode shows it only once its neighbours are near; glitch scrambles in place.
          const near = effect === "decode" ? t > at - duration * 0.45 : true;
          if (effect === "type" || !near) { show = " "; mode = "hidden"; }
          else { show = set[Math.floor(hash(i, Math.floor(t * 22) + run * 97) * set.length)]; mode = "scramble"; }
        }
        if (c.dataset.mode !== mode) { c.dataset.mode = mode; (c.previousElementSibling as HTMLElement).style.visibility = mode === "settled" ? "visible" : "hidden"; }
        if (c.textContent !== (show ?? "")) c.textContent = show ?? "";
      }
      const cur = caret.current;
      if (cur) {
        // The type cursor sits just after the last typed character, blinks for a few seconds after, then goes.
        const typed = effect === "type" && t > -0.01 && t < duration + 3;
        cur.style.opacity = typed && (t < duration || Math.floor((t - duration) * 2) % 2 === 0) ? "1" : "0";
        if (typed) {
          let k = -1;
          for (let i = 0; i < n; i++) if (t >= settleAt(i)) k = i;
          const box = el.getBoundingClientRect(), ref = (k >= 0 ? cells.current[k] : cells.current[0])?.parentElement?.getBoundingClientRect();
          if (ref) { cur.style.left = `${(k >= 0 ? ref.right : ref.left) - box.left}px`; cur.style.top = `${ref.top - box.top + ref.height * 0.12}px`; cur.style.height = `${ref.height * 0.76}px`; }
        }
      }
      return t >= settleAt(n - 1) + 0.05 && (effect !== "type" || t >= duration + 3);
    };
    const tick = (now: number) => {
      if (o().paused) { start = -1; if (o().seek !== undefined) paint(o().seek! - o().delay); raf = requestAnimationFrame(tick); return; }
      if (start < 0) start = now;
      const t = ((now - start) / 1000) * (o().speed ?? 1) - o().delay;
      done = paint(t);
      if (done) { o().onDone?.(); raf = 0; return; }
      raf = requestAnimationFrame(tick);
    };
    const play = () => {
      if (raf) return;
      if (still) { paint(1e9); o().onDone?.(); return; }
      run++; start = -1; raf = requestAnimationFrame(tick);
    };
    const trig = o().trigger;
    // Before it plays, view and load start hidden (or scrambled); hover starts as plain text.
    const held = o().paused && o().seek !== undefined;
    paint(held ? o().seek! - o().delay : trig === "hover" || still ? 1e9 : -o().delay - 0.001);
    let io: IntersectionObserver | undefined;
    if (trig === "load") play();
    else if (trig === "view") { io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io?.disconnect(); play(); } }, { threshold: 0.4 }); io.observe(el); }
    else { el.addEventListener("pointerenter", play); el.addEventListener("focusin", play); }
    return () => { cancelAnimationFrame(raf); io?.disconnect(); el.removeEventListener("pointerenter", play); el.removeEventListener("focusin", play); };
  }, [chars, p.effect, p.trigger, p.glyphs, p.as, p.href]); // as and href swap the element, so listen on the new one

  const Tag = (p.href ? "a" : p.as) as ElementType;
  return (
    <>
    {/* Outside the element, so its text never joins the element's own. */}
    <style>{css}</style>
    <Tag ref={root} className={p.className} href={p.href} style={{ position: "relative", ...p.style, ["--scramble" as string]: p.scrambleColor ?? "currentColor" }}>
      {/* The real text, for screen readers, search and copying. */}
      <span style={srOnly}>{p.text}</span>
      <span aria-hidden>
        {chars.map((ch, i) => (
          // Each character keeps its real glyph's width (hidden while it scrambles) and the scramble draws on top, so nothing reflows.
          <span key={i} style={cellCss}>
            <span>{ch}</span>
            <span ref={(e) => { cells.current[i] = e; }} data-mode="settled" className="te-cell" />
          </span>
        ))}
        <span ref={caret} style={caretCss} />
      </span>
    </Tag>
    </>
  );
}

const srOnly: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0,0,0,0)", whiteSpace: "nowrap", border: 0 };
const cellCss: CSSProperties = { position: "relative", display: "inline" };
const caretCss: CSSProperties = { position: "absolute", left: 0, top: 0, width: "0.45em", height: "1em", marginLeft: "0.06em", background: "currentColor", opacity: 0, pointerEvents: "none" };
// A scrambling glyph is drawn dimmed, centred over its hidden real one.
const css = `.te-cell{position:absolute;left:0;right:0;top:0;text-align:center;white-space:pre;pointer-events:none}
.te-cell[data-mode=scramble]{color:var(--scramble);opacity:.6}`;
