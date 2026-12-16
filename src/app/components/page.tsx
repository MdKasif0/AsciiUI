import { Suspense } from "react";
import { META } from "@/ascii/meta";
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
    <section className="mx-auto max-w-content px-2 py-6 sm:px-3 sm:py-8">
      <p className="label mb-2 text-muted">Library</p>
      <h1 className="text-hero-sm font-medium tracking-tight">Components</h1>
      <p className="mt-2 max-w-[60ch] text-muted">
        {META.length} original ASCII components. Pick one, copy its prompt, paste it into your AI coding tool.
      </p>
      {/* Search and category live in the URL. useSearchParams needs a Suspense boundary for static export;
          the fallback is the unfiltered library, so the exported HTML is never empty. */}
      <Suspense fallback={<LibraryView prompts={prompts} initialQuery="" initialCategory="all" />}>
        <Library prompts={prompts} />
      </Suspense>
    </section>
  );
}
