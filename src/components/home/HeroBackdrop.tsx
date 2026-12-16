"use client";

import RippleField from "@/ascii/ripple-field";
import { useAnimationSlot } from "@/lib/animation-budget";

const COLS = 96;
const ROWS = 30;

/**
 * The ripple field behind the hero, scaled to cover the box (like
 * background-size: cover) and kept faint. Decorative: hidden from
 * assistive tech and clicks.
 */
export function HeroBackdrop() {
  const [slotRef, running] = useAnimationSlot<HTMLDivElement>(true);
  return (
    <div ref={slotRef} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.06]" style={{ containerType: "size" }}>
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-text"
        style={{ fontSize: `max(calc(100cqw / ${COLS * 0.6}), calc(100cqh / ${ROWS}))` }}
      >
        <RippleField cols={COLS} rows={ROWS} paused={!running} />
      </div>
    </div>
  );
}
