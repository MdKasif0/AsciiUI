import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PreviewHost } from "@/components/templates/PreviewHost";
import { TEMPLATES, templateBySlug } from "@/lib/templates";

// The template alone, full width, as a visitor's site would show it: the frame the detail page and cards embed, and
// "Open full screen". The site's header and footer are hidden here (globals.css, [data-template-preview]).
export const dynamicParams = false;

export function generateStaticParams() {
  return TEMPLATES.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/templates/[slug]/preview">): Promise<Metadata> {
  const t = templateBySlug((await params).slug);
  return { title: t ? `${t.name} · preview` : "Preview", robots: { index: false, follow: false } };
}

export default async function TemplatePreview({ params }: PageProps<"/templates/[slug]/preview">) {
  const { slug } = await params;
  if (!templateBySlug(slug)) notFound();
  return (
    <div data-template-preview="" className="font-sans">
      <PreviewHost slug={slug} />
    </div>
  );
}
