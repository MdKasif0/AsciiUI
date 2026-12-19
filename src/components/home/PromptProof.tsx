import type { CSSProperties } from "react";
import { CopyButton } from "@/components/CopyButton";
import { LiveAnimation } from "./LiveAnimation";

// "The prompt" on the home page, as one picture: an animation turning inside its own prompt. The words behind are the
// real prompt, the same text the button copies, set in two columns that run around the globe's curve (shape-outside).
// They are texture (aria-hidden, inert); the sentence and the button carry the meaning.

/** The opening in the text, and the gap between the columns. Everything else is sized from these. */
const PANEL = { "--d": "clamp(264px, 54cqw, 640px)", "--gap": "clamp(16px, 2.6cqw, 32px)" } as CSSProperties;
/** Phrases of the prompt that stay lit: what it adds, the promise, and the line with this very globe's settings. */
const LIT = /("Network globe"|Keep every character\.|<Globe [^>]*\/>)/;

/** One column of the prompt, with half of the opening floated against its inner edge. */
function Column({ text, side }: { text: string; side: "left" | "right" }) {
  const inner = side === "left" ? "calc(100% + var(--gap) / 2)" : "calc(var(--gap) / -2)";
  return (
    <div className="h-full min-w-0 flex-1 overflow-hidden whitespace-pre-wrap [overflow-wrap:anywhere]">
      <i className="h-full" style={{ float: side === "left" ? "right" : "left", width: "calc(var(--d) / 2)", shapeOutside: `circle(calc(var(--d) / 2) at ${inner} 50%)` }} />
      {text.split(LIT).map((part, i) => (i % 2 ? <span key={i} className={part.startsWith("Keep") ? "text-accent" : "text-ink"}>{part}</span> : part))}
    </div>
  );
}

export function PromptProof({ slug, name, use, settings, prompt }: { slug: string; name: string; use: string; settings: Record<string, unknown>; prompt: string }) {
  // Left: the prompt from its first word. Right: the piece's own file, further down the same prompt. More than any screen shows.
  const file = prompt.indexOf(`<file path="ascii/pieces/${slug}.tsx">\n`), flat = (s: string) => s.replace(/\n\n+/g, "\n").slice(0, 5200);
  return (
    <section aria-labelledby="proof-title" className="mx-auto max-w-content overflow-x-clip px-2 pt-10 font-mono sm:px-3 lg:pt-[144px]">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <h2 id="proof-title" className="heading text-[clamp(40px,4.6vw,66px)] leading-[1.05]">
            What you copy is what <span className="text-accent">ships</span>.
          </h2>
          <p className="mt-2 max-w-[56ch] text-[15px] leading-[1.75] text-balance text-ink-2 sm:text-[16px] lg:max-w-none">
            {name}, turning inside its own prompt. All {prompt.trimEnd().split("\n").length.toLocaleString("en")} lines go with you.
          </p>
        </div>
        <CopyButton
          text={prompt}
          label="[ Copy Prompt ]"
          announce={`Prompt for ${name} copied`}
          dialogTitle={`Prompt for ${name}`}
          event={{ name: "copy_prompt", slug }}
          className="h-[48px]! justify-self-start border-ink! bg-stage! px-3! font-mono! text-[15px]! text-ink! hover:bg-panel! sm:h-[56px]! sm:text-[17px]!"
        />
      </div>

      <div className="@container mt-5 lg:mt-6">
        <div style={PANEL} className="relative h-[456px] rounded-xl border border-line bg-stage sm:h-[calc(var(--d)+58px)]">
          {/* A whole number of lines tall, so the last one is never cut. */}
          <div aria-hidden="true" inert className="absolute inset-2 flex h-[round(down,calc(100%-32px),15px)] gap-[var(--gap)] text-[9px] leading-[15px] text-ink/35 select-none sm:inset-3 sm:h-[round(down,calc(100%-48px),16px)] sm:text-[10px] sm:leading-[16px] lg:h-[round(down,calc(100%-48px),18px)] lg:text-[11px] lg:leading-[18px]">
            <Column side="left" text={flat(prompt)} />
            <Column side="right" text={flat(prompt.slice(file))} />
          </div>
          {/* The globe's radius is 0.43 of its stage's height; the opening leaves a fifth more for the arcs. */}
          <LiveAnimation
            slug={slug} name={name} use={use} settings={settings}
            className="absolute inset-0 grid place-items-center"
            stage="h-[calc(var(--d)*0.97)] w-[calc(var(--d)*1.165)] max-w-none cursor-grab bg-none! [clip-path:circle(calc(var(--d)/2))] active:cursor-grabbing"
            controls="top-full right-0 left-0 mt-[4px] justify-between"
          />
        </div>
      </div>
    </section>
  );
}
