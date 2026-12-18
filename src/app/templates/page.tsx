import Link from "next/link";
import { CardFrame, SectionHead, cardGrid } from "@/components/library/Shell";
import { TemplateFrame } from "@/components/templates/TemplateFrame";
import { cn } from "@/lib/cn";
import { pageMeta } from "@/lib/site";
import { TEMPLATES } from "@/lib/templates";

export const metadata = pageMeta({
  title: "Templates",
  description: "Whole sections of a website over animated ASCII: copy one prompt into your AI coding tool, or download the zip. React only, no CSS framework.",
  path: "/templates/",
});

const btn = "inline-flex h-[52px] items-center gap-[10px] rounded-[4px] px-3 font-mono text-[15px] font-semibold transition-colors duration-150 sm:text-[16px]";

export default function TemplatesPage() {
  const first = TEMPLATES[0], kinds = new Set(TEMPLATES.map((t) => t.kind));
  const stats: [string, string][] = [[String(TEMPLATES.length), TEMPLATES.length === 1 ? "template" : "templates"], [String(kinds.size), kinds.size === 1 ? "kind" : "kinds"], ["0", "packages"], ["MIT", "licence"]];

  return (
    <section className="mx-auto max-w-content px-2 pt-4 pb-10 font-ui text-ink sm:px-3 sm:pt-6 sm:pb-14">
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col lg:col-span-5">
          <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-1 font-mono text-[14px] text-ink-2 sm:text-[15px]">
              <li><Link href="/" className="transition-colors duration-150 hover:text-ink">Home</Link></li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="font-medium text-ink">Templates</li>
            </ol>
          </nav>
          <h1 className="heading mt-3 text-[clamp(44px,4.6vw,68px)] leading-[0.98]">
            Whole sections,<br /><span className="whitespace-nowrap">in <span className="text-accent">ASCII</span><span className="text-accent">.</span></span>
          </h1>
          <p className="mt-4 max-w-[48ch] text-[16px] leading-[1.65] text-ink-2 sm:text-[18px]">
            Ready-made sections of a website, with words, buttons and layout, over an animated ASCII scene. Copy one prompt into your AI coding tool, or download the zip and drop the files in. Change the words with props and the colours with CSS variables.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href="#all" className={cn(btn, "bg-accent text-stage hover:bg-accent/85")}>
              <span aria-hidden="true">[</span> Browse all {TEMPLATES.length} <span aria-hidden="true">→ ]</span>
            </a>
            <Link href={`/templates/${first.slug}/`} className={cn(btn, "border border-ink/70 text-ink hover:bg-panel")}>
              <span aria-hidden="true">[</span> Open {first.name} <span aria-hidden="true">]</span>
            </Link>
          </div>
          <dl className="mt-4 grid grid-cols-4 border-b border-ink/40 pt-1 pb-3">
            {stats.map(([value, label], n) => (
              <div key={label} className={cn("flex min-w-0 flex-col-reverse justify-end gap-[6px] px-[8px] py-[6px] sm:px-2", n > 0 && "border-l border-ink/30")}>
                <dt className="text-[12px] leading-tight text-ink sm:text-[14px]">{label}</dt>
                <dd className={cn("nums font-mono text-[24px] leading-none font-medium sm:text-[32px]", (n === 0 || n === stats.length - 1) ? "text-accent" : "text-ink")}>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="min-w-0 lg:col-span-7">
          <TemplateFrame slug={first.slug} title={first.name} />
          <p className="mt-1 text-[13px] text-ink-2">Live: {first.name}. Move your pointer over the scene.</p>
        </div>
      </div>

      <div className="mt-10" id="all">
        <SectionHead index={1} id="heroes" title="Hero sections" note="The first screen of a landing page: navigation, a headline and a call to action over a scene." count={`${TEMPLATES.filter((t) => t.kind === "Hero").length}`} />
        <div className={cardGrid}>
          {TEMPLATES.filter((t) => t.kind === "Hero").map((t) => (
            <CardFrame
              key={t.slug}
              name={t.name}
              href={`/templates/${t.slug}/`}
              note={t.use}
              stage={<div inert className="block"><TemplateFrame slug={t.slug} title={t.name} still className="rounded-none border-0" /></div>}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
