"use client";

import dynamic from "next/dynamic";
import { useRef, useState, useSyncExternalStore } from "react";
import type { StyleName } from "@/animations/runtime/ascii-stage";
import { Compare, StylePicker } from "@/components/Compare";
import { useStagePlay } from "@/lib/use-stage-play";

const HeroAscii = dynamic(() => import("./HeroAscii"), { ssr: false });

const REDUCE = "(prefers-reduced-motion: reduce)";
const subscribe = (cb: () => void) => {
  const mq = matchMedia(REDUCE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

const SERIF = 'ui-serif,"Iowan Old Style","Palatino Linotype",Georgia,"Times New Roman",serif';
/** Dusk hero's words, sized to the picture (cqw), the same over both halves. A picture here, so nothing in it is a link. */
function HeroWords() {
  return (
    <div inert aria-hidden="true" className="pointer-events-none absolute inset-0 font-sans text-[#F4EEE2]">
      <div className="flex items-center justify-between px-[4.5cqw] pt-[2.2cqw] text-[2.6cqw] sm:text-[1.15cqw]">
        <span className="flex items-center gap-[0.8cqw] text-[3.4cqw] font-semibold tracking-[0.08em] sm:text-[1.6cqw]">
          <svg viewBox="0 0 30 30" className="size-[1.5em]"><circle cx="8" cy="8" r="6" fill="currentColor" opacity=".55" /><circle cx="22" cy="8" r="6" fill="currentColor" /><circle cx="8" cy="22" r="6" fill="currentColor" /><circle cx="22" cy="22" r="6" fill="currentColor" opacity=".55" /></svg>
          ACME
        </span>
        <span className="hidden gap-[3.4cqw] font-medium sm:flex"><i className="not-italic">Solutions</i><i className="not-italic">Use Cases</i><i className="not-italic">Company</i><i className="not-italic">Resources</i></span>
        <span className="rounded-full border border-[#F4EEE2]/70 bg-[#0C1226]/40 px-[1.7cqw] py-[0.8cqw] font-semibold">Start Building</span>
      </div>
      <div className="absolute inset-x-0 top-[62%] text-center">
        <p className="text-[6.4cqw] leading-[1.1] tracking-[-0.015em] sm:text-[5.2cqw]" style={{ fontFamily: SERIF }}>A Place Between <em className="text-[#F2C46A]">Day &amp; Night</em></p>
        <p className="mt-[1.1cqw] hidden text-[1.05cqw] font-medium tracking-[0.42em] sm:block">WHERE IDEAS REST, GROW, AND COME TO LIFE.</p>
        <span className="mt-[1.9cqw] hidden rounded-full border border-[#F4EEE2]/75 bg-[#0C1226]/60 px-[2.5cqw] py-[1.1cqw] text-[1.2cqw] font-semibold sm:inline-block">Discover the World</span>
      </div>
    </div>
  );
}

/**
 * A hero before and after: the picture on the left of the line, the same picture drawn in ASCII on the right, under the
 * same words. The row of styles redraws the right.
 */
export function HeroCompare({ src, alt, name }: { src: string; alt: string; name: string }) {
  const still = useSyncExternalStore(subscribe, () => matchMedia(REDUCE).matches, () => false);
  const [choice, setChoice] = useState<boolean | null>(null); // null: the button has not been pressed yet
  const [look, setLook] = useState<StyleName>("detailed");
  const box = useRef<HTMLDivElement>(null);
  const paused = choice ?? still;
  useStagePlay(box, choice === false);

  return (
    <div className="relative">
      <Compare ref={box} src={src} alt={alt} name={name} width={1672} height={941} after={<HeroAscii src={src} look={look} paused={paused} />} className="bg-stage [--after:#05070F]">
        <HeroWords />
      </Compare>
      <StylePicker look={look} onChange={setLook} className="mt-[12px] flex gap-[6px] overflow-x-auto [scrollbar-width:none] xl:absolute xl:bottom-2 xl:left-1/2 xl:z-20 xl:mt-0 xl:-translate-x-1/2 xl:overflow-visible" />
      <button type="button" onClick={() => setChoice(!paused)} className="absolute top-full right-0 z-10 mt-[10px] inline-flex h-3 items-center text-[13px] text-ink-2 transition-colors duration-150 hover:text-ink">
        {paused ? "Play" : "Pause"}<span className="sr-only"> {name}</span>
      </button>
    </div>
  );
}
