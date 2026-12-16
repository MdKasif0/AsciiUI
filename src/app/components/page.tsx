import { Suspense } from "react";
import { CATEGORIES, META } from "@/ascii/meta";
import { buildPrompt } from "@/lib/build-prompt";
import { pageMeta } from "@/lib/site";
import { Library, LibraryView } from "./Library";

export const metadata = pageMeta({
  title: "Components",
  description: `All ${META.length} AsciiUI components, live: loaders, backgrounds, text effects, buttons, cards, dividers and empty states. Copy a prompt for any of them.`,
  path: "/components/",
});

export default function ComponentsPage() {
  // Built at build time from each src/ascii/<slug>.tsx: the same files the previews render.
  const prompts = Object.fromEntries(META.map((m) => [m.slug, buildPrompt(m)]));

  return (
    <section className="mx-auto max-w-content px-2 pt-6 pb-10 sm:px-3 sm:pt-8 sm:pb-14">
      <div className="label flex items-center justify-between gap-2 border-b border-border pb-2 text-muted">
        <span>Library</span>
        <span className="nums">Index 01—{META.length}</span>
      </div>
      <div className="mt-4 flex flex-col justify-between gap-3 sm:mt-6 lg:flex-row lg:items-end">
        <div>
          <h1 className="text-display font-extralight">Components</h1>
          <p className="mt-2 max-w-[54ch] text-lede text-muted">
            {META.length} original ASCII components, every one running live. Pick one, copy its prompt, paste it into your AI coding tool.
          </p>
        </div>
        <dl className="flex gap-4 lg:gap-6">
          {[
            [String(META.length), "Components"],
            [String(Object.keys(CATEGORIES).length), "Categories"],
          ].map(([n, l]) => (
            <div key={l} className="flex flex-col-reverse gap-[6px]">
              <dt className="label text-muted">{l}</dt>
              <dd className="nums text-[56px] leading-none font-thin tracking-tight sm:text-[80px]">{n}</dd>
            </div>
          ))}
        </dl>
      </div>
      {/* Search and category live in the URL. useSearchParams needs a Suspense boundary for static export;
          the fallback is the unfiltered library, so the exported HTML is never empty. */}
      <Suspense fallback={<LibraryView prompts={prompts} initialQuery="" initialCategory="all" />}>
        <Library prompts={prompts} />
      </Suspense>
    </section>
  );
}
