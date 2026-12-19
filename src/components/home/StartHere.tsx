import Link from "next/link";
import { LiveAnimation } from "@/components/home/LiveAnimation";

// "Start here", the home page's closing section: one line, one button, and a landscape from edge to edge
// that runs into the footer.

export function StartHere({ slug, name, use }: { slug: string; name: string; use: string }) {
  return (
    <section aria-labelledby="cta-title" className="pt-10 font-mono lg:pt-[176px]">
      <div className="relative z-10 flex flex-col items-center px-2 text-center">
        <h2 id="cta-title" className="heading text-[clamp(48px,7.4vw,104px)] leading-[0.95]">
          Now make it <span className="text-accent">yours</span>.
        </h2>
        <p className="mt-3 text-[15px] leading-[1.75] text-ink-2 sm:text-[16px]">Free for any project. No sign-up.</p>
        <Link href="/components/" className="hero-btn mt-4 bg-accent text-stage hover:bg-accent/85">
          <span aria-hidden="true">[</span> Browse Components <span aria-hidden="true">→ ]</span>
        </Link>
      </div>
      <LiveAnimation slug={slug} name={name} use={use} controls="right-1 bottom-2 bg-stage px-1 sm:right-2" className="relative mx-auto mt-3 h-[340px] max-w-[1600px] pb-5 sm:aspect-[16/9] sm:h-auto sm:pb-0" />
    </section>
  );
}
