import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type PanelProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
  /** Optional label shown in a header bar. */
  title?: ReactNode;
  /** Optional content on the right of the header bar (actions, chips). */
  actions?: ReactNode;
  /** Remove the body padding, e.g. for full-bleed previews. */
  flush?: boolean;
};

/** Surface with a 1px border and an optional titled header bar. */
export function Panel({ title, actions, flush = false, className, children, ...props }: PanelProps) {
  return (
    <section className={cn("overflow-hidden rounded-lg border border-line bg-panel", className)} {...props}>
      {(title || actions) && (
        <header className="flex min-h-5 items-center justify-between gap-2 border-b border-line px-2">
          {title ? <h3 className="label text-ink-2">{title}</h3> : <span />}
          {actions && <div className="flex items-center gap-1">{actions}</div>}
        </header>
      )}
      <div className={flush ? undefined : "p-2 sm:p-3"}>{children}</div>
    </section>
  );
}
