import { site } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-content flex-wrap items-center justify-between gap-1 px-2 py-2 sm:px-3">
        <p className="label text-muted">{site.domain}</p>
        <p className="label text-muted">Free · Original ASCII art</p>
      </div>
    </footer>
  );
}
