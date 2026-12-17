import Link from "next/link";
import { LazyPiece } from "@/components/animations/LazyPiece";
import { CATEGORIES, META, type AsciiCategory } from "@/ascii/meta";
import { buildPrompt, readSource } from "@/lib/build-prompt";
import { pageMeta } from "@/lib/site";
import { cn } from "@/lib/cn";
import { buttonClasses } from "@/components/ui/Button";
import { CopyButton } from "@/components/CopyButton";
import { ArtPreview } from "@/components/library/ArtPreview";
import { ComponentCard, hairlineGrid } from "@/components/library/ComponentCard";
import { HeroSpecimen } from "@/components/home/HeroSpecimen";
import { PromptLines } from "@/components/home/PromptLines";
import { BROWSE, COPY, PASTE } from "@/components/home/diagrams";
import { CropMarks, GridLines, SectionRail } from "@/components/editorial/Editorial";
import { Masthead } from "@/components/editorial/Masthead";

export const metadata = pageMeta({
  title: "AsciiUI — ASCII art components for your website",
  absoluteTitle: true,
  description: "Free, original ASCII art UI components. Copy a prompt, paste it into your AI coding tool, and ship the exact component in your own site.",
  path: "/",
});

const SAMPLE = "line-spinner";
const SHOWCASE = "wave-bars";
/** Bento order: one tall feature, then five. */
const FEATURED = ["orbiting-box", "scramble-reveal", "ticket-stub", "box-card", "loading-button", "terminal-window"];
const BENTO = ["lg:col-span-7 lg:row-span-2", "lg:col-span-5", "lg:col-span-5", "lg:col-span-4", "lg:col-span-4", "lg:col-span-4"];

const STEPS = [
  { n: "01", title: "Browse", text: "Every component runs live in the library. Filter by category, search by name or tag.", art: BROWSE },
  { n: "02", title: "Copy", text: "“Copy prompt” copies one prompt holding the component’s full source and how to use it.", art: COPY },
  { n: "03", title: "Paste", text: "Paste it into your AI coding tool. It adds that exact file to your project, art untouched.", art: PASTE },
];

const meta = (slug: string) => META.find((m) => m.slug === slug)!;
const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;

/** One row of the category index: number, name, dot leader, count. */
function IndexRow({ href, no, label, count, note }: { href: string; no: string; label: string; count: string; note: string }) {
  return (
    <li className="min-w-0 border-b border-line">
      <Link href={href} className="group flex flex-col gap-[4px] py-2 transition-colors duration-150 active:bg-panel">
        <span className="flex items-baseline gap-2">
          <span className="label nums w-3 shrink-0 text-ink-2">{no}</span>
          <span className="text-[22px] leading-tight tracking-tight transition-transform duration-150 group-hover:translate-x-[4px]">{label}</span>
          <span aria-hidden="true" className="h-px min-w-2 flex-1 border-b border-dotted border-ink-2" />
          <span className="nums text-[22px] leading-tight">{count}</span>
        </span>
        <span className="truncate pl-5 text-small text-ink-2">{note}</span>
      </Link>
    </li>
  );
}

