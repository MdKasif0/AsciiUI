import STILLS_JSON from "@/data/template-stills.json";

const STILLS = STILLS_JSON as Record<string, { v: string }>;

/**
 * A picture of a template at desktop size, made by `pnpm stills`: 960 and 1600 px wide, at 16 / 10. Cards show only
 * this; a live preview shows it until its scene has drawn. `sizes` is the width it is shown at, or "thumb" for the 400 px
 * one in a strip of little pictures. Decoration, since whatever holds it names the template, except on the template's own
 * page, where `alt` says what it shows. `eager` is for the one large picture at the top of a page.
 */
export function TemplateStill({ slug, alt = "", sizes, eager, className }: { slug: string; alt?: string; sizes: string; eager?: boolean; className?: string }) {
  const src = (size: string) => `/posters/templates/${slug}${size}.webp?v=${STILLS[slug]?.v ?? "0"}`;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static export: the pictures are plain WebP files
    <img {...(sizes === "thumb" ? { src: src("-thumb") } : { src: src(""), srcSet: `${src("")} 960w, ${src("-lg")} 1600w`, sizes })} alt={alt} width={960} height={600}
      loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" className={className ?? "block h-auto w-full"} />
  );
}
