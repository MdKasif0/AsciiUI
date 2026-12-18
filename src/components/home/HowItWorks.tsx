import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

// "How it works" on the home page: three steps, each with a small drawing of a window, all original.
// The drawings are decoration (aria-hidden, inert); each step's title and text carry the meaning.

/** A wide line drawing for the heading's right side: a ridge, two stands of pines and a moon. */
export const RIDGE = [
  "                                               .--.  ",
  "                           /\\                 (    ) ",
  "               /\\         /  \\   /\\            `--'  ",
  "          /\\  /  \\/\\  /\\_/    \\_/  \\                 ",
  "    /\\   /  \\/      \\/              \\   /\\     /\\    ",
  "   /||\\ /\\                           \\_/  \\ /\\/||\\   ",
  "  /||||/||\\ - - - - - - - - - - - - - - -  /||\\|||\\  ",
  "   ||   ||                                  ||   ||  ",
].join("\n");

/** A window title bar: three dots in a rounded box. */
function Bar() {
  return (
    <div className="flex h-[26px] items-center gap-[6px] rounded-[3px] border border-ink/70 px-1">
      {[0, 1, 2].map((i) => <span key={i} className={`size-[7px] rounded-full ${i === 0 ? "bg-accent" : "bg-ink"}`} />)}
    </div>
  );
}

/** A dashed tile holding one small sign. */
function Tile({ children }: { children: ReactNode }) {
  return <div className="grid h-[52px] place-items-center rounded-[2px] border border-dashed border-ink/60 text-[14px] text-ink">{children}</div>;
}

const icon = "size-[22px]";

function BrowseArt() {
  return (
    <div className="grid grid-cols-3 gap-[12px] px-2 pt-2 pb-[4px]">
      <Tile>[ ]</Tile>
      <Tile>
        <svg viewBox="0 0 24 24" className={icon} fill="currentColor"><rect x="4" y="14" width="3" height="6" /><rect x="9" y="11" width="3" height="9" /><rect x="14" y="7" width="3" height="13" /><rect x="19" y="3" width="2" height="17" /></svg>
      </Tile>
      <Tile>
        <svg viewBox="0 0 24 24" className={icon} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="0.1 3.6"><circle cx="12" cy="12" r="8" /></svg>
      </Tile>
      <Tile>&gt;_</Tile>
      <Tile>[ OK ]</Tile>
      <Tile>
        <svg viewBox="0 0 24 24" className={icon} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M4 6h.01M8 6h12M4 12h.01M8 12h12M4 18h.01M8 18h12" /></svg>
      </Tile>
    </div>
  );
}

function CopyArt() {
  return (
    <div className="relative px-2 pt-2 pb-[12px] text-[14px] leading-[1.5] text-ink">
      <p>&gt; prompt</p>
      <p className="pl-[2ch]">Add the ASCII component…</p>
      <div className="mt-1 rounded-[2px] border border-dashed border-ink/60 px-1 py-[4px]">
        <p>&lt;source&gt;</p>
        <p className="overflow-hidden whitespace-nowrap text-ink-2">░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░</p>
        <p>&lt;/source&gt;</p>
      </div>
      <span className="absolute -right-[12px] -bottom-[16px] inline-flex items-center gap-[8px] rounded-[3px] bg-accent px-1 py-[3px] text-[13px] font-medium text-stage">
        [ Copied ✓ ]
      </span>
    </div>
  );
}

function PasteArt() {
  return (
    <div className="px-2 pt-2 pb-[12px] text-[14px] leading-[1.75] text-ink">
      <p>&gt; your AI tool</p>
      {["paste prompt", "generating…"].map((l) => <p key={l} className="pl-[1ch]">&gt; {l}</p>)}
      <p className="pl-[1ch]">✓ line-spinner.tsx added</p>
      <p className="pl-[1ch]">&gt; <span className="cursor-blink" /></p>
    </div>
  );
}

const STEPS = [
  { n: "01", word: "BROWSE", title: "Browse", text: "Explore a growing library of ASCII components and animations. Filter by category, search by name or tag.", Art: BrowseArt },
  { n: "02", word: "COPY", title: "Copy", text: "Copy the component prompt, which includes the full source and usage details.", Art: CopyArt },
  { n: "03", word: "PASTE", title: "Paste", text: "Paste it into your AI coding tool. It will add the exact file to your project, ready to use.", Art: PasteArt },
];

