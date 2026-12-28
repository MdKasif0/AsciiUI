import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** `quiet` is the second button of a pair, `scene-quiet` the same over a dark scene; the two `light` ones are for a bright scene. */
const LOOK = {
  primary: "border-[color-mix(in_srgb,var(--accent),#fff_38%)] bg-accent text-stage hover:bg-[color-mix(in_srgb,var(--accent),#fff_22%)]",
  quiet: "border-ink/25 bg-ink/8 text-ink backdrop-blur-md hover:border-ink/50 hover:bg-ink/15",
  "scene-quiet": "border-ink/35 bg-stage/60 text-ink backdrop-blur-md hover:border-ink/60 hover:bg-stage/75",
  "light-primary": "border-stage bg-stage text-ink hover:bg-panel",
  "light-quiet": "border-stage/25 bg-ink/65 text-stage backdrop-blur-md hover:border-stage/60 hover:bg-ink/90",
};

/**
 * The site's large button, always a link: plain words in Instrument Sans, and an arrow that leans forward on hover when it
 * goes on to somewhere (up and out for another site). Files, other sites and places on the same page use a plain anchor.
 */
export function ActionLink({ href, look = "primary", arrow, className, children, ...rest }: { href: string; look?: keyof typeof LOOK; arrow?: boolean; className?: string; children: ReactNode; "aria-label"?: string }) {
  const out = href.startsWith("http");
  const cls = cn("group action-link border transition-colors duration-150", LOOK[look], className);
  const inner = (
    <>
      {children}
      {(arrow || out) && (
        <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"
          className={cn("size-2 shrink-0 transition-transform duration-150 motion-reduce:transition-none", out ? "group-hover:translate-x-px group-hover:-translate-y-px" : "group-hover:translate-x-[3px]")}>
          <path d={out ? "M4.5 11.5l7-7M5.5 4.5h6v6" : "M2.5 8h11M9 3.5 13.5 8 9 12.5"} />
        </svg>
      )}
    </>
  );
  if (out) return <a href={href} target="_blank" rel="noopener noreferrer" className={cls} {...rest}>{inner}</a>;
  return href.startsWith("#") || /\.\w+$/.test(href) ? <a href={href} className={cls} {...rest}>{inner}</a> : <Link href={href} className={cls} {...rest}>{inner}</Link>;
}
