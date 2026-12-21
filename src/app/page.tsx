import Link from "next/link";
import { CATEGORIES, META, type AsciiCategory } from "@/ascii/meta";
import { buildPrompt } from "@/lib/build-prompt";
import { pieceFiles } from "@/lib/animation-files";
import { pieceSlugs, readPieceDefaults, readPieceMeta } from "@/lib/animation-meta";
import { buildAnimationPrompt } from "@/lib/animation-prompt";
import { pageMeta } from "@/lib/site";
import { cn } from "@/lib/cn";
import { HeroSpecimen, type SpecimenItem } from "@/components/home/HeroSpecimen";
import { TEMPLATES, templateBySlug } from "@/lib/templates";
import { TOOLS } from "@/lib/tools";
import { TemplateShowcase } from "@/components/home/TemplateShowcase";
import { LiveAnimation } from "@/components/home/LiveAnimation";
import { HowItWorks, type HowPiece } from "@/components/home/HowItWorks";
import { IndexSection } from "@/components/home/IndexSection";
import { PromptProof } from "@/components/home/PromptProof";
import { StartHere } from "@/components/home/StartHere";
import { SelectedComponents } from "@/components/home/SelectedComponents";

export const metadata = pageMeta({
  title: "AsciiUI — ASCII art components for your website",
  absoluteTitle: true,
  description: "Free, original ASCII art UI components. Copy a prompt, paste it into your AI coding tool, and ship the exact component in your own site.",
  path: "/",
});

/** The templates under the before and after, picked by hand. */
const SHOWN_TEMPLATES = ["standout-hero", "ride-hero"];

/** "Pick one. Copy. Paste.": nine scenes that fill a portrait frame and appear nowhere else on the page. */
const HOW = ["koi-pond", "balloon-canopy", "campfire", "ringed-planet", "pagoda-dusk", "lantern-bridge", "desert-highway", "solar-eclipse", "rocket-launch"];
const howPiece = (slug: string): HowPiece => {
  const { name, use } = readPieceMeta(slug), source = pieceFiles(slug).files.at(-1)!.source;
  const flat = source.replace(/\s+/g, " "), code = flat.slice(0, 5600).padEnd(5600, flat); // a short file starts over, so the picture is whole
  return { slug, name, use, lines: source.trimEnd().split("\n").length, code };
};

/** The prompt section: this animation, with these settings, inside the prompt that carries both. */
const SHOWCASE = "globe";
const SHOWCASE_SETTINGS = { lines: "#A8A399", arcColor: "#F6C21C", focus: 0.5, labels: false, spin: 12 };
/** "Selected components": six of the strongest, picked by hand. The first is shown large. */
const PICKS = ["orbiting-box", "candles", "ticket-stub", "stat-strip", "terminal-window", "block-banner"];

/** The component each category shows in the index. */
const INDEX_SHOW: Record<AsciiCategory, string> = {
  loaders: "line-spinner", text: "scramble-reveal", buttons: "bracket-button", cards: "terminal-demo", dividers: "wave-divider", empty: "not-found",
  data: "bar-chart", live: "bubble-plot", explain: "flow-map", lettering: "countdown", interface: "keycaps", forms: "date-picker",
};

/** The hero's facts row. Icons are drawn here on a 24-unit grid: brackets, a spark, a stack, a bolt. */
const FACTS = (components: number, animations: number) => [
  { title: `${components} Components`, note: "Ready to copy", icon: <><path d="M9 6 3.5 12 9 18" /><path d="M15 6l5.5 6-5.5 6" /></> },
  { title: `${animations} Animations`, note: "Heroes · Loaders · Brand", icon: <><path d="M11 4.5l1.4 5.1 5.1 1.4-5.1 1.4L11 17.5l-1.4-5.1L4.5 11l5.1-1.4z" /><path d="M18.5 3v4M16.5 5h4" /><path d="M18 16.5v3M16.5 18h3" /></> },
  { title: "React Only", note: "Single file per component", icon: <><path d="M12 3.5 21 8l-9 4.5L3 8z" /><path d="M3 12l9 4.5 9-4.5" /><path d="M3 16l9 4.5 9-4.5" /></> },
  { title: "MIT License", note: "Free for any project", icon: <path d="M13.5 2.5 5 13.5h6.5l-1 8 8.5-11h-6.5z" /> },
];

