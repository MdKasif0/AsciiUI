import { Suspense } from "react";
import { LibraryTop } from "@/components/library/Shell";
import { TemplateFrame } from "@/components/templates/TemplateFrame";
import { latest } from "@/lib/new";
import { pageMeta } from "@/lib/site";
import { TEMPLATES } from "@/lib/templates";
import { TemplateGallery, TemplateGalleryView } from "./TemplateGallery";

export const metadata = pageMeta({
  title: "Templates",
  description: "Whole sections of a website over animated ASCII: copy one prompt into your AI coding tool, or download the zip. React only, no CSS framework.",
  path: "/templates/",
});

/** The templates to try at the top of the page, each a different world. */
const SHOW = ["glow-hero", "valley-hero", "shield-hero", "capital-hero", "coast-hero", "pup-hero", "fizz-hero", "eclipse-hero"];

/** The themes to filter by, and the tags that put a template in each. */
const THEMES = [
  { id: "ai", name: "AI and software", tags: ["ai", "saas", "security", "design tool", "creative tool"] },
  { id: "shops", name: "Shops and food", tags: ["ecommerce", "product", "food", "restaurant", "shop", "drinks"] },
  { id: "travel", name: "Travel and nature", tags: ["travel", "nature", "outdoors", "mountains", "sea", "park"] },
  { id: "studios", name: "Studios and art", tags: ["studio", "agency", "art", "portfolio", "editorial", "film", "game"] },
  { id: "light", name: "Light", tags: ["light"] },
  { id: "dark", name: "Dark", tags: ["dark"] },
];

export default function TemplatesPage() {
  const news = latest("template", TEMPLATES.map((t) => t.slug));
  const picks = SHOW.map((slug) => TEMPLATES.find((t) => t.slug === slug)!).map((t) => ({ slug: t.slug, name: t.name, use: t.use }));
  const templates = TEMPLATES.map((t) => ({ slug: t.slug, name: t.name, use: t.use, fresh: news.has(t.slug), themes: THEMES.filter((h) => h.tags.some((g) => t.tags.includes(g))).map((h) => h.id) }));
  const themes = THEMES.map(({ id, name }) => ({ id, name }));

  return (
    <div className="mx-auto max-w-content px-2 pb-10 font-ui text-ink sm:px-3 sm:pb-14">
      <LibraryTop title={<>Whole <span className="text-accent">heroes</span>, ready.</>} browse={{ href: "#all", label: `Browse all ${TEMPLATES.length}` }}
        lede={`${TEMPLATES.length} first screens with the words, buttons and living scene in place. Copy one prompt, or download the files.`}>
        <TemplateFrame slug={picks[0].slug} title={picks[0].name} picks={picks} />
      </LibraryTop>

      <div className="mt-7 sm:mt-10">
        {/* The theme lives in the URL; useSearchParams needs a Suspense boundary in a static export. */}
        <Suspense fallback={<TemplateGalleryView templates={templates} themes={themes} initial="" />}>
          <TemplateGallery templates={templates} themes={themes} />
        </Suspense>
      </div>
    </div>
  );
}
