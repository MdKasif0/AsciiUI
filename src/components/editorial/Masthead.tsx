import BlockBanner from "@/ascii/block-banner";
import { cn } from "@/lib/cn";

const COLS = 84; // "ASCIIUI": 7 letters × 10 cells + 6 gaps × 2, plus depth and padding

/**
 * The ASCIIUI logotype drawn with the Block-letter banner, scaled so all 84
 * cells always span the width of its column, from 375px screens up.
 * It is the logotype, not content: hidden from assistive tech and inert.
 */
export function Masthead({ className, backdrop = true, max = 40 }: { className?: string; backdrop?: boolean; max?: number }) {
  return (
    <div aria-hidden="true" inert className={cn("w-full", className)} style={{ containerType: "inline-size" }}>
      <div style={{ fontSize: `min(${max}px, calc(100cqw / ${COLS * 0.6}))` }}>
        <BlockBanner text="ASCIIUI" backdrop={backdrop} className="py-1" />
      </div>
    </div>
  );
}
