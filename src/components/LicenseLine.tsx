import Link from "next/link";
import { madeBy, profileUrl } from "@/lib/credits";
import { LICENSE_SENTENCE } from "@/lib/license";
import { cn } from "@/lib/cn";

/** Under a detail page's title: who made it, the licence sentence and a link to /license. */
export function LicenseLine({ kind, slug, className }: { kind: "component" | "animation" | "template"; slug: string; className?: string }) {
  const handle = madeBy(kind, slug);
  return (
    <p className={cn("text-[13px] text-ink-2", className)}>
      Made by{" "}
      <a href={profileUrl(handle)} target="_blank" rel="noopener noreferrer" className="text-ink underline underline-offset-2 hover:no-underline">@{handle}</a>
      . {LICENSE_SENTENCE}{" "}
      <Link href="/license/" className="text-ink underline underline-offset-2 hover:no-underline">
        About the licence
      </Link>
    </p>
  );
}