const meta = (slug: string) => META.find((m) => m.slug === slug)!;

/** The hero's live preview, in order: three templates, an animation and a component. Each line is its own. */
const ON_STAGE: [SpecimenItem["kind"], string][] = [
  ["template", "meadow-hero"],
  ["animation", "firefly-swarm"],
  ["template", "galleon-hero"],
  ["template", "ink-hero"],
  ["component", "job-queue"],
];
const specimen = (): SpecimenItem[] =>
  ON_STAGE.map(([kind, slug]) => {
    if (kind === "template") {
      const t = TEMPLATES.find((x) => x.slug === slug)!;
      return { kind, slug, name: t.name, note: t.use, href: `/templates/${slug}/` };
    }
    if (kind === "animation") {
      const m = readPieceMeta(slug);
      return { kind, slug, name: m.name, note: m.use, href: `/animations/${slug}/` };
    }
    // A component's description can run long: keep its first clauses, up to 70 characters, so the stage keeps its room.
    const m = meta(slug), d = m.description, cut = d.length > 70 ? d.lastIndexOf(", ", 70) : -1;
    return { kind, slug, name: m.name, note: cut > 0 ? `${d.slice(0, cut)}.` : d, href: `/components/${slug}/` };
  });


export default function Home() {
  const medusa = readPieceMeta("medusa");
  const showcase = readPieceMeta(SHOWCASE);
  const cabin = readPieceMeta("cabin-sunset");
  const pieces = pieceSlugs().map(readPieceMeta);
  return (
    <>
      {/* ── Hero: a terminal on an editorial grid. Index strip, prompt headline, live preview, facts. ── */}
      <section className="hero-dots relative overflow-hidden border-b border-line">
        <div className="relative mx-auto max-w-content bg-stage px-2 font-mono sm:px-3">
          <div className="flex items-center justify-between gap-2 border-b border-line py-2 text-[13px] text-ink sm:text-[14px]">
            <span className="nums">Index 01 – {META.length}</span>
            <span aria-hidden="true" className="hidden text-ink-2 md:inline">|</span>
            <span className="hidden md:inline">React only · No dependencies · MIT License</span>
            <span aria-hidden="true" className="hidden text-ink-2 md:inline">|</span>
            <span>Free · No sign-up</span>
          </div>

          <div className="grid gap-6 pt-5 pb-6 sm:pt-8 lg:grid-cols-12 lg:gap-4 lg:pb-8">
            <div className="flex flex-col justify-center lg:col-span-6">
              <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-[12px] sm:gap-x-2">
                <span aria-hidden="true" className="heading pt-[0.15em] text-[clamp(28px,3.4vw,48px)] leading-[1.15] text-accent">&gt;</span>
                <h1 className="heading text-[clamp(36px,4.6vw,66px)] leading-[1.08] text-balance">
                  <span className="text-accent">ASCII</span> art components and animations for your website.<span aria-hidden="true" className="cursor-blink ml-[0.1em]" />
                </h1>
                <p className="col-start-2 mt-3 max-w-[52ch] text-[15px] leading-[1.75] text-ink-2 sm:text-[16px]">
                  A library of original, ready-to-use ASCII UI components and animations. Copy a prompt, paste it into your AI tool, and ship it in minutes.
                </p>
                <div className="col-start-2 mt-4 flex flex-wrap gap-2">
                  <Link href="/components/" className="hero-btn bg-accent text-stage hover:bg-accent/85">
                    <span aria-hidden="true">[</span> Browse Components <span aria-hidden="true">→ ]</span>
                  </Link>
                  <Link href="/animations/" className="hero-btn border border-ink text-ink hover:bg-panel">
                    <span aria-hidden="true">[</span> Explore Animations <span aria-hidden="true">]</span>
                  </Link>
                </div>
              </div>
            </div>
            <HeroSpecimen items={specimen()} className="lg:col-span-6 lg:self-stretch" />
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
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 shrink-0 text-accent sm:size-5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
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

      <TemplateShowcase
        total={TEMPLATES.length}
        compare={{
          slug: "dusk-hero", name: templateBySlug("dusk-hero")!.name, note: "The picture it began as, and the same picture in ASCII. Drag the line.",
          src: "/media/lantern-isle-photo.webp", alt: "A lantern-lit island with a stone arch and a tree on a still lake at dusk",
        }}
        items={SHOWN_TEMPLATES.map((slug) => {
          const t = templateBySlug(slug)!;
          return { slug, name: t.name, note: t.use.split(": ").pop()!.replace(/^./, (c) => c.toUpperCase()) };
        })}
      />

      {/* ── Animations: one line, one button and one piece on the bare black, then the tools in a single row. ── */}
      <section aria-labelledby="animations-title" className="hero-dots mt-10 border-y border-line lg:mt-[128px]">
        <div className="mx-auto max-w-content bg-stage px-2 font-mono sm:px-3">
          <div className="relative lg:flex lg:min-h-[640px] lg:items-center">
            <div className="relative z-10 max-w-[440px] pt-8 lg:py-10">
              <h2 id="animations-title" className="heading text-[clamp(40px,4.6vw,66px)] leading-[1.05]">
                ASCII that <span className="text-accent">moves</span>.
              </h2>
              <p className="mt-3 text-[15px] leading-[1.75] text-ink-2 sm:text-[16px]">
                {pieces.length} animated pieces for real pages: hero backgrounds, logos, loaders and 404s.
              </p>
              <Link href="/animations/" className="hero-btn mt-5 bg-accent text-stage hover:bg-accent/85">
                <span aria-hidden="true">[</span> Browse Animations <span aria-hidden="true">→ ]</span>
              </Link>
            </div>
            <LiveAnimation slug="medusa" name={medusa.name} use={medusa.use} focus={0.56} className="relative h-[452px] pb-5 lg:absolute lg:inset-y-0 lg:right-0 lg:left-[40%] lg:h-auto lg:pb-0" />
          </div>

          <div className="flex flex-col gap-1 border-t border-line py-4 text-[14px] sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:text-[15px]">
            <p className="leading-[1.75] text-ink-2">Make your own: {TOOLS.length} free tools turn your words, pictures and clips into ASCII art.</p>
            <Link href="/tools/" className="inline-flex h-4 shrink-0 items-center gap-[0.6ch] self-start text-ink underline-offset-4 hover:underline sm:self-auto">
              <span aria-hidden="true">[</span> Open the Tools <span aria-hidden="true">→ ]</span>
            </Link>
          </div>
        </div>
      </section>

      <HowItWorks pieces={HOW.map(howPiece)} components={META.length} animations={pieceSlugs().length} />

      <PromptProof
        slug={SHOWCASE} name={showcase.name} use={showcase.use} settings={SHOWCASE_SETTINGS}
        prompt={buildAnimationPrompt({
          slug: SHOWCASE, name: showcase.name, job: showcase.job, ...pieceFiles(SHOWCASE), settings: SHOWCASE_SETTINGS,
          defaults: { ...readPieceDefaults(SHOWCASE), preset: showcase.defaultPreset },
        })}
      />

      <SelectedComponents cards={PICKS.map((slug) => ({ slug, name: meta(slug).name, prompt: buildPrompt(meta(slug)) }))} />

      <IndexSection
        entries={[
          ...(Object.keys(CATEGORIES) as AsciiCategory[]).map((id) => ({
            href: `/components/?c=${id}`, name: CATEGORIES[id], count: META.filter((m) => m.category === id).length, show: INDEX_SHOW[id], showName: meta(INDEX_SHOW[id]).name,
          })),
          { href: "/components/", name: "Everything", count: META.length, show: "wave-bars", showName: meta("wave-bars").name },
        ]}
      />

      <StartHere slug="cabin-sunset" name={cabin.name} use={cabin.use} />
    </>
  );
}
