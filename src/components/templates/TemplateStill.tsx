import STILLS_JSON from "@/data/template-stills.json";

const STILLS = STILLS_JSON as Record<string, { v: string }>;

/**
 * A picture of a template at desktop size, made by `pnpm stills`: 960 and 1600 px wide, at 16 / 10. Cards show only
 * this; a live preview shows it until its scene has drawn. `sizes` is the width it is shown at. Decoration: whatever
 * holds it names the template.
 */
export function TemplateStill({ slug, sizes, eager, className }: { slug: string; sizes: string; eager?: boolean; className?: string }) {
  const src = (size: string) => `/posters/templates/${slug}${size}.webp?v=${STILLS[slug]?.v ?? "0"}`;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static export: the pictures are plain WebP files
    <img src={src("")} srcSet={`${src("")} 960w, ${src("-lg")} 1600w`} sizes={sizes} alt="" width={960} height={600}
      loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" className={className ?? "block h-auto w-full"} />
  );
}
