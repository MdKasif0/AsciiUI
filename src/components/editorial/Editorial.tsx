import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Four hairline crosses at the corners of the nearest positioned box. Decorative. */
export function CropMarks() {
  return (
    <>
      {(["tl", "tr", "bl", "br"] as const).map((at) => (
        <span key={at} aria-hidden="true" data-at={at} className="crop-mark" />
      ))}
    </>
  );
}

/**
 * The numbered rail that opens every section: "01  HOW IT WORKS ··· 3 STEPS".
 * The title is the section's heading (h2 by default) so the outline stays real.
 */
export function SectionRail({
  index,
  title,
  meta,
  id,
  as: Heading = "h2",
  className,
}: {
  index: string;
  title: string;
  meta?: ReactNode;
  id?: string;
  as?: "h1" | "h2" | "h3";
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2 border-t border-border pt-2", className)}>
      <span aria-hidden="true" className="label nums text-muted">
        {index}
      </span>
      <Heading id={id} className="label text-text">
        {title}
      </Heading>
      <span aria-hidden="true" className="h-px min-w-2 flex-1 translate-y-px border-b border-dotted border-border-strong" />
      {meta && <div className="label shrink-0 text-muted">{meta}</div>}
    </div>
  );
}

/** Hairline column guides behind a section, aligned to the content grid. Decorative. */
export function GridLines({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0", className)}>
      <div className="mx-auto grid h-full max-w-content grid-cols-4 px-2 sm:px-3 lg:grid-cols-12">
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} className={cn("border-l border-line", i === 3 && "border-r lg:border-r-0", i === 11 && "lg:border-r", i >= 4 && "hidden lg:block")} />
        ))}
      </div>
    </div>
  );
}

/** "07" style catalogue number for a component, from its library position. */
export function catalogueNo(index: number) {
  return String(index + 1).padStart(2, "0");
}
