import { cn } from "@/lib/cn";

/**
 * A prompt as numbered lines. The instructions stay bright; the component
 * source between <source> and </source> is dimmed so the shape reads at a
 * glance. Numbers come from a CSS counter, so copying never picks them up.
 */
export function PromptLines({ text, label, className }: { text: string; label: string; className?: string }) {
  const lines: { line: string; dim: boolean; tag: boolean }[] = [];
  let inSource = false;
  for (const line of text.replace(/\n$/, "").split("\n")) {
    if (line === "</source>") inSource = false;
    lines.push({ line, dim: inSource, tag: line === "<source>" || line === "</source>" });
    if (line === "<source>") inSource = true;
  }

  return (
    <pre tabIndex={0} aria-label={label} className={cn("code-lines overflow-auto py-2 pr-2 text-[12px] leading-[1.65] focus-visible:outline-offset-[-2px]", className)}>
      {lines.map(({ line, dim, tag }, i) => (
        <span key={i} className={tag ? "text-text" : dim ? "text-muted" : "text-text"}>
          {line || " "}
        </span>
      ))}
    </pre>
  );
}
