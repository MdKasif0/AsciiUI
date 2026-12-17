"use client";

import { useEffect, useRef, type CSSProperties } from "react";

/**
 * The search dialog's opening: a draughtsman's blueprint of the panel, drawn in about 0.6 s and then cleared away.
 * A dotted construction frame with corner handles and guide lines, a dot grid, a scatter of glyphs, and a dotted box
 * with its measured size around each part of the panel. Every step is under 200 ms; the input works from the first
 * frame. Decorative only: inert and hidden from screen readers. Not rendered under reduced motion (the caller checks).
 */
export type Box = { x: number; y: number; w: number; h: number };

/** How long the whole sequence lasts, so the caller can remove it. */
export const BLUEPRINT_MS = 620;

const GLYPHS = "·.:+·×";
/** A fixed scatter (no Math.random): the same pattern every time the panel opens. */
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const SCATTER = Array.from({ length: 44 }, (_, i) => ({
  x: hash(i) * 100,
  y: hash(i + 99) * 100,
  ch: GLYPHS[Math.floor(hash(i + 7) * GLYPHS.length)],
  delay: Math.round(hash(i + 51) * 300),
}));

const size = (b: { w: number; h: number }) => `${Math.round(b.w)} × ${Math.round(b.h)}`;

/** margin: room to the right of the panel. The callouts need about 90 px; with less (phones) only the boxes are drawn. */
export function SearchBlueprint({ frame, boxes, margin }: { frame: { w: number; h: number }; boxes: Box[]; margin: number }) {
  const labels = useRef<(HTMLSpanElement | null)[]>([]);
  const clock = useRef<HTMLSpanElement>(null);

  // The measurements count in like a readout: digits scramble and settle left to right; the clock runs, then stops.
  useEffect(() => {
    const finals = [size(frame), ...boxes.map(size)];
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = now - start;
      finals.forEach((text, i) => {
        const el = labels.current[i];
        if (!el) return;
        const settled = Math.floor((t - 60 - i * 30) / 28);
        el.textContent = [...text].map((c, k) => (k < settled || !/\d/.test(c) ? c : String(Math.floor(hash(k * 13 + i * 7 + Math.floor(t / 40)) * 10)))).join("");
      });
      if (clock.current) clock.current.textContent = `t+${(Math.min(t, 440) / 1000).toFixed(3)}`;
      if (t < 460) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [frame, boxes]);

  const at = (b: Box, i: number): CSSProperties => ({ left: b.x, top: b.y, width: b.w, height: b.h, ["--i" as string]: i });

  return (
    <div className="bp" aria-hidden="true" inert>
      <div className="bp-grid" />
      <div className="bp-scatter">
        {SCATTER.map((g, i) => (
          <span key={i} style={{ left: `${g.x}%`, top: `${g.y}%`, animationDelay: `${g.delay}ms` }}>{g.ch}</span>
        ))}
      </div>
      <div className="bp-frame">
        <i className="bp-guide" data-at="top" />
        <i className="bp-guide" data-at="bottom" />
        <i className="bp-guide" data-at="left" />
        <i className="bp-guide" data-at="right" />
        {(["tl", "tr", "bl", "br"] as const).map((c) => <b key={c} className="bp-handle" data-at={c} />)}
        <span className="bp-label" data-at="frame">
          <span ref={(e) => { labels.current[0] = e; }}>{size(frame)}</span>
          <span ref={clock} className="bp-clock">t+0.000</span>
        </span>
      </div>
      {boxes.map((b, i) => (
        <div key={`box-${i}`} className="bp-box" style={at(b, i)}>
          {(["tl", "tr", "bl", "br"] as const).map((c) => <b key={c} className="bp-handle" data-at={c} />)}
        </div>
      ))}
      {/* Measurements in the margin, like callouts on a drawing: a dotted leader from each box to its size. */}
      {margin >= 90 && boxes.map((b, i) => (
        <div key={`callout-${i}`} className="bp-callout" style={{ left: b.x + b.w, top: b.y + b.h / 2, width: frame.w + 20 - (b.x + b.w), ["--i" as string]: i }}>
          <span className="bp-label" ref={(e) => { labels.current[i + 1] = e; }}>{size(b)}</span>
        </div>
      ))}
    </div>
  );
}