export default function Home() {
  const samplePrompt = buildPrompt(meta(SAMPLE));
  const showcase = meta(SHOWCASE);
  const showcaseSource = readSource(SHOWCASE);
  const showcasePrompt = buildPrompt(showcase, showcaseSource);
  const byCategory = (Object.keys(CATEGORIES) as AsciiCategory[]).map((id) => ({ id, label: CATEGORIES[id], items: META.filter((m) => m.category === id) }));

  return (
    <>
      {/* ── Hero: masthead, statement, live specimen ─────────────────────── */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="relative mx-auto max-w-content px-2 sm:px-3">
          <div className="label flex items-center justify-between gap-2 border-b border-line py-2 text-ink-2">
            <span className="nums">Index 01—{META.length}</span>
            <span className="hidden md:inline">React only · No dependencies · MIT licence</span>
            <span>Free, no sign-up</span>
          </div>

          <Masthead className="pt-4 text-ink sm:pt-6" />

          <div className="grid gap-6 pt-4 pb-8 sm:pt-6 lg:grid-cols-12 lg:gap-3 lg:pb-10">
            <div className="flex flex-col lg:col-span-7 lg:pr-4">
              <h1 className="text-display text-balance">
                ASCII art components <span className="font-medium">for your website.</span>
              </h1>
              <p className="mt-3 max-w-[44ch] text-lede text-ink-2">
                Copy a prompt. Paste it into your AI tool. Ship it. Every component is one React file, drawn in characters.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Link href="/components/" className={buttonClasses({ variant: "primary", size: "lg" })}>
                  Browse components
                </Link>
                <CopyButton size="lg" text={samplePrompt} label="Copy a sample prompt" announce="Sample prompt for Line spinner copied" dialogTitle="Sample prompt: Line spinner" event={{ name: "copy_prompt", slug: SAMPLE }} />
              </div>
              <p className="mt-2 text-small text-ink-2">The sample is the real prompt for the Line spinner.</p>

              <dl className="mt-auto hidden grid-cols-3 gap-3 border-t border-line pt-3 lg:grid">
                {[
                  [String(META.length), "Components"],
                  [String(Object.keys(CATEGORIES).length), "Categories"],
                  ["0", "Dependencies"],
                ].map(([n, l]) => (
                  <div key={l} className="flex flex-col-reverse gap-[6px]">
                    <dt className="label text-ink-2">{l}</dt>
                    <dd className="nums text-[44px] leading-none tracking-tight">{n}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <HeroSpecimen className="lg:col-span-5" />
          </div>
        </div>
      </section>

      {/* The animations, live: one piece full width, and the way in. */}
      <section aria-labelledby="animations-title" className="border-b border-line bg-stage">
        <h2 id="animations-title" className="sr-only">Animations</h2>
        <LazyPiece slug="medusa" className="h-[min(72svh,680px)] w-full" />
        <div className="mx-auto flex max-w-content flex-wrap items-center justify-between gap-2 px-2 py-3 font-ui sm:px-3">
          <p className="max-w-[56ch] text-[15px] text-ink-2">Animated pieces for real pages: hero backgrounds, logos, loaders and 404s. Change the look, then copy a prompt with your settings.</p>
          <Link href="/animations/" className={buttonClasses({ variant: "quiet" })}>Browse animations</Link>
        </div>
        <div className="border-t border-line">
          <div className="mx-auto flex max-w-content flex-wrap items-center justify-between gap-2 px-2 py-3 font-ui sm:px-3">
            <p className="max-w-[56ch] text-[15px] text-ink-2">Have a picture or a short clip? Turn it into ASCII art in your browser, in ten glyph styles. Your file never leaves your device.</p>
            <Link href="/convert/" className={buttonClasses({ variant: "quiet" })}>Convert an image to ASCII</Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-content px-2 sm:px-3">
        {/* ── 01 How it works ──────────────────────────────────────────── */}
        <section aria-labelledby="how-title" className="pt-10 sm:pt-14">
          <SectionRail index="01" id="how-title" title="How it works" meta="3 steps" />
          <p className="mt-4 max-w-[24ch] text-title text-balance">
            From the library to your codebase, <span className="text-ink-2">without redrawing a character.</span>
          </p>
          <ol className="mt-6 grid border-t border-line md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.n} className={cn("flex flex-col gap-3 border-b border-line py-4 md:border-b-0 md:py-5", i > 0 && "md:border-l md:pl-3", i < 2 && "md:pr-3")}>
                <div className="flex items-start justify-between gap-2">
                  <span aria-hidden="true" className="nums text-[72px] leading-[0.8] tracking-tighter text-ink-2 sm:text-[96px]">
                    {s.n}
                  </span>
                  <span className="label pt-[6px] text-ink-2">Step {i + 1} of 3</span>
                </div>
                <div className="flex justify-center overflow-hidden border border-line bg-panel px-2 py-3">
                  <pre aria-hidden="true" className="ascii py-1 text-[13px] text-ink">
                    {s.art}
                  </pre>
                </div>
                <div>
                  <h3 className="text-[22px] leading-tight tracking-tight">{s.title}</h3>
                  <p className="mt-1 max-w-[38ch] text-ink-2">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* ── 02 The prompt ────────────────────────────────────────────── */}
        <section aria-labelledby="proof-title" className="pt-10 sm:pt-14">
          <SectionRail index="02" id="proof-title" title="The prompt" meta={`${SHOWCASE}.tsx`} />
          <div className="mt-4 flex flex-col justify-between gap-2 lg:flex-row lg:items-end">
            <p className="max-w-[22ch] text-title text-balance">
              What you copy <span className="text-ink-2">is what ships.</span>
            </p>
            <p className="max-w-[46ch] text-ink-2">
              The exact prompt “Copy prompt” gives you for {showcase.name}, next to the component built from the same source file.
            </p>
          </div>

          <div className="relative mt-6 border border-line bg-panel">
            <CropMarks />
            <div className="grid lg:grid-cols-[minmax(0,1fr)_56px_minmax(0,1fr)]">
              <div className="flex min-w-0 flex-col">
                <div className="flex h-5 items-center justify-between gap-2 border-b border-line pr-1 pl-2">
                  <h3 className="label text-ink-2">You copy</h3>
                  <CopyButton size="sm" text={showcasePrompt} label="Copy prompt" announce={`Prompt for ${showcase.name} copied`} dialogTitle={`Prompt for ${showcase.name}`} event={{ name: "copy_prompt", slug: showcase.slug }} />
                </div>
                <PromptLines text={showcasePrompt} label={`Prompt for ${showcase.name}`} className="h-[360px] bg-stage sm:h-[440px]" />
              </div>

              <div aria-hidden="true" className="hidden flex-col items-center justify-center gap-1 border-x border-line lg:flex">
                <span className="label text-ink-2 [writing-mode:vertical-rl]">builds</span>
                <span className="text-[20px] text-ink">→</span>
              </div>

              <div className="flex min-w-0 flex-col border-t border-line lg:border-t-0">
                <div className="flex h-5 items-center justify-between gap-2 border-b border-line px-2">
                  <h3 className="label text-ink-2">You get</h3>
                  <Link href={`/components/${SHOWCASE}/`} className="label text-ink-2 transition-colors duration-150 hover:text-ink">
                    Open {showcase.name}
                  </Link>
                </div>
                <ArtPreview slug={SHOWCASE} maxFont={26} className="h-[300px] bg-stage p-3 sm:h-[440px]" />
              </div>
            </div>
            <dl className="grid grid-cols-2 border-t border-line sm:grid-cols-4">
              {[
                ["File", `${SHOWCASE}.tsx`],
                ["Size", kb(Buffer.byteLength(showcaseSource))],
                ["Dependencies", "React only"],
                ["Prompt to file", "Byte for byte"],
              ].map(([k, v], i) => (
                <div key={k} className={cn("px-2 py-2", i % 2 === 1 && "border-l border-line", i >= 2 && "border-t border-line sm:border-t-0", i === 2 && "sm:border-l")}>
                  <dt className="label text-ink-2">{k}</dt>
                  <dd className="mt-[4px] truncate text-small">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* ── 03 Selected ──────────────────────────────────────────────── */}
        <section aria-labelledby="featured-title" className="pt-10 sm:pt-14">
          <SectionRail
            index="03"
            id="featured-title"
            title="Selected components"
            meta={
              <Link href="/components/" className="transition-colors duration-150 hover:text-ink">
                All {META.length}
              </Link>
            }
          />
          <ul className={hairlineGrid("mt-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-12")}>
            {FEATURED.map((slug, i) => (
              <li key={slug} className={cn("min-w-0", BENTO[i], i === 0 && "sm:col-span-2")}>
                <ComponentCard meta={meta(slug)} prompt={buildPrompt(meta(slug))} headingLevel="h3" size={i === 0 ? "feature" : "default"} />
              </li>
            ))}
          </ul>
        </section>

        {/* ── 04 Index ─────────────────────────────────────────────────── */}
        <section aria-labelledby="index-title" className="pt-10 sm:pt-14">
          <SectionRail index="04" id="index-title" title="Index" meta={`${byCategory.length} categories`} />
          <ul className="mt-4 grid gap-x-6 md:grid-cols-2">
            {byCategory.map(({ id, label, items }, i) => (
              <IndexRow
                key={id}
                href={`/components/?c=${id}`}
                no={String(i + 1).padStart(2, "0")}
                label={label}
                count={String(items.length).padStart(2, "0")}
                note={items.map((m) => m.name).join(" · ")}
              />
            ))}
            <IndexRow href="/components/" no="∗" label="Everything" count={String(META.length)} note="The whole library, live." />
          </ul>
        </section>
      </div>

      {/* ── 05 Closing statement ──────────────────────────────────────── */}
      <section aria-labelledby="cta-title" className="relative mt-10 overflow-hidden border-t border-line sm:mt-14">
        <GridLines />
        <div className="relative mx-auto max-w-content px-2 py-10 sm:px-3 sm:py-14">
          <p className="label text-ink-2">
            <span className="nums">05</span>
            <span className="ml-2 text-ink">Start here</span>
          </p>
          <h2 id="cta-title" className="mt-4 text-mega">
            Pick one.
            <br />
            Copy.
            <br />
            <span className="font-medium">Paste.</span>
            <span aria-hidden="true" className="ml-[0.06em] inline-block h-[0.74em] w-[0.5em] translate-y-[0.04em] bg-ink" />
          </h2>
          <div className="mt-6 flex flex-col gap-3 border-t border-line pt-3 lg:flex-row lg:items-end lg:justify-between">
            <p className="max-w-[52ch] text-lede text-ink-2">
              {META.length} components. Free, no sign-up. Each prompt carries the full source, so your AI tool adds the component without redrawing it.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link href="/components/" className={buttonClasses({ variant: "primary", size: "lg" })}>
                Browse components
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
