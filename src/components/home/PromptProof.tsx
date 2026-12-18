import Link from "next/link";
import type { ReactNode } from "react";
import { CopyButton } from "@/components/CopyButton";
import { ArtPreview } from "@/components/library/ArtPreview";
import { PromptLines } from "@/components/home/PromptLines";

// "The prompt" on the home page: the real prompt for one component beside that component, built from the same file.

/** A sound wave drawn in bars for the heading's right side: two swells on a dotted line. Original. */
const WAVE = (() => {
  const W = 64, H = 9, mid = 4;
  const amp = (x: number) => {
    const swell = (c: number, w: number) => Math.exp(-(((x - c) / w) ** 2));
    return Math.round(4 * Math.max(swell(20, 6), 0.95 * swell(44, 5.5), 0.22 + 0.12 * Math.sin(x * 1.7)));
  };
  const rows = Array.from({ length: H }, () => Array<string>(W).fill(" "));
  for (let x = 0; x < W; x++) {
    const a = x % 2 === 1 ? Math.max(0, amp(x) - 1) : amp(x); // every other bar a step lower, for grain
    if (a === 0) { rows[mid][x] = "·"; continue; }
    for (let y = mid - a; y <= mid + a; y++) rows[y][x] = "|";
  }
  return rows.map((r) => r.join("")).join("\n");
})();

/** Corner marks inside the preview, like a camera frame. */
const CORNERS = ["top-2 left-2 border-t border-l", "top-2 right-2 border-t border-r", "bottom-2 left-2 border-b border-l", "right-2 bottom-2 border-r border-b"];
function Corners() {
  return <>{CORNERS.map((c) => <span key={c} aria-hidden="true" className={`absolute size-[14px] border-ink/70 ${c}`} />)}</>;
}

function Dots() {
  return (
    <span aria-hidden="true" className="hidden shrink-0 gap-[6px] sm:flex">
      {[0, 1, 2].map((i) => <span key={i} className={`size-[11px] rounded-full ${i === 0 ? "bg-accent" : "bg-ink"}`} />)}
    </span>
  );
}

const FACT_ICONS: Record<string, ReactNode> = {
  file: <><path d="M6 3h9l4 4v14H6z" /><path d="M15 3v4h4" /></>,
  size: <><path d="M12 3.5 21 8l-9 4.5L3 8z" /><path d="M3 12l9 4.5 9-4.5" /><path d="M3 16l9 4.5 9-4.5" /></>,
  deps: <><path d="M8 6 2.5 12 8 18" /><path d="M16 6l5.5 6-5.5 6" /><path d="M14 4l-4 16" /></>,
  byte: <path d="M13.5 2.5 5 13.5h6.5l-1 8 8.5-11h-6.5z" />,
};

