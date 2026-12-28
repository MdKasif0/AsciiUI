import type { Metadata } from "next";
import { BrandStage } from "@/components/page/BrandStage";
import { Columns, PageBody, PageButton, PageHead, PageSection, PictureCards, Rows, TextLink } from "@/components/page/Page";
import { poster } from "@/lib/poster";
import { Scene } from "@/components/page/Scene";
import { readPieceMeta } from "@/lib/animation-meta";
import { CUSTOM_URL } from "@/lib/showcase";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "Custom ASCII hero for your brand",
  description: "An original ASCII hero made for your brand: your logo, product or scene drawn live in text characters, ready for React or any site.",
  path: "/custom/",
});

const GET = [
  ["Made for you", "An original piece built around your logo, product or idea, drawn live in text characters. Not a recoloured library piece."],
  ["Your look", "Glyph style, palette and motion tuned to your brand, with presets for light and dark pages."],
  ["Ready to ship", "One React file on the same runtime as the library, plus a script-tag version for Webflow, Framer or WordPress."],
  ["The details done", "A poster frame, reduced-motion support, a pause control and a check on phones."],
] as const;

const STEPS = [
  ["Brief", "You open a request and we talk it through there: what it shows, where it runs, when you need it."],
  ["First look", "A still frame of the direction, usually within a few days, before any motion."],
  ["Motion", "The piece running on your page or a preview, then a round or two of changes."],
  ["Handover", "The files, the usage and a short note on its props. It's yours, under the MIT licence."],
] as const;

/** Library pieces that show what a custom one can be: a place, a product, a character. */
const HAND = ["little-town", "record-player", "good-dog"];

export default function CustomPage() {
  const logo = readPieceMeta("logo-3d"), sky = readPieceMeta("aurora-range");
  return (
    <PageBody>
      <PageHead
        title={<>A hero no one else <span className="text-accent">has</span>.</>}
        lede="The library is free. When you want something made only for your brand, we draw it for you: your logo, product or scene, live in text characters."
      >
        <PageButton href={CUSTOM_URL}>Request a Custom Hero</PageButton>
      </PageHead>

      <div className="mt-6 lg:mt-7"><BrandStage name={logo.name} use={logo.use} /></div>
      <p className="mx-auto mt-3 max-w-[64ch] text-center text-[15px] leading-[1.7] text-balance text-ink-2 sm:text-[16px]">
        This one is a library piece, and it&apos;s <TextLink href="/animations/logo-3d/">free to copy</TextLink>. A custom hero starts where it stops.
      </p>

      <PageSection id="hand" wide title={<>The same <span className="text-accent">hand</span></>} lede="Three from the library, so you can see the standard. Yours starts from a blank page.">
        <PictureCards items={HAND.map((slug) => readPieceMeta(slug)).map((m) => ({
          href: `/animations/${m.slug}/`, name: m.name, note: `${m.use}.`,
          // eslint-disable-next-line @next/next/no-img-element -- a static export: posters are plain WebP files
          picture: <img src={poster(m.slug)} alt="" width={1200} height={675} loading="lazy" />,
        }))} />
      </PageSection>

      <PageSection id="get" title="What you get">
        <Rows rows={GET} />
      </PageSection>

      <PageSection id="steps" wide title="From brief to handover" lede="Most take one to two weeks. The price depends on the piece and is agreed before any work starts.">
        <Columns items={STEPS} ordered />
      </PageSection>

      <section aria-labelledby="start" className="mt-10 lg:mt-[144px]">
        <Scene slug="aurora-range" name={sky.name} use={sky.use} settings={{ safeArea: { x: 12, y: 8, w: 76, h: 46 } }} className="h-[560px] sm:h-[620px]">
          <h2 id="start" className="heading mt-8 text-[clamp(46px,6vw,88px)] leading-[0.92] text-balance">Tell us what it should <span className="text-accent">show</span>.</h2>
          <p className="mt-2 mb-3 max-w-[56ch] text-[16px] leading-[1.7] text-balance">
            Requests go through a short form on GitHub, and we reply there. It&apos;s public, so leave out anything confidential.
          </p>
          <PageButton href={CUSTOM_URL}>Request a Custom Hero</PageButton>
        </Scene>
      </section>
    </PageBody>
  );
}
