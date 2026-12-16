import Link from "next/link";
import BlockBanner from "@/ascii/block-banner";
import { CATEGORIES, META, type AsciiCategory } from "@/ascii/meta";
import { buildPrompt } from "@/lib/build-prompt";
import { pageMeta } from "@/lib/site";
import { buttonClasses } from "@/components/ui/Button";
import { CopyButton } from "@/components/CopyButton";
import { ArtPreview } from "@/components/library/ArtPreview";
import { ComponentCard } from "@/components/library/ComponentCard";
import { HeroBackdrop } from "@/components/home/HeroBackdrop";
import { BROWSE, COPY, PASTE } from "@/components/home/diagrams";

export const metadata = pageMeta({
  title: "AsciiUI — ASCII art components for your website",
  absoluteTitle: true,
  description: "Free, original ASCII art UI components. Copy a prompt, paste it into your AI coding tool, and ship the exact component in your own site.",
  path: "/",
});

const SAMPLE = "line-spinner";
const SHOWCASE = "wave-bars";
const FEATURED = ["orbiting-box", "starfield", "scramble-reveal", "ticket-stub", "loading-button", "drifting-dunes"];
const BANNER_COLS = 84; // "ASCIIUI": 7 letters × 10 cells + 6 gaps × 2 + depth 1 + 1

const STEPS = [
  { n: "01", title: "Browse", text: "Every component runs live in the library. Filter by category, search by name or tag.", art: BROWSE },
  { n: "02", title: "Copy", text: "“Copy prompt” copies one prompt holding the component’s full source and how to use it.", art: COPY },
  { n: "03", title: "Paste", text: "Paste it into your AI coding tool. It adds that exact file to your project, art untouched.", art: PASTE },
];

const meta = (slug: string) => META.find((m) => m.slug === slug)!;

