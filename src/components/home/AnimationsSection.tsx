import Link from "next/link";
import { ActionLink } from "@/components/ui/ActionLink";
import { LiveAnimation } from "./LiveAnimation";

// "ASCII that moves" on the home page, built like the hero at its top: one scene over the whole screen, a very large
// headline in its open sky, and a bar along its foot. The Earth turns under the words, with apps riding round it.

export function AnimationsSection({ slug, name, use, animations, tools }: { slug: string; name: string; use: string; animations: number; tools: number }) {
  return (
    <section aria-labelledby="animations-title" className="relative mt-10 h-svh min-h-[640px] overflow-hidden border-y border-line bg-stage font-mono lg:mt-[128px]">
      <LiveAnimation slug={slug} name={name} use={use} className="absolute inset-0" controls="right-2 bottom-0 z-20 h-7 text-ink! sm:right-3 sm:text-[14px]! xl:right-[calc(50vw-616px)]" />
      <div aria-hidden="true" className="moves-veil pointer-events-none absolute inset-0" />

      {/* The words. The pointer goes through them to the scene, except on the button. */}
      <div className="pointer-events-none relative z-10 flex flex-col items-center px-2 pt-[clamp(88px,13svh,144px)] text-center">
        <h2 id="animations-title" className="heading text-[clamp(52px,min(10.5vw,15svh),144px)] leading-[0.92]">
          ASCII that <span className="text-accent">moves</span>.
        </h2>
        <p className="mt-2 max-w-[46ch] lg:max-w-none text-[15px] leading-[1.75] text-balance sm:mt-3 sm:text-[16px]">
          {animations} animated pieces for real pages: hero backgrounds, logos, loaders and 404s.
        </p>
        <ActionLink href="/animations/" arrow className="pointer-events-auto mt-3 sm:mt-4">Browse Animations</ActionLink>
      </div>

      <div className="absolute inset-x-0 bottom-0 z-10 h-7 border-t border-ink/20 text-[13px] sm:text-[14px]">
        <div className="mx-auto flex h-full max-w-content items-center px-2 sm:px-3">
          <Link href="/tools/" className="inline-flex h-4 items-center underline-offset-4 hover:underline">
            <span>Make your own<span className="max-sm:sr-only"> with {tools} free tools</span></span>
          </Link>
        </div>
      </div>
    </section>
  );
}
