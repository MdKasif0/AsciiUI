import { ListJsonLd } from "@/components/JsonLd";
import { LibraryTop } from "@/components/library/Shell";
import { TemplateFrame } from "@/components/templates/TemplateFrame";
import { latest } from "@/lib/new";
import { pageMeta } from "@/lib/site";
import { TEMPLATES } from "@/lib/templates";
import { TemplateGallery } from "./TemplateGallery";

const TITLE = `${TEMPLATES.length} ASCII hero section templates for React`;
const DESCRIPTION = "Whole hero sections over animated ASCII art, with the words, buttons and scene in place. Copy one prompt or download the zip. React only, no CSS framework.";

export const metadata = pageMeta({ title: TITLE, description: DESCRIPTION, path: "/templates/" });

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
      <ListJsonLd trail={[["Templates", "/templates/"]]} name={TITLE} description={DESCRIPTION} items={TEMPLATES.map((t) => [t.name, `/templates/${t.slug}/`])} />
      <LibraryTop title={<>Whole <span className="text-accent">heroes</span>, ready.</>} browse={{ href: "#all", label: `Browse all ${TEMPLATES.length}` }}
        lede={`${TEMPLATES.length} ASCII hero sections with the words, buttons and living scene in place. Copy one prompt, or download the files.`}>
        <TemplateFrame slug={picks[0].slug} title={picks[0].name} picks={picks} />
      </LibraryTop>

      <div className="mt-7 sm:mt-10">
        <TemplateGallery templates={templates} themes={themes} />
      </div>
    </div>
  );
}
