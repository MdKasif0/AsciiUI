import Link from "next/link";
import { CopyButton } from "@/components/CopyButton";
import { ArtPreview } from "@/components/library/ArtPreview";
import { cn } from "@/lib/cn";

// "Selected components" on the home page: six components picked by hand, the first one large. Every one is the real
// component running, with its name and a quiet Copy prompt at the foot of its tile (five tiles on tablets, four on phones).

export type SelectedCard = { slug: string; name: string; prompt: string };

export function SelectedComponents({ cards }: { cards: SelectedCard[] }) {
  return (
    <section aria-labelledby="featured-title" className="mx-auto max-w-content px-2 pt-10 font-mono sm:px-3 lg:pt-[144px]">
      <h2 id="featured-title" className="heading text-[clamp(40px,4.6vw,66px)] leading-[1.05]">
        <span className="text-accent">Selected</span> components.
      </h2>
      <ul className="mt-5 grid gap-2 sm:grid-cols-2 lg:mt-6 lg:grid-cols-3">
        {cards.map((c, i) => (
          <li
            key={c.slug}
            className={cn(
              "relative flex min-w-0 flex-col rounded-lg border border-line transition-colors duration-150 hover:border-ink-2 max-sm:nth-5:hidden max-lg:nth-6:hidden",
              i === 0 && "sm:col-span-2 lg:row-span-2",
            )}
          >
            <ArtPreview slug={c.slug} maxFont={i === 0 ? 34 : 17} inert className={cn("flex-1 p-3", i === 0 ? "aspect-[16/10] lg:aspect-auto" : "aspect-[16/10]")} />
            <div className="flex items-center justify-between gap-2 px-2 pb-[12px] text-[15px]">
              <h3 className="min-w-0 truncate text-ink">
                <Link
                  href={`/components/${c.slug}/`}
                  className="after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-1 focus-visible:after:outline-ink"
                >
                  {c.name}
                </Link>
              </h3>
              <CopyButton
                size="sm"
                variant="ghost"
                text={c.prompt}
                announce={`Prompt for ${c.name} copied`}
                aria-label={`Copy prompt for ${c.name}`}
                label="Copy prompt"
                dialogTitle={`Prompt for ${c.name}`}
                event={{ name: "copy_prompt", slug: c.slug }}
                className="relative z-10 shrink-0 border-0! bg-transparent! px-0! font-mono! text-[14px]! text-ink-2! hover:text-ink!"
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
