import Link from "next/link";
import { CATEGORIES, type AsciiMeta } from "@/ascii/meta";
import { CopyButton } from "@/components/CopyButton";
import { ArtPreview } from "./ArtPreview";

type ComponentCardProps = {
  meta: AsciiMeta;
  /** The finished prompt, built at build time from the component's source file. */
  prompt: string;
  headingLevel?: "h2" | "h3";
};

/**
 * Library card: a 4:3 live preview, name, category and "Copy prompt".
 * The name link stretches over the whole card; the copy button sits above it.
 */
export function ComponentCard({ meta, prompt, headingLevel: Heading = "h2" }: ComponentCardProps) {
  return (
    <article className="@container group relative flex h-full min-w-0 flex-col border border-border bg-surface transition-colors duration-150 hover:border-muted has-[a:active]:bg-bg">
      {/* Inert: the card is one link, so previews of buttons must not take clicks or focus. */}
      <ArtPreview slug={meta.slug} className="aspect-[4/3] border-b border-border bg-bg p-2" inert />
      {/* Narrow cards (under 320px, as in the two- and three-column grids) put the button under the name. */}
      <div className="flex flex-1 flex-col items-start justify-between gap-2 p-2 @[320px]:flex-row @[320px]:items-center">
        <div className="w-full min-w-0 @[320px]:w-auto">
          <Heading className="text-body leading-snug font-medium text-balance">
            <Link
              href={`/components/${meta.slug}/`}
              className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-1 focus-visible:after:outline-offset-2 focus-visible:after:outline-text"
            >
              {meta.name}
            </Link>
          </Heading>
          <p className="label truncate text-muted">{CATEGORIES[meta.category]}</p>
        </div>
        <div className="relative z-10 shrink-0">
          <CopyButton size="sm" text={prompt} label="Copy prompt" announce={`Prompt for ${meta.name} copied`} dialogTitle={`Prompt for ${meta.name}`} />
        </div>
      </div>
    </article>
  );
}