export function PromptProof({ slug, name, prompt, bytes }: { slug: string; name: string; prompt: string; bytes: number }) {
  const facts = [
    { icon: "file", title: `${slug}.tsx`, note: "Component file" },
    { icon: "size", title: `${(bytes / 1024).toFixed(1)} KB`, note: "File size" },
    { icon: "deps", title: "React only", note: "Dependencies" },
    { icon: "byte", title: "Byte for byte", note: "Prompt to file" },
  ];
  return (
    <section aria-labelledby="proof-title" className="hero-dots border-b border-line">
      <div className="mx-auto max-w-content bg-stage px-2 pt-8 pb-8 font-mono sm:px-3 lg:pt-10 lg:pb-10">
        <div className="flex items-center gap-2 text-[14px] font-medium tracking-[0.04em] text-ink sm:text-[15px]">
          <span className="inline-flex shrink-0 items-center gap-[12px]">
            <span aria-hidden="true">[</span>
            <span><span className="nums text-accent">02.</span> <span id="proof-title">THE PROMPT</span></span>
            <span aria-hidden="true">]</span>
          </span>
          <span aria-hidden="true" className="h-px flex-1 bg-ink/60" />
          <span className="shrink-0 rounded-[6px] border border-ink/60 px-[12px] py-[4px] font-normal tracking-normal">{slug}.tsx</span>
        </div>

        <div className="relative mt-4">
          <pre aria-hidden="true" className="ascii pointer-events-none absolute right-0 bottom-0 hidden text-[11px] leading-[0.9] text-ink xl:block">{WAVE}</pre>
          <div className="relative min-w-0">
            <h2 className="heading text-[clamp(32px,3.4vw,50px)] leading-[1.1]">
              What you copy is what <span className="text-accent">ships</span>.<span aria-hidden="true" className="cursor-blink ml-[0.12em]" />
            </h2>
            <p className="mt-2 max-w-[60ch] text-[15px] leading-[1.7] text-ink-2 sm:text-[16px]">
              The exact prompt “Copy prompt” gives you for {name}, next to the component built from the same source file.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 lg:grid-cols-[minmax(0,1fr)_56px_minmax(0,1fr)] lg:gap-0">
          {/* You copy */}
          <div className="flex min-w-0 flex-col rounded-[8px] border border-ink/60">
            <div className="flex h-6 items-center gap-2 border-b border-ink/60 pr-1 pl-2 text-[14px] sm:text-[15px]">
              <Dots />
              <h3 className="min-w-0 truncate text-ink">
                <span className="sm:hidden">You copy</span>
                <span className="hidden sm:inline"><span aria-hidden="true">[ </span>You copy: the prompt<span aria-hidden="true"> ]</span></span>
              </h3>
              <CopyButton
                size="sm"
                text={prompt}
                label="Copy Prompt"
                announce={`Prompt for ${name} copied`}
                dialogTitle={`Prompt for ${name}`}
                event={{ name: "copy_prompt", slug }}
                className="ml-auto h-[32px]! shrink-0 rounded-[6px] border-ink/60! bg-stage! px-[12px]! font-mono! text-[14px]! text-ink! hover:bg-panel!"
              />
            </div>
            <PromptLines wrap text={prompt} label={`Prompt for ${name}`} className="h-[340px] text-[13px]! sm:h-[380px] sm:text-[14px]!" />
          </div>

          {/* The arrow between, on a dashed spine */}
          <div aria-hidden="true" className="relative hidden items-center justify-center lg:flex">
            <span className="absolute inset-y-2 left-1/2 border-l border-dashed border-ink/40" />
            <span className="relative grid size-6 place-items-center rounded-[6px] border border-ink bg-stage text-[20px] text-ink">→</span>
          </div>

          {/* You get */}
          <div className="flex min-w-0 flex-col rounded-[8px] border border-ink/60">
            <div className="flex h-6 items-center gap-2 border-b border-ink/60 px-2 text-[14px] sm:text-[15px]">
              <Dots />
              <h3 className="min-w-0 truncate text-ink">
                <span className="sm:hidden">You get</span>
                <span className="hidden sm:inline"><span aria-hidden="true">[ </span>You get: {name}<span aria-hidden="true"> ]</span></span>
              </h3>
              <Link href={`/components/${slug}/`} className="ml-auto inline-flex shrink-0 items-center gap-[6px] text-ink transition-colors duration-150 hover:text-ink-2">
                <span aria-hidden="true">[</span>Open Component<span aria-hidden="true">↗ ]</span>
              </Link>
            </div>
            <div className="relative flex-1">
              <Corners />
              <ArtPreview slug={slug} maxFont={26} className="h-[300px] p-4 sm:h-[380px]" />
            </div>
          </div>
        </div>

        <ul className="mt-5 grid gap-y-2 sm:grid-cols-2 rounded-[10px] border border-ink/60 px-2 py-2 sm:px-3 md:grid-cols-4 md:py-3">
          {facts.map((f, i) => (
            <li key={f.icon} className={`flex min-w-0 items-center gap-2 md:justify-center ${i > 0 ? "md:border-l md:border-ink/40" : ""}`}>
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 shrink-0 text-accent sm:size-5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">{FACT_ICONS[f.icon]}</svg>
              <div className="min-w-0">
                <p className="truncate text-[14px] text-ink sm:text-[16px]">{f.title}</p>
                <p className="text-[12px] text-ink-2 sm:text-[14px]">{f.note}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
