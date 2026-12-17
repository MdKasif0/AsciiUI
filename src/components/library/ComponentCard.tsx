import Link from "next/link";
import { CATEGORIES, META, type AsciiMeta } from "@/ascii/meta";
import { CopyButton } from "@/components/CopyButton";
import { catalogueNo } from "@/components/editorial/Editorial";
import { cn } from "@/lib/cn";
import { ArtPreview } from "./ArtPreview";
import { isNew } from "@/lib/new";
import { isPopular } from "@/lib/popularity";

type ComponentCardProps = {
  meta: AsciiMeta;
  /** The finished prompt, built at build time from the component's source file. */
  prompt: string;
  headingLevel?: "h2" | "h3";
  /** "feature" grows the stage to fill a tall bento cell. */
  size?: "default" | "feature";
  className?: string;
};

/**
 * A catalogue entry: number and category, a live preview, then the name and
 * "Copy prompt". Made for hairline grids (`HairlineGrid`): no border of its own.
 * The name link stretches over the whole card; the copy button sits above it.
 */
export function ComponentCard({ meta, prompt, headingLevel: Heading = "h2", size = "default", className }: ComponentCardProps) {
  const no = catalogueNo(META.findIndex((m) => m.slug === meta.slug));
  const feature = size === "feature";
  return (
    <article className={cn("@container group relative flex h-full min-w-0 flex-col bg-stage transition-colors duration-150 hover:bg-panel has-[a:active]:bg-panel", className)}>
      <div className="label flex items-center justify-between gap-1 px-2 pt-2 text-ink-2">
        <span className="nums">No. {no}</span>
        <span className="flex min-w-0 items-center gap-1">
          {isNew("component", meta.slug) && <span className="shrink-0 border border-line px-[6px] text-[11px] leading-[18px] text-ink">New</span>}
          {isPopular("component", meta.slug) && <span className="shrink-0 border border-line px-[6px] text-[11px] leading-[18px]">Popular</span>}
          <span className="truncate">{CATEGORIES[meta.category]}</span>
        </span>
      </div>
      {/* Inert: the card is one link, so previews of buttons must not take clicks or focus. */}
      <ArtPreview
        slug={meta.slug}
        maxFont={feature ? 22 : 16}
        className={cn("p-3", feature ? "min-h-[300px] flex-1 lg:min-h-[440px]" : "aspect-[4/3]")}
        inert
      />
      {/* Narrow cards (under 400px) put the button under the name. */}
      <div className="flex flex-col items-start justify-between gap-2 px-2 pb-2 @[400px]:flex-row @[400px]:items-end">
        <Heading className={cn("min-w-0 leading-tight tracking-tight text-balance", feature ? "text-[clamp(22px,2.4vw,32px)]" : "text-[20px]")}>
          <Link
            href={`/components/${meta.slug}/`}
            className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-1 focus-visible:after:outline-offset-[-1px] focus-visible:after:outline-ink"
          >
            {meta.name}
          </Link>
        </Heading>
        <div className="relative z-10 shrink-0">
          <CopyButton size="sm" text={prompt} label="Copy prompt" announce={`Prompt for ${meta.name} copied`} dialogTitle={`Prompt for ${meta.name}`} event={{ name: "copy_prompt", slug: meta.slug }} />
        </div>
      </div>
    </article>
  );
}

/**
 * A list laid out on 1px hairlines, like a catalogue table. Each cell draws its
 * right and bottom rule and the list draws the top and left, so a short last
 * row simply ends instead of leaving filled gaps.
 */
export function hairlineGrid(className?: string) {
  return cn("grid border-t border-l border-line [&>li]:border-r [&>li]:border-b [&>li]:border-line", className);
}
