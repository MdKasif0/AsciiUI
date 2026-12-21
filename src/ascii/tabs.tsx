"use client";
// AsciiUI · Tabs · https://asciiui.site/components/tabs
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";

export type TabItem = {
  label: string;
  /** What the tab shows. Plain text keeps its line breaks; anything else is drawn as you give it. */
  content: ReactNode;
  /** A small count or word beside the label. */
  badge?: string | number;
  disabled?: boolean;
};

export type TabsProps = {
  items?: TabItem[];
  /** The open tab at first, counting from 0. */
  defaultIndex?: number;
  /** The open tab, if you keep it yourself. */
  index?: number;
  onIndexChange?: (index: number) => void;
  /** Rows to keep for the panel, so the page doesn't jump between a short tab and a long one. */
  rows?: number;
  /** What the tabs are, for screen readers. */
  title?: string;
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 is the bar under the open tab. */
  palette?: string[];
  /** Speed of the bar and the panel: 2 is twice as fast. */
  speed?: number;
  /** Change tabs at once. */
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

/** Tabs over a ruled line. The heavy bar stretches to the tab you choose, front end first, and the panel is wiped in from that side. */
export default function Tabs({ items = [], defaultIndex = 0, index, onIndexChange, rows = 0, title = "Sections", width = "auto", palette, speed = 1, paused = false, color, className }: TabsProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), rail = useRef<HTMLDivElement>(null), panel = useRef<HTMLDivElement>(null), was = useRef(-1);
  const id = useId();
  const [autoCols, setAutoCols] = useState(52), [hid, setHid] = useState({ l: 0, r: 1 }), [own, setOwn] = useState(defaultIndex);
  const W = width === "auto" ? autoCols : Math.max(20, Math.round(width)), at = Math.max(0, Math.min(items.length - 1, index ?? own));

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(20, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  // Each tab: two spaces, its label, its badge, two spaces.
  const size = items.map((it) => it.label.length + (it.badge !== undefined ? String(it.badge).length + 1 : 0) + 4), from = size.map((_, i) => size.slice(0, i).reduce((a, b) => a + b, 1)), full = Math.max(W, (from.at(-1) ?? 0) + (size.at(-1) ?? 0) + 1);
  const l1 = (from[at] ?? 1) + 1, r1 = l1 + (size[at] ?? 2) - 2, [bar, setBar] = useState({ l: l1, r: r1 }), there = bar.l === l1 && bar.r === r1;

  useEffect(() => {
    if (there) return;
    const still = paused || matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, last = 0;
    const tick = (now: number) => {
      const dt = still ? 1e6 : last ? Math.min(now - last, 60) * speed : 0;
      last = now;
      // The end in front runs ahead of the one behind, so the bar stretches on the way.
      setBar((b) => {
        const right = r1 > b.r || (r1 === b.r && l1 > b.l), go = (v: number, to: number, ms: number) => (Math.abs(to - v) < 0.4 ? to : v + (to - v) * Math.min(1, dt / ms));
        return { l: go(b.l, l1, right ? 110 : 45), r: go(b.r, r1, right ? 45 : 110) };
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [there, l1, r1, paused, speed]);

  useEffect(() => {
    const before = was.current, el = rail.current;
    was.current = at;
    if (el && el.scrollWidth > el.clientWidth) { const ch = el.scrollWidth / full; el.scrollTo({ left: ((l1 + r1) / 2) * ch - el.clientWidth / 2, behavior: before < 0 ? "instant" : "smooth" }); }
    if (before < 0 || before === at || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const a = panel.current?.animate([{ clipPath: at > before ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: 260 / Math.max(0.1, speed), easing: "steps(18, end)" });
    return () => a?.cancel();
  }, [at, paused, speed, full, l1, r1]);

  const choose = (i: number) => { if (items[i]?.disabled) return; setOwn(i); if (i !== at) onIndexChange?.(i); };
  const key = (e: KeyboardEvent) => {
    const open = items.flatMap((it, i) => (it.disabled ? [] : [i])), k = open.indexOf(at);
    const to = { ArrowLeft: open[(k - 1 + open.length) % open.length], ArrowRight: open[(k + 1) % open.length], Home: open[0], End: open.at(-1) }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    choose(to);
    rail.current?.querySelectorAll<HTMLElement>("[role=tab]")[to]?.focus({ preventScroll: true });
  };
  const l = Math.round(bar.l), r = Math.round(bar.r);
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} className={className} style={{ position: "relative", minWidth: 0, width: width === "auto" ? "100%" : `${W}ch`, fontFamily: FONT, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      {/* Tabs out of view fade at that edge, so it is plain there are more. */}
      <div ref={rail} onScroll={(e) => { const el = e.currentTarget, l = el.scrollLeft > 2 ? 1 : 0, r = el.scrollLeft + el.clientWidth < el.scrollWidth - 2 ? 1 : 0; setHid((h) => (h.l === l && h.r === r ? h : { l, r })); }} style={{ ...(full > W ? { maskImage: `linear-gradient(to right, ${hid.l ? "transparent" : "#000"}, #000 4ch, #000 calc(100% - 4ch), ${hid.r ? "transparent" : "#000"})` } : null), overflowX: "auto", overflowY: "hidden", scrollbarWidth: "none", position: "relative" }}>
        <pre role="tablist" aria-label={title} onKeyDown={key} style={{ ...PRE, paddingTop: 4 }}>
          {" "}
          {items.map((it, i) => (
            <button key={i} type="button" role="tab" id={`${id}-t${i}`} aria-selected={i === at} aria-controls={`${id}-p${i}`} aria-disabled={it.disabled || undefined} tabIndex={i === at ? 0 : -1} onClick={() => choose(i)}
              style={{ ...BUTTON, outlineOffset: -2, paddingBlock: "0.5em", ...(i === at ? { fontWeight: 700 } : DIM), ...(it.disabled ? { opacity: 0.45, cursor: "not-allowed" } : null) }}>
              {"  "}{it.label}{it.badge !== undefined ? <span style={i === at ? HOT : undefined}>{` ${it.badge}`}</span> : null}{"  "}
            </button>
          ))}
          <span aria-hidden="true">{"\n"}<span style={LINE}>{"─".repeat(Math.max(0, l))}</span><span style={HOT}>{"━".repeat(Math.max(1, r - l))}</span><span style={LINE}>{"─".repeat(Math.max(0, full - r))}</span></span>
        </pre>
      </div>
      <div ref={panel} style={{ minHeight: rows ? `${rows}em` : undefined }}>
        {items.map((it, i) => (
          <div key={i} role="tabpanel" id={`${id}-p${i}`} aria-labelledby={`${id}-t${i}`} hidden={i !== at} tabIndex={0} style={{ padding: "1em 2ch 4px 3ch", boxSizing: "border-box", outlineOffset: -2 }}>
            {typeof it.content === "string" ? <pre style={{ ...PRE, whiteSpace: "pre-wrap", lineHeight: 1.5, overflowWrap: "anywhere" }}>{it.content}</pre> : it.content}
          </div>
        ))}
        {items.length ? null : <pre style={{ ...PRE, ...DIM, padding: "1em 2ch 4px 3ch" }}>Nothing here yet</pre>}
      </div>
    </div>
  );
}
