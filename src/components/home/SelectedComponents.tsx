import Link from "next/link";
import { CopyButton } from "@/components/CopyButton";
import { ArtPreview } from "@/components/library/ArtPreview";
import { cn } from "@/lib/cn";
import { promptSrc } from "@/lib/prompt-src";

// "Selected components" on the home page: seven components picked by hand, large, on one wall whose cells share their
// hairlines, each cell the shape of what it holds. They are the real components and most of them work here: pick a seat,
// play the tune, mix a colour. The two that would ask for a card number or a password are only shown (`show`), and their
// whole cell is the link. A thumb
// scrolling past always scrolls. Six on tablets, five on phones, where the widest chart would be too small to read.

export type SelectedCard = { slug: string; name: string; show?: boolean };

/** Each cell's place on the wall, in the order of the cards. */
const CELLS = [
  "sm:col-span-2 lg:col-span-7 aspect-[1.28] sm:aspect-[1.7] lg:aspect-auto lg:h-[560px]",
  "lg:col-span-5 aspect-[0.92] lg:aspect-auto lg:h-[560px]",
  "max-sm:hidden lg:col-span-4 sm:aspect-[0.92] lg:aspect-auto lg:h-[340px]",
  "lg:col-span-4 aspect-[1.4] lg:aspect-auto lg:h-[340px]",
  "lg:col-span-4 aspect-[1.4] lg:aspect-auto lg:h-[340px]",
  "max-lg:hidden lg:col-span-7 lg:h-[460px]",
  "sm:col-span-2 lg:col-span-5 aspect-[1] sm:aspect-[1.7] lg:aspect-auto lg:h-[460px]",
];

export function SelectedComponents({ cards }: { cards: SelectedCard[] }) {
  return (
    <section aria-labelledby="featured-title" className="mx-auto max-w-content px-2 pt-10 font-mono sm:px-3 lg:pt-[144px]">
      <h2 id="featured-title" className="heading text-[clamp(48px,6.4vw,96px)] leading-[0.95]">
        <span className="text-accent">Selected</span> <br className="sm:hidden" />components.
      </h2>
      <p className="mt-2 text-[15px] leading-[1.75] text-balance text-ink-2 sm:text-[16px]">Pick a seat, play the tune, mix a colour. They work right here.</p>
      <ul className="mt-5 grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:mt-7 lg:grid-cols-12">
        {cards.map((c, i) => (
          <li key={c.slug} className={cn("group relative flex min-w-0 flex-col bg-stage", CELLS[i])}>
            <ArtPreview slug={c.slug} maxFont={19} inert={c.show} className="min-h-0 flex-1 px-2 pt-3 pb-1 sm:px-3 [&_*]:touch-pan-y!" />
            <div className="flex items-center justify-between gap-2 px-2 pb-2 text-[15px] sm:px-3">
              <h3 className="min-w-0 truncate text-ink">
                <Link
                  href={`/components/${c.slug}/`}
                  className={cn(
                    "underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-ink",
                    c.show && "after:absolute after:inset-0",
                  )}
                >
                  {c.name}
                </Link>
              </h3>
              <CopyButton
                size="sm"
                variant="ghost"
                src={promptSrc(c.slug)}
                announce={`Prompt for ${c.name} copied`}
                aria-label={`Copy prompt for ${c.name}`}
                label="Copy prompt"
                dialogTitle={`Prompt for ${c.name}`}
                event={{ name: "copy_prompt", slug: c.slug }}
                className="relative z-10 shrink-0 border-0! bg-transparent! px-0! font-mono! text-[14px]! text-ink-2! hover:text-accent!"
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
