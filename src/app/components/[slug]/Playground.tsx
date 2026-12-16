"use client";

import { useRef, useState } from "react";
import { ArtPreview } from "@/components/library/ArtPreview";
import { CopyButton } from "@/components/CopyButton";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

const SPEEDS = [0.5, 1, 2] as const;
const SWATCHES = [
  { name: "Paper", value: "#EDEDE8" },
  { name: "Amber", value: "#FFB000" },
  { name: "Sage", value: "#9DB89A" },
  { name: "Steel", value: "#8FA8C8" },
] as const;

/** Stacked text layers (one per opacity level) merged back into one grid of characters. Hidden layers are skipped. */
function mergeLayers(layers: Element[]) {
  const grids = layers.filter((l) => getComputedStyle(l).opacity !== "0").map((l) => (l.textContent ?? "").split("\n"));
  const rows = Math.max(0, ...grids.map((g) => g.length));
  return Array.from({ length: rows }, (_, y) => {
    const width = Math.max(0, ...grids.map((g) => g[y]?.length ?? 0));
    let line = "";
    for (let x = 0; x < width; x++) line += grids.map((g) => g[y]?.[x]).findLast((c) => c && c !== " ") ?? " ";
    return line.trimEnd();
  }).join("\n");
}

/** The art on screen: <pre> blocks and drawn buttons, minus overlay copies (e.g. glitch ghosts). */
function frameText(root: HTMLElement | null) {
  if (!root) return "";
  const nodes = [...root.querySelectorAll<HTMLElement>("pre, button")].filter(
    (el) => getComputedStyle(el).position !== "absolute" && !el.parentElement?.closest("pre, button"),
  );
  return nodes
    .map((el) => {
      const grid = el.querySelector("[data-layer]")?.parentElement;
      return grid ? mergeLayers([...grid.children]) : (el.textContent ?? "");
    })
    .join("\n\n");
}

type PlaygroundProps = { slug: string; name: string; animated: boolean; className?: string };

/** Large live preview with play/pause, speed, colour and "Copy as text". */
export function Playground({ slug, name, animated, className }: PlaygroundProps) {
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [color, setColor] = useState<string>(SWATCHES[0].value);
  const art = useRef<HTMLDivElement>(null);

  return (
    <section aria-label={`${name} preview`} className={cn("border border-border bg-surface", className)}>
      <ArtPreview
        slug={slug}
        artRef={art}
        maxFont={28}
        speed={speed}
        paused={paused}
        color={color}
        className="h-[clamp(240px,52vh,480px)] border-b border-border bg-bg p-3"
      />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 p-2">
        {animated && (
          <>
            <Button size="sm" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play animation" : "Pause animation"} className="w-[96px]">
              {paused ? "▶ Play" : "❚❚ Pause"}
            </Button>
            <div role="group" aria-label="Speed" className="flex">
              {SPEEDS.map((s) => (
                <Button key={s} size="sm" active={speed === s} aria-pressed={speed === s} onClick={() => setSpeed(s)} className="-ml-px first:ml-0">
                  {s}x
                </Button>
              ))}
            </div>
          </>
        )}
        <div role="group" aria-label="Colour" className="flex items-center gap-1">
          {SWATCHES.map((s) => (
            <button
              key={s.value}
              type="button"
              title={s.name}
              aria-label={s.name}
              aria-pressed={color === s.value}
              onClick={() => setColor(s.value)}
              className={cn("grid size-4 place-items-center border transition-colors duration-150", color === s.value ? "border-accent" : "border-border hover:border-text active:bg-surface")}
            >
              <span className="block size-2" style={{ background: s.value }} />
            </button>
          ))}
        </div>
        <CopyButton size="sm" className="sm:ml-auto" getText={() => frameText(art.current)} label="Copy as text" announce="Current frame copied as text" dialogTitle={`${name} as text`} />
      </div>
    </section>
  );
}
