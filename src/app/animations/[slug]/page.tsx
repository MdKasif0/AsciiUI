import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { pieceFiles } from "@/lib/animation-files";
import { pieceSlugs, readPieceMeta, type ServerPieceMeta } from "@/lib/animation-meta";
import { pageMeta } from "@/lib/site";
import { Studio } from "./Studio";

export const dynamicParams = false;

export function generateStaticParams() {
  return pieceSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/animations/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  if (!pieceSlugs().includes(slug)) return {};
  const m = readPieceMeta(slug);
  return pageMeta({ title: `${m.name} · animated ASCII`, description: `${m.description} Live, with every setting, and a prompt that carries them.`, path: `/animations/${slug}/` });
}

/** Library order for previous and next; related pieces do the same job. */
const ORDER = ["fluid-hero", "aurora-ribbon", "koi-pond", "terrain-wave", "horizon-grid", "medusa", "globe", "pagoda-dusk", "torus-knot", "solar-eclipse", "ascii-video", "ascii-image", "logo-3d", "wordmark-assemble", "scramble-reveal", "orbit-loader", "pulse-wave", "text-effect", "signal-lost", "flashlight", "magnetic-field", "firefly-swarm"];

export default async function AnimationPage({ params }: PageProps<"/animations/[slug]">) {
  const { slug } = await params;
  const all = pieceSlugs().sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99)).map(readPieceMeta);
  const index = all.findIndex((m) => m.slug === slug);
  if (index < 0) notFound();
  const meta = all[index], prev = all[(index - 1 + all.length) % all.length], next = all[(index + 1) % all.length];
  const related = all.filter((m) => m.slug !== slug && m.job === meta.job).concat(all.filter((m) => m.slug !== slug && m.job !== meta.job)).slice(0, 3);
  // The stage renders src/animations/pieces/<slug>.tsx; the prompt and the Code tab carry that same file.
  const { files, component } = pieceFiles(slug);

  const link = (m: ServerPieceMeta, label: string) => (
    <Link href={`/animations/${m.slug}/`} className="group flex flex-col gap-[2px] border border-line bg-panel px-2 py-1.5 transition-colors duration-150 hover:border-ink-2">
      <span className="text-[13px] text-ink-2">{label}</span>
      <span className="text-[16px] text-ink group-hover:underline">{m.name}</span>
    </Link>
  );

  return (
    <article className="mx-auto max-w-[1440px] px-2 pt-4 pb-10 font-ui text-ink sm:px-3 sm:pt-6">
      <nav aria-label="Breadcrumb" className="text-[13px] text-ink-2">
        <Link href="/animations/" className="hover:text-ink hover:underline">Animations</Link>
        <span aria-hidden> / </span>
        <span>{meta.job}</span>
      </nav>
      <h1 className="mt-1 text-[clamp(32px,4vw,52px)] leading-[1.05] font-medium tracking-[-0.02em]">{meta.name}</h1>
      <p className="mt-1 max-w-[70ch] text-[16px] leading-relaxed text-ink-2">{meta.description}</p>
      <Studio slug={slug} component={component} files={files} />
      <nav aria-label="More animations" className="mt-8 border-t border-line pt-4">
        <h2 className="text-[20px] font-medium">More for {meta.job.toLowerCase()}</h2>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">{related.map((m) => <div key={m.slug}>{link(m, m.use)}</div>)}</div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {link(prev, "Previous")}
          <div className="text-right">{link(next, "Next")}</div>
        </div>
      </nav>
    </article>
  );
}
