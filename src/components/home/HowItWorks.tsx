"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { posterSrc } from "@/animations/catalog";
import { LiveAnimation } from "./LiveAnimation";

// "How it works" on the home page, done instead of described: pick one of eight painted scenes, and one large picture
// shows the rest. Under "Copy." it is still drawn in the letters of its own source file; under "Paste." it is running.

/** `at`: where the subject is across the scene, 0 to 100, for the frames that crop it. `pale`: a bright scene, whose code needs deeper colours. */
export interface HowPiece { slug: string; name: string; use: string; lines: number; code: string; at: number; pale?: boolean }

function Step({ word, accent, className, children }: { word: string; accent?: boolean; className?: string; children: ReactNode }) {
  return (
    <div className={className}>
      <h3 className={`heading text-[clamp(44px,5.4vw,74px)] leading-[0.95] whitespace-nowrap ${accent ? "text-accent" : ""}`}>{word}</h3>
      <p className="mt-2 max-w-[32ch] text-[14px] leading-[1.7] text-balance text-ink-2 lg:text-[16px]">{children}</p>
    </div>
  );
}

export function HowItWorks({ pieces, components, animations }: { pieces: HowPiece[]; components: number; animations: number }) {
  const [slug, setSlug] = useState(pieces[0].slug), piece = pieces.find((p) => p.slug === slug) ?? pieces[0];
  // The code gives way to the scene when the picture first comes into view, and again for every scene picked.
  const frame = useRef<HTMLDivElement>(null), [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.5 });
    io.observe(frame.current!);
    return () => io.disconnect();
  }, []);
  return (
    <section aria-labelledby="how-title" className="mx-auto max-w-content px-2 pt-10 font-mono sm:px-3 lg:pt-[144px]">
      <h2 id="how-title" className="sr-only">How it works</h2>
      <div className="grid gap-x-3 gap-y-3 md:grid-cols-[minmax(0,2fr)_minmax(0,5fr)] md:grid-rows-[auto_auto] md:gap-y-4 lg:gap-x-4">
        <Step word="Pick one.">Choose from {components} components and {animations}&nbsp;animations.</Step>
        <div className="grid grid-cols-2 gap-x-2 max-md:order-3 max-md:mt-4">
          <Step word="Copy.">One click copies a prompt with the full source inside.</Step>
          <Step word="Paste." accent>Your AI coding tool adds that exact file to your project.</Step>
        </div>

        <div role="group" aria-label="Pick an animation" className="grid grid-cols-4 gap-1 max-md:order-2 max-md:mt-1 md:mb-5 md:grid-cols-2 md:grid-rows-4">
          {pieces.map((p) => (
            <button key={p.slug} type="button" aria-pressed={p === piece} aria-label={p.name} onClick={() => setSlug(p.slug)} className="group relative overflow-hidden rounded-sm bg-panel max-md:aspect-square">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={posterSrc(p.slug)} alt="" loading="lazy" decoding="async" style={{ objectPosition: `${p.at}% 50%` }}
                className="absolute inset-0 h-full w-full object-cover opacity-75 transition-opacity duration-150 group-hover:opacity-100 group-aria-pressed:opacity-100" />
              <span aria-hidden="true" className="absolute inset-0 rounded-sm border-2 border-accent opacity-0 group-aria-pressed:opacity-100" />
            </button>
          ))}
        </div>

        <div ref={frame} className="relative pb-5 max-md:order-4" style={{ "--at": `${piece.at}%`, "--x": `${-0.7778 * piece.at}%` } as CSSProperties}>
          <LiveAnimation
            key={piece.slug} slug={piece.slug} name={piece.name} use={piece.use} controls="right-0 bottom-0"
            // Phones show a square cut out of the whole 16:9 scene, so the code and the scene still line up.
            stage="aspect-square overflow-hidden rounded-lg [background-position:var(--at)_50%]! md:aspect-video max-md:[&>*]:left-(--x)! max-md:[&>*]:w-[177.78%]!"
          />
          {/* The scene, seen only through the letters of its own file: pale text multiplied onto its picture. */}
          <div key={`code-${piece.slug}`} aria-hidden="true" inert data-seen={seen || undefined} className="how-code pointer-events-none absolute inset-x-0 top-0 isolate aspect-square overflow-hidden rounded-lg bg-stage select-none md:aspect-video">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={posterSrc(piece.slug)} alt="" loading="lazy" decoding="async" style={{ objectPosition: "var(--at) 50%" }} className={`absolute inset-0 h-full w-full object-cover ${piece.pale ? "brightness-[0.8] contrast-[1.7] saturate-[2.2]" : "brightness-150 saturate-150"}`} />
            <div className="absolute inset-0 bg-[#000] p-[12px] mix-blend-multiply">
              <div className="h-full [container-type:size]">
                <p className="h-full overflow-hidden text-[2.6cqw] leading-[calc(100cqh/30)] font-bold break-all text-[#fff] md:text-[1.19cqw] md:leading-[calc(100cqh/40)]">{piece.code}</p>
              </div>
            </div>
          </div>
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 aspect-square rounded-lg border border-line md:aspect-video" />
          <p className="absolute bottom-0 left-0 flex h-4 items-center gap-2 text-[13px] text-ink-2"><span>{piece.slug}.tsx</span><span className="max-sm:hidden">{piece.lines} lines</span></p>
        </div>
      </div>
    </section>
  );
}
