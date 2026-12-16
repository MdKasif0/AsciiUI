import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CATEGORIES, META, type AsciiMeta } from "@/ascii/meta";
import { buildPrompt, readSource } from "@/lib/build-prompt";
import { pageMeta } from "@/lib/site";
import { Chip } from "@/components/ui/Chip";
import { ComponentCard } from "@/components/library/ComponentCard";
import { Playground } from "./Playground";
import { CodeTabs } from "./CodeTabs";

export const dynamicParams = false;

export function generateStaticParams() {
  return META.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: PageProps<"/components/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const meta = META.find((m) => m.slug === slug);
  return meta
    ? pageMeta({ title: `${meta.name} · ASCII ${CATEGORIES[meta.category].toLowerCase()}`, description: `${meta.description} Live preview, source and a copy-ready prompt.`, path: `/components/${meta.slug}/` })
    : {};
}

/** Same category first, then shared tags; ties keep library order. */
function related(meta: AsciiMeta, count = 3) {
  const score = (m: AsciiMeta) => (m.category === meta.category ? 10 : 0) + m.tags.filter((t) => meta.tags.includes(t)).length;
  return META.filter((m) => m.slug !== meta.slug)
    .map((m, i) => ({ m, s: score(m), i }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, count)
    .map(({ m }) => m);
}

export default async function ComponentPage({ params }: PageProps<"/components/[slug]">) {
  const { slug } = await params;
  const index = META.findIndex((m) => m.slug === slug);
  if (index < 0) notFound();
  const meta = META[index];
  const prev = META[(index - 1 + META.length) % META.length];
  const next = META[(index + 1) % META.length];
  const more = related(meta);

  // The preview renders src/ascii/<slug>.tsx; the prompt and Code tab read that same file.
  const source = readSource(slug);
  const prompt = buildPrompt(meta, source);

  return (
    <article className="mx-auto max-w-content px-2 py-6 sm:px-3 sm:py-8">
      <nav aria-label="Breadcrumb" className="label text-muted">
        <Link href="/components/" className="transition-colors duration-150 hover:text-text">
          Components
        </Link>
        <span aria-hidden="true"> / </span>
        <Link href={`/components/?c=${meta.category}`} className="transition-colors duration-150 hover:text-text">
          {CATEGORIES[meta.category]}
        </Link>
      </nav>

      <header className="mt-2 flex flex-col gap-2">
        <h1 className="text-hero-sm font-medium tracking-tight">{meta.name}</h1>
        <p className="max-w-[64ch] text-muted">{meta.description}</p>
        <ul className="flex flex-wrap gap-1" aria-label="Tags">
          {meta.tags.map((t) => (
            <li key={t}>
              <Chip>{t}</Chip>
            </li>
          ))}
        </ul>
      </header>

      <Playground slug={slug} name={meta.name} animated={meta.animated} className="mt-4" />
      <CodeTabs
        className="mt-3"
        name={meta.name}
        tabs={[
          { id: "prompt", label: "Prompt", text: prompt, hint: "Paste into your AI coding tool. It adds this exact file to your project." },
          { id: "code", label: "Code", text: source, hint: `src/ascii/${slug}.tsx · React only, no other dependencies` },
          { id: "usage", label: "Usage", text: meta.usage, hint: "Props shown with their example values" },
        ]}
      />

      <nav aria-label="Previous and next" className="mt-6 grid grid-cols-2 gap-2">
        <Link href={`/components/${prev.slug}/`} className="flex flex-col gap-[4px] border border-border p-2 transition-colors duration-150 hover:border-text active:bg-surface">
          <span className="label text-muted">← Previous</span>
          <span className="truncate">{prev.name}</span>
        </Link>
        <Link href={`/components/${next.slug}/`} className="flex flex-col items-end gap-[4px] border border-border p-2 text-right transition-colors duration-150 hover:border-text active:bg-surface">
          <span className="label text-muted">Next →</span>
          <span className="max-w-full truncate">{next.name}</span>
        </Link>
      </nav>

      <section aria-labelledby="related-title" className="mt-6">
        <h2 id="related-title" className="label mb-2 text-muted">
          Related components
        </h2>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {more.map((m) => (
            <li key={m.slug} className="min-w-0">
              <ComponentCard meta={m} prompt={buildPrompt(m)} headingLevel="h3" />
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