export default function Home() {
  const samplePrompt = buildPrompt(meta(SAMPLE));
  const showcase = meta(SHOWCASE);
  const showcasePrompt = buildPrompt(showcase);
  const counts = Object.fromEntries(Object.keys(CATEGORIES).map((c) => [c, META.filter((m) => m.category === c).length]));

  return (
    <>
      {/* 1. Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <HeroBackdrop />
        <div className="relative mx-auto max-w-content px-2 py-6 sm:px-3 sm:py-10">
          {/* The banner scales with its column so all 84 cells fit, down to 375px screens.
              It is the logotype; the h1 below carries the words, so it is hidden from assistive tech. */}
          <div style={{ containerType: "inline-size" }} className="max-w-[860px]" aria-hidden="true" inert>
            <div style={{ fontSize: `min(16px, calc(100cqw / ${BANNER_COLS * 0.6}))` }} className="text-text">
              <BlockBanner text="ASCIIUI" className="py-1" />
            </div>
          </div>
          <h1 className="mt-3 max-w-[20ch] text-hero-sm font-medium tracking-tight text-balance sm:text-hero">ASCII art components for your website.</h1>
          <p className="mt-2 max-w-[52ch] text-[17px] text-muted">Copy a prompt. Paste it into your AI tool. Ship it.</p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Link href="/components/" className={buttonClasses({ variant: "primary" })}>
              Browse components
            </Link>
            <CopyButton text={samplePrompt} label="Copy a sample prompt" announce="Sample prompt for Line spinner copied" dialogTitle="Sample prompt: Line spinner" />
          </div>
          <p className="mt-2 text-[13px] text-muted">The sample is the real prompt for the Line spinner.</p>
        </div>
      </section>

      <div className="mx-auto max-w-content px-2 sm:px-3">
        {/* 2. How it works */}
        <section aria-labelledby="how-title" className="py-8">
          <h2 id="how-title" className="label text-muted">
            How it works
          </h2>
          <ol className="mt-3 grid gap-2 md:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.n} className="flex flex-col border border-border bg-surface">
                <div className="flex justify-center overflow-hidden border-b border-border bg-bg px-2 py-3">
                  <pre aria-hidden="true" className="ascii py-1 text-[13px] text-text">
                    {s.art}
                  </pre>
                </div>
                <div className="p-2">
                  <h3 className="font-medium">
                    <span className="label mr-1 text-muted">{s.n}</span>
                    {s.title}
                  </h3>
                  <p className="mt-1 text-muted">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* 3. Before / after */}
        <section aria-labelledby="ba-title" className="pb-8">
          <h2 id="ba-title" className="label text-muted">
            Before and after
          </h2>
          <p className="mt-1 max-w-[64ch] text-muted">
            The exact prompt “Copy prompt” gives you for {showcase.name}, next to the component built from the same source file.
          </p>
          <div className="mt-3 grid gap-2 lg:grid-cols-2">
            <div className="flex min-w-0 flex-col border border-border bg-surface">
              <div className="flex h-5 items-center justify-between gap-2 border-b border-border pr-1 pl-2">
                <h3 className="label text-muted">The prompt you copy</h3>
                <CopyButton size="sm" text={showcasePrompt} label="Copy prompt" announce={`Prompt for ${showcase.name} copied`} dialogTitle={`Prompt for ${showcase.name}`} />
              </div>
              <pre tabIndex={0} aria-label={`Prompt for ${showcase.name}`} className="h-[340px] overflow-auto p-2 text-[12px] leading-[1.55] text-text focus-visible:outline-offset-[-2px]">
                {showcasePrompt}
              </pre>
            </div>
            <div className="flex min-w-0 flex-col border border-border bg-surface">
              <div className="flex h-5 items-center justify-between gap-2 border-b border-border px-2">
                <h3 className="label text-muted">What you get</h3>
                <Link href={`/components/${SHOWCASE}/`} className="label text-muted transition-colors duration-150 hover:text-text">
                  Open {showcase.name} →
                </Link>
              </div>
              <ArtPreview slug={SHOWCASE} maxFont={24} className="h-[340px] bg-bg p-3" />
            </div>
          </div>
        </section>

        {/* 4. Featured */}
        <section aria-labelledby="featured-title" className="pb-8">
          <div className="flex items-end justify-between gap-2">
            <h2 id="featured-title" className="label text-muted">
              Featured components
            </h2>
            <Link href="/components/" className="label text-muted transition-colors duration-150 hover:text-text">
              All {META.length} →
            </Link>
          </div>
          <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURED.map((slug) => (
              <li key={slug} className="min-w-0">
                <ComponentCard meta={meta(slug)} prompt={buildPrompt(meta(slug))} headingLevel="h3" />
              </li>
            ))}
          </ul>
        </section>

        {/* 5. Categories */}
        <section aria-labelledby="cat-title" className="pb-8">
          <h2 id="cat-title" className="label text-muted">
            Categories
          </h2>
          <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {(Object.entries(CATEGORIES) as [AsciiCategory, string][]).map(([id, label]) => (
              <li key={id}>
                <Link
                  href={`/components/?c=${id}`}
                  className="flex h-full flex-col justify-between gap-2 border border-border bg-surface p-2 transition-colors duration-150 hover:border-text active:bg-bg"
                >
                  <span className="font-medium">{label}</span>
                  <span className="label text-muted">
                    {counts[id]} {counts[id] === 1 ? "component" : "components"}
                  </span>
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/components/"
                className="flex h-full flex-col justify-between gap-2 border border-border p-2 transition-colors duration-150 hover:border-text active:bg-surface"
              >
                <span className="font-medium">Everything</span>
                <span className="label text-muted">{META.length} components</span>
              </Link>
            </li>
          </ul>
        </section>

        {/* Final call to action */}
        <section aria-labelledby="cta-title" className="mb-8 border border-border bg-surface px-2 py-6 text-center sm:px-4">
          <h2 id="cta-title" className="text-hero-sm font-medium tracking-tight">
            Pick one. Copy. Paste.
          </h2>
          <p className="mx-auto mt-2 max-w-[52ch] text-muted">
            {META.length} components. Free, no sign-up. Each prompt carries the full source, so your AI tool adds the component without redrawing it.
          </p>
          <div className="mt-4 flex justify-center">
            <Link href="/components/" className={buttonClasses({ variant: "primary" })}>
              Browse components
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
