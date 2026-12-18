import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LicenseLine } from "@/components/LicenseLine";
import { TemplateFrame } from "@/components/templates/TemplateFrame";
import { TemplateWorkspace } from "@/components/templates/TemplateWorkspace";
import { readPieceMeta } from "@/lib/animation-meta";
import { pageMeta } from "@/lib/site";
import { templateFiles } from "@/lib/template-files";
import { buildTemplatePrompt, templateUsage } from "@/lib/template-prompt";
import { TEMPLATES, templateBySlug, zipPath } from "@/lib/templates";

export const dynamicParams = false;

export function generateStaticParams() {
  return TEMPLATES.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/templates/[slug]">): Promise<Metadata> {
  const t = templateBySlug((await params).slug);
  if (!t) return {};
  const m = readPieceMeta(t.piece);
  return pageMeta({
    title: `${t.name} · ASCII ${t.kind.toLowerCase()} template`, description: `${t.description} Copy one prompt or download the zip.`, path: `/templates/${t.slug}/`,
    image: { url: `/social/animations/${t.piece}.jpg`, width: 1200, height: 630, alt: `${t.name}: ${m.use}` },
  });
}

/** The zip's real size: pnpm templates writes it before the dev server and the build start. */
const zipSize = (slug: string) => {
  const file = join(process.cwd(), "public", "templates", `${slug}.zip`);
  return existsSync(file) ? `${Math.max(1, Math.round(statSync(file).size / 1024))} KB` : "";
};

export default async function TemplatePage({ params }: PageProps<"/templates/[slug]">) {
  const t = templateBySlug((await params).slug);
  if (!t) notFound();
  // The preview runs src/animations/templates/<slug>.tsx; the prompt, the Code tab and the zip carry that same file.
  const files = templateFiles(t), piece = readPieceMeta(t.piece);

  return (
    <article className="mx-auto max-w-[1440px] px-2 pt-4 pb-10 font-ui text-ink sm:px-3 sm:pt-6">
      <nav aria-label="Breadcrumb" className="text-[13px] text-ink-2">
        <Link href="/templates/" className="hover:text-ink hover:underline">Templates</Link>
        <span aria-hidden> / </span>
        <span>{t.kind}</span>
      </nav>
      <h1 className="heading mt-1 text-[clamp(32px,4vw,52px)] leading-[1.05]">{t.name}</h1>
      <LicenseLine kind="template" slug={t.slug} className="mt-1" />
      <p className="mt-1 max-w-[70ch] text-[16px] leading-relaxed text-ink-2">{t.description}</p>
      <TemplateWorkspace
        slug={t.slug}
        name={t.name}
        prompt={buildTemplatePrompt(t, files)}
        code={files[files.length - 1].source}
        usage={templateUsage(t)}
        zip={{ href: zipPath(t.slug), size: zipSize(t.slug) }}
        preview={<TemplateFrame slug={t.slug} title={t.name} />}
        piece={{ name: piece.name, href: `/animations/${t.piece}/` }}
        aside={
          <div className="flex flex-col gap-3">
            <section aria-labelledby="inside" className="rounded-lg border border-line bg-panel p-2">
              <h2 id="inside" className="text-[15px] font-medium">What&apos;s in it</h2>
              <ul className="mt-1 flex flex-col gap-[6px] text-[14px] text-ink-2">
                {t.parts.map((p) => <li key={p} className="flex gap-1"><span aria-hidden="true" className="text-accent">›</span>{p}</li>)}
              </ul>
            </section>
            <section aria-labelledby="files" className="rounded-lg border border-line bg-panel p-2">
              <h2 id="files" className="text-[15px] font-medium">{files.length} files, React only</h2>
              <ul className="mt-1 flex flex-col gap-[6px] font-mono text-[12px]">
                {files.map((f) => (
                  <li key={f.path} className="flex justify-between gap-1">
                    <span className="truncate text-ink">{f.path}</span>
                    <span className="nums shrink-0 text-ink-2">{f.source.split("\n").length} lines</span>
                  </li>
                ))}
              </ul>
              <p className="mt-1 text-[13px] text-ink-2">No CSS framework, no packages. Not on React? The prompt says how to rebuild it with the script tag.</p>
            </section>
          </div>
        }
      />
    </article>
  );
}
