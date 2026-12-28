import { CATEGORIES, META, type AsciiCategory } from "@/ascii/meta";
import { buildPrompt } from "@/lib/build-prompt";
import { pieceFiles } from "@/lib/animation-files";
import { pieceSlugs, readPieceDefaults, readPieceMeta } from "@/lib/animation-meta";
import { buildAnimationPrompt } from "@/lib/animation-prompt";
import { pageMeta } from "@/lib/site";
import { cn } from "@/lib/cn";
import { HeroWorlds, type World } from "@/components/home/HeroWorlds";
import { TEMPLATES, templateBySlug } from "@/lib/templates";
import { TOOLS } from "@/lib/tools";
import { TemplateShowcase } from "@/components/home/TemplateShowcase";
import { AnimationsSection } from "@/components/home/AnimationsSection";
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
const SHOWN_TEMPLATES = ["glow-hero", "alpine-hero"];

/** "Pick one. Copy. Paste.": eight painted scenes that appear nowhere else on the page, where the subject of each is, in % across, and which are pale. */
const HOW: [slug: string, at: number, pale?: boolean][] = [
  ["quiet-coast", 62], ["grumpy-pup", 50], ["dune-eclipse", 50], ["ramen-bowl", 52, true], ["glass-mind", 52, true], ["glass-tiles", 45, true], ["track-bike", 50, true], ["marble-arch", 100, true],
];
const howPiece = ([slug, at, pale]: (typeof HOW)[number]): HowPiece => {
  const { name, use } = readPieceMeta(slug), source = pieceFiles(slug).files.at(-1)!.source;
  const flat = source.replace(/\s+/g, " "), code = flat.slice(0, 5700).padEnd(5700, flat); // a short file starts over, so the picture is whole
  return { slug, name, use, at, pale, lines: source.trimEnd().split("\n").length, code };
};

/** The prompt section: this animation, with these settings, inside the prompt that carries both. */
const SHOWCASE = "record-player";
const SHOWCASE_SETTINGS = { colour: "#F6C21C" };
/** "Selected components": seven of the finest, picked by hand, in the order of the wall's cells. */
const PICKS = ["seat-map", "weather-card", "password-field", "payment-card", "audio-player", "sankey-chart", "color-picker"];
/** Shown but not usable here: nobody should type a password or a card number into a home page. */
const SHOW_ONLY = ["password-field", "payment-card"];

/** The component each category shows in the index, none of them seen elsewhere on this page. Some take a colour, and a larger size. */
const INDEX_SHOW: Record<AsciiCategory, [slug: string, color?: string, maxFont?: number]> = {
  loaders: ["bouncing-ball", "#F6C21C"], text: ["glitch-text", "#F6C21C", 96], buttons: ["slide-button"], cards: ["pricing-card"], dividers: ["scissors-cut-line", "#F6C21C"], empty: ["empty-inbox"],
  data: ["donut-chart"], live: ["process-monitor"], explain: ["org-chart"], lettering: ["display-title"], interface: ["avatar-group"], forms: ["star-rating"],
};

/** The hero's facts row. Icons are drawn here on a 24-unit grid: brackets, a spark, a stack, a bolt. */
const FACTS = (components: number, animations: number) => [
  { title: `${components} Components`, note: "Ready to copy", icon: <><path d="M9 6 3.5 12 9 18" /><path d="M15 6l5.5 6-5.5 6" /></> },
  { title: `${animations} Animations`, note: "Heroes · Loaders · Brand", icon: <><path d="M11 4.5l1.4 5.1 5.1 1.4-5.1 1.4L11 17.5l-1.4-5.1L4.5 11l5.1-1.4z" /><path d="M18.5 3v4M16.5 5h4" /><path d="M18 16.5v3M16.5 18h3" /></> },
  { title: "React Only", note: "Single file per component", icon: <><path d="M12 3.5 21 8l-9 4.5L3 8z" /><path d="M3 12l9 4.5 9-4.5" /><path d="M3 16l9 4.5 9-4.5" /></> },
  { title: "MIT License", note: "Free for any project", icon: <path d="M13.5 2.5 5 13.5h6.5l-1 8 8.5-11h-6.5z" /> },
];

const meta = (slug: string) => META.find((m) => m.slug === slug)!;

/** The worlds behind the hero's headline, in the owner's order: each a template's own scene. */
const WORLDS: Record<string, Pick<World, "veil" | "light" | "deep">> = {
  "pond-hero": { veil: "#02140E" },
  "valley-hero": { veil: "#EAF1FA", light: true },
  "shield-hero": { veil: "#050A18" },
  "river-hero": { veil: "#FBF0DC", light: true },
  "park-hero": { veil: "#04264C", deep: true },
};
const worlds = (): World[] => Object.entries(WORLDS).map(([slug, look]) => {
  const t = templateBySlug(slug)!;
  return { slug, name: t.name, piece: t.piece, ...look };
});

export default function Home() {
  const earth = readPieceMeta("orbit-earth");
  const showcase = readPieceMeta(SHOWCASE);
  const finale = readPieceMeta("tokyo-fireworks");
  return (
    <>
      {/* ── Hero: one headline, and behind it one template's world after another. Then the facts. ── */}
      <HeroWorlds worlds={worlds()} />
      <div className="hero-dots border-b border-line">
        <div className="mx-auto max-w-content bg-stage px-2 font-mono sm:px-3">
          {/* Four facts, each true by construction: counts come from the sources. */}
          <div className="relative">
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
      </div>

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

      {/* ── Animations: a second hero. The Earth turns over the whole screen, under the headline. ── */}
      <AnimationsSection slug="orbit-earth" name={earth.name} use={earth.use} animations={pieceSlugs().length} tools={TOOLS.length} />

      <HowItWorks pieces={HOW.map(howPiece)} components={META.length} animations={pieceSlugs().length} />

      <PromptProof
        slug={SHOWCASE} name={showcase.name} use={showcase.use} settings={SHOWCASE_SETTINGS}
        prompt={buildAnimationPrompt({
          slug: SHOWCASE, name: showcase.name, job: showcase.job, ...pieceFiles(SHOWCASE), settings: SHOWCASE_SETTINGS,
          defaults: { ...readPieceDefaults(SHOWCASE), preset: showcase.defaultPreset },
        })}
      />

      <SelectedComponents cards={PICKS.map((slug) => ({ slug, name: meta(slug).name, prompt: buildPrompt(meta(slug)), show: SHOW_ONLY.includes(slug) }))} />

      <IndexSection
        entries={[
          ...(Object.keys(CATEGORIES) as AsciiCategory[]).map((id) => ({
            href: `/components/?c=${id}`, name: CATEGORIES[id], count: META.filter((m) => m.category === id).length, show: INDEX_SHOW[id][0], color: INDEX_SHOW[id][1], maxFont: INDEX_SHOW[id][2], showName: meta(INDEX_SHOW[id][0]).name,
          })),
          { href: "/components/", name: "Everything", count: META.length, show: "treemap", showName: meta("treemap").name },
        ]}
      />

      <StartHere slug="tokyo-fireworks" name={finale.name} use={finale.use} />
    </>
  );
}
