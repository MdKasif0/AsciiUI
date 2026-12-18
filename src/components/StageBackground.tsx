"use client";

import type { CSSProperties } from "react";
import { buttonClasses, segment } from "@/components/ui/Button";

/**
 * The backgrounds a detail page's stage can show, to check a piece on the page it will live on. These are the
 * art's surroundings, not interface colours: the white and the checks stand in for a visitor's own page.
 */
export const BACKGROUNDS = [["black", "Black"], ["white", "White"], ["checker", "Checkerboard"]] as const;
export type StageBg = (typeof BACKGROUNDS)[number][0];

/** Dark ink for art on the light backgrounds (#1C1B19 on white is 17:1). */
export const PAPER_INK = "#1C1B19";

export function stageStyle(bg: StageBg): CSSProperties {
  if (bg === "white") return { backgroundColor: "#FFFFFF", color: PAPER_INK };
  // A colour under the checks too, so the engine (which reads the background colour) knows the page is light.
  if (bg === "checker") return { backgroundColor: "#FFFFFF", backgroundImage: "repeating-conic-gradient(#E4E2DD 0 25%, #FFFFFF 0 50%)", backgroundSize: "16px 16px", color: PAPER_INK };
  return {};
}

export function BackgroundSwitch({ value, onChange, className }: { value: StageBg; onChange: (bg: StageBg) => void; className?: string }) {
  return (
    <div role="group" aria-label="Stage background" className={className ?? "flex"}>
      {BACKGROUNDS.map(([id, label]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)} className={buttonClasses({ variant: "quiet", active: value === id, className: `${segment} h-[28px] px-1 text-[13px]` })}>
          {label}
        </button>
      ))}
    </div>
  );
}
