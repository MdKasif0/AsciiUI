"use client";

import { useRef } from "react";
import { ActionLink } from "@/components/ui/ActionLink";
import { LiveAnimation } from "@/components/home/LiveAnimation";
import { cn } from "@/lib/cn";
import { FILL, useWholeCells } from "@/lib/use-whole-cells";

// "Now make it yours", the home page's finale: fireworks over the whole screen, the words in the sky beside the tower,
// and the bay fading into the footer. The sky is the visitor's too: a press anywhere in it sends up a shell.

/** Where the words sit on a wide screen, in % of the stage: the fireworks thin out behind them. */
const WORDS = { x: 0, y: 12, w: 52, h: 52 };
/** On a narrow one the words come first, and the city starts this far down. */
const DROP = 0.32;

export function StartHere({ slug, name, use }: { slug: string; name: string; use: string }) {
  const box = useRef<HTMLElement>(null);
  const size = useWholeCells(box, DROP);
  return (
    <section ref={box} aria-labelledby="cta-title" style={size.vars} className="relative mt-10 h-svh min-h-[640px] overflow-hidden border-t border-line bg-stage font-mono lg:mt-[144px]">
      {size.cols > 0 && (
        <LiveAnimation
          slug={slug} name={name} use={use} settings={{ rate: 1.5, cols: size.cols, safeArea: size.wide ? WORDS : undefined }}
          className="absolute inset-x-0 top-[32%] bottom-0 lg:top-0" poster={false} stage={cn("finale h-full", FILL)}
          controls="right-2 bottom-2 z-20 text-ink! sm:right-3 sm:text-[14px]! xl:right-[calc(50vw-616px)]"
        />
      )}
      {/* The pointer goes through the words to the sky, except on the button. */}
      <div className="pointer-events-none relative z-10 mx-auto max-w-content px-2 pt-[clamp(56px,8svh,96px)] max-lg:text-center lg:pt-[clamp(96px,17svh,184px)] sm:px-3">
        <h2 id="cta-title" className="heading text-[clamp(60px,min(9.4vw,17svh),144px)] leading-[0.9]">
          Now make <br />it <span className="text-accent">yours</span>.
        </h2>
        <p className="mt-3 text-[15px] leading-[1.75] sm:text-[17px]">Free for any project. No sign-up.</p>
        <ActionLink href="/components/" arrow className="pointer-events-auto mt-3 sm:mt-4">Browse Components</ActionLink>
      </div>
      <p className="pointer-events-none absolute bottom-2 left-2 z-10 flex h-4 items-center text-[13px] motion-reduce:hidden sm:left-3 sm:text-[14px] xl:left-[calc(50vw-616px)]">Press the sky<span className="max-sm:sr-only">&nbsp;for a firework</span></p>
    </section>
  );
}