/** The facts strip's icons, on a 24-unit grid. */
const STRIP: { label: string; icon: ReactNode }[] = [
  { label: "Components", icon: <><path d="M12 3.5 21 8l-9 4.5L3 8z" /><path d="M3 12l9 4.5 9-4.5" /><path d="M3 16l9 4.5 9-4.5" /></> },
  { label: "Animations", icon: <><path d="M11 4.5l1.4 5.1 5.1 1.4-5.1 1.4L11 17.5l-1.4-5.1L4.5 11l5.1-1.4z" /><path d="M18.5 3v4M16.5 5h4" /></> },
  { label: "AI Ready", icon: <path d="M13.5 2.5 5 13.5h6.5l-1 8 8.5-11h-6.5z" /> },
  { label: "MIT License", icon: <><path d="M6 3h9l4 4v14H6z" /><path d="M15 3v4h4M9 12h7M9 16h7" /></> },
];

export function HowItWorks({ components, animations }: { components: number; animations: number }) {
  const counts: Record<string, string> = { Components: `${components} Components`, Animations: `${animations} Animations` };
  return (
    <section aria-labelledby="how-title" className="hero-dots border-b border-line">
      <div className="mx-auto max-w-content bg-stage px-2 pt-8 pb-8 font-mono sm:px-3 lg:pt-10 lg:pb-10">
        <div className="flex items-center gap-2 text-[14px] font-medium tracking-[0.04em] text-ink sm:text-[15px]">
          <span className="inline-flex shrink-0 items-center gap-[12px]">
            <span aria-hidden="true">[</span>
            <span><span className="nums text-accent">01.</span> <span id="how-title">HOW IT WORKS</span></span>
            <span aria-hidden="true">]</span>
          </span>
          <span aria-hidden="true" className="h-px flex-1 bg-ink/60" />
          <span className="inline-flex shrink-0 items-center gap-[12px]">
            <span aria-hidden="true">[</span> 3 STEPS <span aria-hidden="true">]</span>
          </span>
        </div>

        <div className="relative mt-4">
          {/* The ridge sits low on the right, beside the heading's shorter second line and the text. */}
          <pre aria-hidden="true" className="ascii pointer-events-none absolute right-0 bottom-0 hidden text-[12px] text-ink xl:block">{RIDGE}</pre>
          <div className="relative min-w-0">
            <h2 className="heading text-[clamp(30px,3vw,44px)] leading-[1.1]">
              From the library to your <span className="text-accent">codebase</span>, <br className="hidden md:block" />without redrawing a character.<span aria-hidden="true" className="cursor-blink ml-[0.12em]" />
            </h2>
            <p className="mt-3 max-w-[60ch] text-[15px] leading-[1.7] text-ink-2 sm:text-[16px]">
              Pick a component or animation, copy the prompt, and paste it into your AI coding tool. Get production-ready ASCII UI in seconds.
            </p>
          </div>
        </div>

        <ol className="mt-6 grid gap-3 lg:grid-cols-[minmax(0,1fr)_32px_minmax(0,1fr)_32px_minmax(0,1fr)] lg:gap-2">
          {STEPS.map(({ n, word, title, text, Art }, i) => (
            <li key={n} className={cn("contents")}>
              {i > 0 && <span aria-hidden="true" className="hidden place-self-center text-[22px] text-ink lg:block">→</span>}
              <div className="flex flex-col rounded-[10px] border border-ink/60 p-2 sm:p-3">
                <div className="flex items-center justify-between text-[15px] font-medium text-ink sm:text-[16px]">
                  <span className="nums inline-flex items-center gap-[12px]"><span aria-hidden="true">[</span>{n}<span aria-hidden="true">]</span></span>
                  <span aria-hidden="true" className="tracking-[0.04em]">{word}</span>
                </div>
                <div aria-hidden="true" inert className="mt-2 rounded-[2px] border border-dashed border-ink/60 p-1 sm:p-2">
                  <Bar />
                  <Art />
                </div>
                <h3 className="heading mt-3 text-[28px] leading-tight">{title}</h3>
                <p className="mt-1 text-[14px] leading-[1.7] text-ink-2 sm:text-[15px]">{text}</p>
              </div>
            </li>
          ))}
        </ol>

        <ul className="mt-5 grid grid-cols-2 items-center gap-y-2 rounded-[10px] border border-ink/60 px-2 py-2 sm:px-3 md:grid-cols-[auto_repeat(4,minmax(0,1fr))] md:py-3">
          <li aria-hidden="true" className="hidden text-[18px] font-medium text-ink md:block md:pr-3">&gt;_</li>
          {STRIP.map((s) => (
            <li key={s.label} className="flex items-center gap-2 text-[14px] text-ink sm:text-[16px] md:justify-center md:border-l md:border-ink/40">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 shrink-0 text-accent sm:size-5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">{s.icon}</svg>
              {counts[s.label] ?? s.label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
