"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { posterSrc } from "@/animations/catalog";
import { wholeCells } from "@/lib/whole-cells";
import { LiveAnimation } from "./LiveAnimation";

// "How it works" on the home page, done instead of described: pick one of nine real animations, see it drawn in its own
// source code (what gets copied), then running (what gets pasted). One choice drives all three columns.

export interface HowPiece { slug: string; name: string; use: string; lines: number; code: string }

const FRAME = "relative aspect-[4/5] overflow-hidden rounded-lg border border-line bg-stage";

function Step({ word, accent, text, children }: { word: string; accent?: boolean; text: string; children: ReactNode }) {
  return (
    <li className="flex min-w-0 flex-col max-md:first:col-span-2">
      <h3 className={`heading text-[44px] md:text-[clamp(46px,6vw,84px)] leading-[0.95] whitespace-nowrap ${accent ? "text-accent" : ""}`}>{word}</h3>
      <p className="mt-2 mb-3 max-w-[34ch] text-[14px] leading-[1.7] text-balance text-ink-2 md:mb-4 md:text-[15px] lg:text-[16px]">{text}</p>
      <div className="mt-auto">{children}</div>
    </li>
  );
}

export function HowItWorks({ pieces, components, animations }: { pieces: HowPiece[]; components: number; animations: number }) {
  const [slug, setSlug] = useState("pagoda-dusk"), piece = pieces.find((p) => p.slug === slug) ?? pieces[0];
  // The running piece is sized to whole cells and a little larger than its frame, so no black edge shows around it.
  const last = useRef<HTMLDivElement>(null), [fit, setFit] = useState<ReturnType<typeof wholeCells> | null>(null);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setFit(wholeCells("detailed", e.contentRect.width, e.contentRect.width * 1.25, e.contentRect.width < 260 ? 3 : 4.2)));
    ro.observe(last.current!);
    return () => ro.disconnect();
  }, []);
  const box = fit && ({ "--w": `${fit.box.width}px`, "--h": `${fit.box.height}px`, "--x": `${fit.box.left}px`, "--y": `${fit.box.top}px` } as CSSProperties);
  const caption = "mt-1 flex h-4 items-center justify-between gap-2 text-[13px] text-ink-2";
  return (
    <section aria-labelledby="how-title" className="mx-auto max-w-content px-2 pt-10 font-mono sm:px-3 lg:pt-[144px]">
      <h2 id="how-title" className="sr-only">How it works</h2>
      <ol className="grid grid-cols-2 gap-x-2 gap-y-5 md:grid-cols-3 md:gap-x-3 lg:gap-x-4">
        <Step word="Pick one." text={`Choose from ${components} components and ${animations}\u00a0animations.`}>
          <div role="group" aria-label="Pick an animation" className={`${FRAME} max-md:aspect-square grid grid-cols-3 grid-rows-3 gap-px bg-line!`}>
            {pieces.map((p) => (
              <button key={p.slug} type="button" aria-pressed={p === piece} aria-label={p.name} onClick={() => setSlug(p.slug)} className="group relative bg-stage outline-offset-[-3px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={posterSrc(p.slug)} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover opacity-70 transition-opacity duration-150 group-hover:opacity-100 group-aria-pressed:opacity-100" />
                <span aria-hidden="true" className="absolute inset-0 border-2 border-accent opacity-0 group-aria-pressed:opacity-100" />
              </button>
            ))}
          </div>
          <p className={caption}>Press one to try it</p>
        </Step>

        <Step word="Copy." text="One click copies a prompt with the full source inside.">
          {/* The picture, seen only through the letters of its own file: white text multiplied onto the poster. */}
          <div aria-hidden="true" inert className={`${FRAME} isolate select-none`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={posterSrc(piece.slug)} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover blur-[2px] brightness-[4]" />
            <span className="absolute inset-0 bg-line mix-blend-lighten" />
            <div className="absolute inset-0 bg-[#000] p-[10px] mix-blend-multiply">
              {/* 92 letters across and 60 lines down at any size (a letter is 0.6em wide), so no line is ever cut. */}
              <div className="h-full [container-type:size]">
                <p className="h-full overflow-hidden text-[1.805cqw] leading-[calc(100cqh/60)] font-bold break-all text-[#fff]">{piece.code}</p>
              </div>
            </div>
          </div>
          <p className={caption}><span className="truncate">{piece.slug}.tsx</span><span className="shrink-0 max-sm:hidden">{piece.lines} lines</span></p>
        </Step>

        <Step word="Paste." accent text="Your AI coding tool adds that exact file to your project.">
          <div ref={last} style={box ?? undefined}>
            <LiveAnimation
              key={piece.slug} slug={piece.slug} name={piece.name} use={piece.use} settings={{ callouts: false, ...(fit && { cols: fit.cols }) }}
              className="relative pb-5" stage={`${FRAME} [&>*]:top-(--y)! [&>*]:left-(--x)! [&>*]:h-(--h)! [&>*]:w-(--w)!`} controls="inset-x-0 bottom-0 justify-between whitespace-nowrap max-[374px]:gap-1! max-[374px]:text-[11px]!"
            />
          </div>
        </Step>
      </ol>
    </section>
  );
}
