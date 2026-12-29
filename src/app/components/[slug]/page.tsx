import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CATEGORIES, META, type AsciiMeta } from "@/ascii/meta";
import { buildPrompt, readSource } from "@/lib/build-prompt";
import { COMPONENT_PAGES, componentCategoryPath, componentPage } from "@/lib/categories";
import { madeBy } from "@/lib/credits";
import { componentDoc } from "@/lib/docs";
import { componentSeo } from "@/lib/seo";
import { pageMeta } from "@/lib/site";
import { DetailJsonLd } from "@/components/JsonLd";
import { Reference } from "@/components/Reference";
import { Chip } from "@/components/ui/Chip";
import { ComponentCard } from "@/components/library/ComponentCard";
import { SectionRail, catalogueNo } from "@/components/editorial/Editorial";
import { Playground } from "./Playground";
import { CodeTabs } from "./CodeTabs";
import { ComponentCategory } from "./ComponentCategory";
import { LicenseLine } from "@/components/LicenseLine";
import { PACKAGE_MANAGERS, componentScriptName, installCommand, registryName, scriptTag, usageProps } from "@/lib/install";
import { pieceSlugs } from "@/lib/animation-meta";

export const dynamicParams = false;

/** Every component, and every category (/components/loaders/). */
export function generateStaticParams() {
  return [...META, ...Object.values(COMPONENT_PAGES)].map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/components/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const category = componentPage(slug);
  if (category) return pageMeta({ title: COMPONENT_PAGES[category].title, description: COMPONENT_PAGES[category].description, path: componentCategoryPath(category) });
  const meta = META.find((m) => m.slug === slug);
  return meta
    ? pageMeta({ ...componentSeo(meta), path: `/components/${meta.slug}/`, markdown: `/components/${meta.slug}.md` })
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
  const category = componentPage(slug);
  if (category) return <ComponentCategory category={category} />;
  const index = META.findIndex((m) => m.slug === slug);
  if (index < 0) notFound();
  const meta = META[index];
  const prev = META[(index - 1 + META.length) % META.length];
  const next = META[(index + 1) % META.length];
  const more = related(meta), home = componentCategoryPath(meta.category);
  const size = meta.fine ? 2 : 1, cols = meta.cols * size, rows = meta.rows * size;

  // The preview renders src/ascii/<slug>.tsx; the prompt and Code tab read that same file.
  const source = readSource(slug);
  const prompt = buildPrompt(meta, source);

  const facts: [string, string][] = [
    ["Category", CATEGORIES[meta.category]],
    ["Grid", `${cols} × ${rows} characters`],
    ["Motion", meta.animated ? "Animated, pauses for reduced motion" : "Static"],
    ["Dependencies", "React only"],
    ["File", `${slug}.tsx`],
    ["Size", `${(Buffer.byteLength(source) / 1024).toFixed(1)} KB · ${source.split("\n").length} lines`],
  ];

  return (
    <article className="mx-auto max-w-content px-2 pt-6 pb-10 sm:px-3 sm:pt-8 sm:pb-14">
      <DetailJsonLd trail={[["Components", "/components/"], [CATEGORIES[meta.category], home], [meta.name, `/components/${slug}/`]]} name={meta.name} description={meta.description} tags={meta.tags} by={madeBy("component", slug)} />
      <div className="label flex items-center justify-between gap-2 border-b border-line pb-2 text-ink-2">
        <nav aria-label="Breadcrumb">
          <Link href="/components/" className="transition-colors duration-150 hover:text-ink">
            Components
          </Link>
          <span aria-hidden="true"> / </span>
          <Link href={home} className="transition-colors duration-150 hover:text-ink">
            {CATEGORIES[meta.category]}
          </Link>
        </nav>
        <span className="nums">
          No. {catalogueNo(index)} / {META.length}
        </span>
      </div>

      <header className="mt-4 grid gap-5 sm:mt-6 lg:grid-cols-12 lg:gap-3">
        <div className="lg:col-span-7">
          <h1 className="heading text-display text-balance">{meta.name}</h1>
          <LicenseLine kind="component" slug={slug} className="mt-1" />
          <p className="mt-3 max-w-[52ch] text-lede text-ink-2">{meta.description}</p>
          <ul className="mt-3 flex flex-wrap gap-1" aria-label="Tags">
            {meta.tags.map((t) => (
              <li key={t}>
                <Chip>{t}</Chip>
              </li>
            ))}
          </ul>
        </div>
        <dl className="self-end border-t border-line lg:col-span-4 lg:col-start-9">
          {facts.map(([k, v]) => (
            <div key={k} className="flex items-baseline justify-between gap-2 border-b border-line py-[10px]">
              <dt className="label shrink-0 text-ink-2">{k}</dt>
              <dd className="min-w-0 text-right text-small">{v}</dd>
            </div>
          ))}
        </dl>
      </header>

      <Playground slug={slug} name={meta.name} animated={meta.animated} interactive={/<button|<a\s|href=|tabIndex=/.test(source)} cols={cols} rows={rows} className="mt-6 sm:mt-8" />
      <CodeTabs
        className="mt-3"
        name={meta.name}
        tabs={[
          {
            id: "install", label: "Install", text: installCommand(registryName("component", slug)), event: { name: "copy_install", slug },
            hint: "Adds this file to your components folder with the shadcn CLI (run shadcn init first if the project has no components.json).",
            variants: PACKAGE_MANAGERS.map((p) => ({ id: p.id, text: installCommand(registryName("component", slug), p.id) })),
          },
          { id: "html", label: "HTML", text: scriptTag(componentScriptName(slug, pieceSlugs()), usageProps(meta.usage)), hint: "For any website, with no build step: paste it into an embed or custom HTML block. Props go in props='…' as JSON. Guides: asciiui.site/install" },
          { id: "prompt", label: "Prompt", event: { name: "copy_prompt", slug }, text: prompt, hint: "Paste into your AI coding tool. It adds this exact file to your project." },
          { id: "code", label: "Code", text: source, hint: `src/ascii/${slug}.tsx · React only, no other dependencies` },
          { id: "usage", label: "Usage", text: meta.usage, hint: "Props shown with their example values" },
        ]}
      />

      <section aria-labelledby="props-title" className="mt-10 sm:mt-14">
        <SectionRail index="∗" id="props-title" title={`${meta.name} props`} />
        <Reference doc={componentDoc(slug)} />
      </section>

      <nav aria-label="Previous and next" className="mt-10 grid grid-cols-2 border-y border-line sm:mt-14">
        <Link href={`/components/${prev.slug}/`} className="group flex min-w-0 flex-col gap-1 py-3 pr-2 transition-colors duration-150 active:bg-panel">
          <span className="label nums text-ink-2">Previous · No. {catalogueNo((index - 1 + META.length) % META.length)}</span>
          <span className="truncate text-[clamp(18px,2.6vw,32px)] leading-tight tracking-tight transition-transform duration-150 group-hover:-translate-x-[4px]">{prev.name}</span>
        </Link>
        <Link href={`/components/${next.slug}/`} className="group flex min-w-0 flex-col items-end gap-1 border-l border-line py-3 pl-2 text-right transition-colors duration-150 active:bg-panel">
          <span className="label nums text-ink-2">Next · No. {catalogueNo((index + 1) % META.length)}</span>
          <span className="max-w-full truncate text-[clamp(18px,2.6vw,32px)] leading-tight tracking-tight transition-transform duration-150 group-hover:translate-x-[4px]">{next.name}</span>
        </Link>
      </nav>

      <section aria-labelledby="related-title" className="mt-10 sm:mt-14">
        <SectionRail index="∗" id="related-title" title="Related components" meta={`${more.length} picks`} />
        <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {more.map((m) => (
            <li key={m.slug} className="min-w-0">
              <ComponentCard meta={m} headingLevel="h3" />
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
