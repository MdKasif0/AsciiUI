import Link from "next/link";
import { CATEGORIES, META, type AsciiCategory } from "@/ascii/meta";
import { buildPrompt, readSource } from "@/lib/build-prompt";
import { pieceSlugs, readPieceDefaults, readPieceMeta } from "@/lib/animation-meta";
import { pageMeta } from "@/lib/site";
import { cn } from "@/lib/cn";
import { buttonClasses } from "@/components/ui/Button";
import { CopyButton } from "@/components/CopyButton";
import { ArtPreview } from "@/components/library/ArtPreview";
import { ComponentCard, hairlineGrid } from "@/components/library/ComponentCard";
import { HeroSpecimen } from "@/components/home/HeroSpecimen";
import { LiveAnimation } from "@/components/home/LiveAnimation";
import { PromptLines } from "@/components/home/PromptLines";
import { HowItWorks } from "@/components/home/HowItWorks";
import { CropMarks, GridLines, SectionRail } from "@/components/editorial/Editorial";
import { Masthead } from "@/components/editorial/Masthead";

export const metadata = pageMeta({
  title: "AsciiUI — ASCII art components for your website",
  absoluteTitle: true,
  description: "Free, original ASCII art UI components. Copy a prompt, paste it into your AI coding tool, and ship the exact component in your own site.",
  path: "/",
});

const SHOWCASE = "wave-bars";
/** Bento order: one tall feature, then five. */
const FEATURED = ["orbiting-box", "scramble-reveal", "ticket-stub", "box-card", "loading-button", "terminal-window"];
const BENTO = ["lg:col-span-7 lg:row-span-2", "lg:col-span-5", "lg:col-span-5", "lg:col-span-4", "lg:col-span-4", "lg:col-span-4"];


/** The hero's facts row. Icons are drawn here on a 24-unit grid: brackets, a spark, a stack, a bolt. */
const FACTS = (components: number, animations: number) => [
  { title: `${components} Components`, note: "Ready to copy", icon: <><path d="M9 6 3.5 12 9 18" /><path d="M15 6l5.5 6-5.5 6" /></> },
  { title: `${animations} Animations`, note: "Heroes · Loaders · Brand", icon: <><path d="M11 4.5l1.4 5.1 5.1 1.4-5.1 1.4L11 17.5l-1.4-5.1L4.5 11l5.1-1.4z" /><path d="M18.5 3v4M16.5 5h4" /><path d="M18 16.5v3M16.5 18h3" /></> },
  { title: "React Only", note: "Single file per component", icon: <><path d="M12 3.5 21 8l-9 4.5L3 8z" /><path d="M3 12l9 4.5 9-4.5" /><path d="M3 16l9 4.5 9-4.5" /></> },
  { title: "MIT License", note: "Free for any project", icon: <path d="M13.5 2.5 5 13.5h6.5l-1 8 8.5-11h-6.5z" /> },
];

/** The animations section's four ways in. Counts come from the sources; icons are drawn here on a 32-unit grid. */
const WAYS_IN = (backgrounds: number, loaders: number, components: number, animations: number) => [
  { title: "Loaders", count: loaders, href: "/components/?c=loaders", icon: <circle cx="16" cy="16" r="9" strokeDasharray="0.1 3.4" strokeWidth="2.2" /> },
  { title: "Backgrounds", count: backgrounds, href: "/animations/?j=hero", icon: <path d="M6 11V6h5M21 6h5v5M26 21v5h-5M11 26H6v-5" /> },
  { title: "UI Components", count: components, href: "/components/", icon: <><rect x="10" y="11" width="17" height="13" rx="1" /><path d="M7 21V9a1 1 0 0 1 1-1h15" /><path d="M10 14.5h17" /></> },
  { title: "Animations", count: animations, href: "/animations/", icon: <path d="M6 9l6 6-6 6M15 23h11" /> },
];

