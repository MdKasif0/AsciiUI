import { CopyButton } from "@/components/CopyButton";
import { cn } from "@/lib/cn";
import type { EventName } from "@/lib/analytics";

/** A titled code block with a Copy button: setup snippets on /install and /mcp. */
export function Snippet({ title, text, className, event, wrap }: { title: string; text: string; className?: string; /** Break long lines instead of scrolling, for narrow columns. */ wrap?: boolean; event?: { name: EventName; slug: string } }) {
  return (
    <section aria-label={title} className={cn("overflow-hidden rounded-lg border border-line bg-panel", className)}>
      <header className="flex min-h-5 items-center justify-between gap-2 border-b border-line pr-1 pl-2">
        <h3 className="label text-ink-2">{title}</h3>
        <CopyButton size="sm" text={text} label="Copy" announce={`${title} copied`} dialogTitle={title} event={event} />
      </header>
      {/* tabIndex lets keyboard users scroll long code. */}
      <pre tabIndex={0} className={cn("overflow-auto bg-stage p-2 font-mono text-[12px] leading-[1.6] text-ink [font-variant-ligatures:none] focus-visible:outline-offset-[-2px]", wrap ? "break-words whitespace-pre-wrap" : "whitespace-pre")}>
        <code>{text}</code>
      </pre>
    </section>
  );
}
