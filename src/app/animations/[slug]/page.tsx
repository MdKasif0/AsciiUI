import { existsSync } from "node:fs";
import { LicenseLine } from "@/components/LicenseLine";
import { join } from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { pieceFiles } from "@/lib/animation-files";
import { pieceSlugs, readPieceDefaults, readPieceMeta, type ServerPieceMeta } from "@/lib/animation-meta";
import { ANIMATION_PAGES, animationJobPath, animationPage } from "@/lib/categories";
import { madeBy } from "@/lib/credits";
import { pieceDoc } from "@/lib/docs";
import { poster } from "@/lib/poster";
import { pieceSeo, posterAlt } from "@/lib/seo";
import { pageMeta, site } from "@/lib/site";
import { DetailJsonLd } from "@/components/JsonLd";
import { Reference } from "@/components/Reference";
import { AnimationJob } from "./AnimationJob";
import { Studio } from "./Studio";

export const dynamicParams = false;

/** Every piece, and every job (/animations/hero-backgrounds/). */
export function generateStaticParams() {
  return [...pieceSlugs(), ...Object.values(ANIMATION_PAGES).map((p) => p.slug)].map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/animations/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const job = animationPage(slug);
  if (job) return pageMeta({ title: ANIMATION_PAGES[job].title, description: ANIMATION_PAGES[job].description, path: animationJobPath(job) });
  if (!pieceSlugs().includes(slug)) return {};
  const m = readPieceMeta(slug);
  // The card and clip come from `pnpm posters` (public/social/animations); a piece without a clip has no og:video.
  const clip = existsSync(join(process.cwd(), "public", "social", "animations", `${slug}.mp4`));
  return pageMeta({
    ...pieceSeo(m), path: `/animations/${slug}/`, markdown: `/animations/${slug}.md`,
    image: { url: `/social/animations/${slug}.jpg`, width: 1200, height: 630, alt: posterAlt(m) },
    video: clip ? { url: `${site.url}/social/animations/${slug}.mp4`, width: 960, height: 504, type: "video/mp4" } : undefined,
  });
}

export default async function AnimationPage({ params }: PageProps<"/animations/[slug]">) {
  const { slug } = await params;
  const job = animationPage(slug);
  if (job) return <AnimationJob job={job} />;
  const all = pieceSlugs().map(readPieceMeta);
  const index = all.findIndex((m) => m.slug === slug);
  if (index < 0) notFound();
  const meta = all[index], prev = all[(index - 1 + all.length) % all.length], next = all[(index + 1) % all.length];
  const related = all.filter((m) => m.slug !== slug && m.job === meta.job).concat(all.filter((m) => m.slug !== slug && m.job !== meta.job)).slice(0, 3);
  // The stage renders src/animations/pieces/<slug>.tsx; the prompt and the Code tab carry that same file.
  const { files, component } = pieceFiles(slug), doc = pieceDoc(slug);

  const link = (m: ServerPieceMeta, label: string) => (
    <Link href={`/animations/${m.slug}/`} className="group flex flex-col gap-[2px] rounded-md border border-line bg-panel px-2 py-1.5 transition-colors duration-150 hover:border-ink-2">
      <span className="text-[13px] text-ink-2">{label}</span>
      <span className="text-[16px] text-ink group-hover:underline">{m.name}</span>
    </Link>
  );

  return (
    <article className="mx-auto max-w-[1440px] px-2 pt-4 pb-10 font-ui text-ink sm:px-3 sm:pt-6">
      <DetailJsonLd trail={[["Animations", "/animations/"], [meta.job, animationJobPath(meta.job)], [meta.name, `/animations/${slug}/`]]} name={meta.name} description={meta.description} tags={meta.tags} by={madeBy("animation", slug)}
        picture={{ src: poster(slug), alt: posterAlt(meta), ...(meta.aspect === "4 / 5" ? { width: 960, height: 1200 } : { width: 1200, height: 675 }) }} />
      <nav aria-label="Breadcrumb" className="text-[13px] text-ink-2">
        <Link href="/animations/" className="hover:text-ink hover:underline">Animations</Link>
        <span aria-hidden> / </span>
        <Link href={animationJobPath(meta.job)} className="hover:text-ink hover:underline">{meta.job}</Link>
      </nav>
      <h1 className="heading mt-1 text-[clamp(32px,4vw,52px)] leading-[1.05]">{meta.name}</h1>
      <LicenseLine kind="animation" slug={slug} className="mt-1" />
      <p className="mt-1 max-w-[70ch] text-[16px] leading-relaxed text-ink-2">{meta.description}</p>
      <Studio entry={{ meta, defaults: readPieceDefaults(slug) }} component={component} files={files} />
      <section aria-labelledby="props-title" className="mt-8 border-t border-line pt-4">
        <h2 id="props-title" className="heading text-[20px]">{meta.name} props</h2>
        <Reference doc={doc} />
      </section>
      <nav aria-label="More animations" className="mt-8 border-t border-line pt-4">
        <h2 className="heading text-[20px]">More for {meta.job.toLowerCase()}</h2>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">{related.map((m) => <div key={m.slug}>{link(m, m.use)}</div>)}</div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {link(prev, "Previous")}
          <div className="text-right">{link(next, "Next")}</div>
        </div>
      </nav>
    </article>
  );
}