/** The converter card's drawing: original line art, a ridge, two stands of pines and a moon. */
const SCENE = [
  "                           .--.  ",
  "            /\\            (    ) ",
  "     /\\   /  \\  /\\        `--'  ",
  "    /  \\_/    \\/  \\_/\\          ",
  "  /\\    /\\           \\     /\\  /\\ ",
  " /||\\  /||\\  ------------ /||\\/||\\",
  "  ||    ||                  ||  || ",
].join("\n");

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
  const showcase = meta(SHOWCASE);
  const medusa = readPieceMeta("medusa");
  // The piece's own caption, "Medusa / field study 01", less the name the bar already shows.
  const medusaNote = String(readPieceDefaults("medusa").caption ?? "").split(" / ").pop()!.replace(/^./, (c) => c.toUpperCase());
  const pieces = pieceSlugs().map(readPieceMeta);
  const heroCount = pieces.filter((m) => m.job === "Hero backgrounds").length;
  // Loaders on both shelves: the components in Loaders and the pieces for transitions and loaders.
  const loaderCount = META.filter((m) => m.category === "loaders").length + pieces.filter((m) => m.job === "Transitions and loaders").length;
  const showcaseSource = readSource(SHOWCASE);
  const showcasePrompt = buildPrompt(showcase, showcaseSource);
  const byCategory = (Object.keys(CATEGORIES) as AsciiCategory[]).map((id) => ({ id, label: CATEGORIES[id], items: META.filter((m) => m.category === id) }));

  return (
    <>
      {/* ── Hero: a terminal on an editorial grid. Index strip, framed masthead, prompt headline, live preview, facts. ── */}
      <section className="hero-dots relative overflow-hidden border-b border-line">
        <div className="relative mx-auto max-w-content bg-stage px-2 font-mono sm:px-3">
          <div className="flex items-center justify-between gap-2 border-b border-line py-2 text-[13px] text-ink sm:text-[14px]">
            <span className="nums">Index 01 – {META.length}</span>
            <span aria-hidden="true" className="hidden text-ink-2 md:inline">|</span>
            <span className="hidden md:inline">React only · No dependencies · MIT License</span>
            <span aria-hidden="true" className="hidden text-ink-2 md:inline">|</span>
            <span>Free · No sign-up</span>
          </div>

          <div className="grid gap-6 pt-5 pb-6 sm:pt-8 lg:grid-cols-12 lg:gap-6 lg:pb-8">
            <div className="flex flex-col lg:col-span-6">
              {/* The logotype in a dashed frame, with corner brackets outside it. */}
              <div className="relative p-[12px] sm:p-2">
                {(["tl", "tr", "bl", "br"] as const).map((at) => <span key={at} aria-hidden="true" data-at={at} className="hero-corner" />)}
                <div className="rounded-[6px] border border-dashed border-ink-2 px-1 py-[12px] sm:px-2 sm:py-2">
                  <Masthead max={64} className="text-ink" />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-[12px] sm:mt-5 sm:gap-x-2">
                <span aria-hidden="true" className="heading pt-[0.15em] text-[clamp(24px,2.6vw,36px)] leading-[1.15] text-ink-2">&gt;</span>
                <h1 className="heading text-[clamp(32px,3.6vw,52px)] leading-[1.12] text-balance">
                  ASCII art components and animations for your website.<span aria-hidden="true" className="cursor-blink ml-[0.1em]" />
                </h1>
                <p className="col-start-2 mt-3 max-w-[52ch] text-[15px] leading-[1.75] text-ink-2 sm:text-[16px]">
                  A library of original, ready-to-use ASCII UI components and animations. Copy a prompt, paste it into your AI tool, and ship it in minutes.
                </p>
                <div className="col-start-2 mt-4 flex flex-wrap gap-2">
                  <Link href="/components/" className="hero-btn bg-ink text-stage hover:bg-ink/85">
                    <span aria-hidden="true">[</span> Browse Components <span aria-hidden="true">→ ]</span>
                  </Link>
                  <Link href="/animations/" className="hero-btn border border-ink text-ink hover:bg-panel">
                    <span aria-hidden="true">[</span> Explore Animations <span aria-hidden="true">]</span>
                  </Link>
                </div>
              </div>
            </div>
            <HeroSpecimen className="lg:col-span-6 lg:self-stretch" />
          </div>

          {/* Four facts, each true by construction: counts come from the sources. */}
          <div className="relative border-t border-line">
            <span aria-hidden="true" className="absolute -top-[9px] -left-[5px] text-[14px] leading-none text-ink-2">+</span>
            <span aria-hidden="true" className="absolute -top-[9px] -right-[5px] text-[14px] leading-none text-ink-2">+</span>
            <ul className="grid sm:grid-cols-2 lg:grid-cols-4">
              {FACTS(META.length, pieceSlugs().length).map((f, n) => (
                <li key={f.title} className={cn(
                  "flex items-center gap-2 border-line py-2 sm:py-3 lg:justify-center lg:border-t-0 lg:py-4",
                  n > 0 && "border-t",
                  n === 1 && "sm:border-t-0",
                  n % 2 === 1 && "sm:border-l sm:pl-2",
                  n === 2 && "lg:border-l lg:pl-2",
                )}>
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 shrink-0 text-ink sm:size-5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                    {f.icon}
                  </svg>
                  <div className="min-w-0">
                    <p className="text-[15px] text-ink sm:text-[17px]">{f.title}</p>
                    <p className="text-[12px] text-ink-2 sm:text-[14px]">{f.note}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ── Animations: a pitch, four ways in, one piece live in a window, and the converter. ── */}
      <section aria-labelledby="animations-title" className="hero-dots border-b border-line">
        <div className="mx-auto max-w-content bg-stage px-2 font-mono sm:px-3">
          <div className="grid gap-6 pt-8 pb-6 lg:grid-cols-12 lg:gap-6 lg:pt-10">
            <div className="flex min-w-0 flex-col lg:col-span-6">
              <div className="flex items-center gap-2 text-[14px] text-ink sm:text-[15px]">
                <span className="inline-flex shrink-0 items-center gap-[12px] font-medium tracking-[0.04em]">
                  <span aria-hidden="true">[</span> ANIMATIONS <span aria-hidden="true">]</span>
                </span>
                <span aria-hidden="true" className="h-px flex-1 bg-ink/60" />
              </div>
              <h2 id="animations-title" className="heading mt-4 text-[clamp(36px,3.6vw,52px)] leading-[1.05]">
                AsciiUI Components <br className="hidden sm:block" />&amp; Animations<span aria-hidden="true" className="cursor-blink ml-[0.12em]" />
              </h2>
              <p className="mt-3 max-w-[50ch] text-[15px] leading-[1.75] text-ink-2 sm:text-[16px]">
                Animated pieces for real pages: hero backgrounds, logos, loaders and 404s. Change the look, then copy a prompt with your settings.
              </p>
              <ul className="mt-4 grid grid-cols-2 gap-[12px] sm:grid-cols-4">
                {WAYS_IN(heroCount, loaderCount, META.length, pieceSlugs().length).map((w) => (
                  <li key={w.title}>
                    <Link href={w.href} className="flex h-full flex-col items-center gap-1 rounded-[6px] border border-ink/60 px-1 pt-2 pb-[12px] text-center transition-colors duration-150 hover:bg-panel active:bg-panel">
                      <svg aria-hidden="true" viewBox="0 0 32 32" className="size-5 text-ink" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
                        {w.icon}
                      </svg>
                      <span className="text-[14px] text-ink sm:text-[15px]">{w.title}</span>
                      <span className="nums text-[13px] text-ink-2 sm:text-[14px]">{w.count}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/animations/" className="hero-btn bg-ink text-stage hover:bg-ink/85">
                  <span aria-hidden="true">[</span> Browse Animations <span aria-hidden="true">→ ]</span>
                </Link>
                <Link href="/components/" className="hero-btn border border-ink text-ink hover:bg-panel">
                  <span aria-hidden="true">[</span> View Components <span aria-hidden="true">]</span>
                </Link>
              </div>
            </div>
            <LiveAnimation slug="medusa" name={medusa.name} use={medusa.use} note={medusaNote} className="min-w-0 lg:col-span-6" />
          </div>

          {/* The converter, as a card under a ruled line. */}
          <div className="relative border-t border-line pt-3 pb-8 lg:pb-10">
            <span aria-hidden="true" className="absolute -top-[9px] -left-[5px] text-[14px] leading-none text-ink-2">+</span>
            <span aria-hidden="true" className="absolute -top-[9px] -right-[5px] text-[14px] leading-none text-ink-2">+</span>
            <div className="grid items-center gap-3 rounded-[8px] border border-ink/60 p-2 sm:p-3 lg:grid-cols-[auto_1px_minmax(0,1fr)_auto] lg:gap-4">
              <div aria-hidden="true" inert className="hidden border border-dashed border-ink-2 px-2 py-[12px] sm:block lg:self-stretch">
                <pre className="ascii text-[12px] text-ink lg:text-[13px]">{SCENE}</pre>
              </div>
              <span aria-hidden="true" className="hidden h-[64px] w-px bg-line lg:block" />
              <div className="min-w-0">
                <p className="inline-flex items-center gap-[12px] text-[14px] font-medium tracking-[0.04em] text-ink sm:text-[15px]">
                  <span aria-hidden="true">[</span> IMAGE → ASCII <span aria-hidden="true">]</span>
                </p>
                <p className="mt-1 max-w-[64ch] text-[13px] leading-[1.8] text-ink-2 sm:text-[14px]">
                  Have a picture or a short clip? Turn it into ASCII art in your browser, in ten glyph styles. Your file never leaves your device.
                </p>
              </div>
              <Link href="/convert/" className="hero-btn justify-self-start bg-ink text-stage hover:bg-ink/85 lg:justify-self-end">
                <span aria-hidden="true">[</span> Convert an Image to ASCII <span aria-hidden="true">→ ]</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <HowItWorks components={META.length} animations={pieceSlugs().length} />

      <div className="mx-auto max-w-content px-2 sm:px-3">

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
          <h2 id="cta-title" className="heading mt-4 text-mega">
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
