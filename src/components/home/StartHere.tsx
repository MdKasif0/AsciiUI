import Link from "next/link";
import type { ReactNode } from "react";
import { CopyButton } from "@/components/CopyButton";
import { LazyPiece } from "@/components/animations/LazyPiece";

// "Start here", the home page's closing section: the three steps in big type, the way in, three small windows that
// draw the steps, one piece running live, and four facts. The window drawings are decoration (aria-hidden, inert).

const FRAME = ["tl", "tr", "bl", "br"] as const;

/** A small window's title bar: three dots on a rule. */
function Dots() {
  return (
    <div className="flex h-[22px] items-center gap-[5px] border-b border-ink/40 px-[10px]">
      {[0, 1, 2].map((i) => <span key={i} className={`size-[5px] rounded-full ${i === 0 ? "bg-accent" : "bg-ink"}`} />)}
    </div>
  );
}

/** Step 1: a tray of six components to pick from. */
function PickWindow() {
  const tile = "grid h-[34px] place-items-center rounded-[3px] border border-ink/40 text-[13px] text-ink";
  return (
    <div className="rounded-[8px] border border-ink/70 bg-stage p-[10px]">
      <div className="mb-[8px] h-[3px] w-3/4 rounded-full bg-ink/40" />
      <div className="grid grid-cols-3 gap-[6px]">
        <span className={tile}><svg viewBox="0 0 20 20" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="0.1 3.6" strokeLinecap="round"><circle cx="10" cy="10" r="7" /></svg></span>
        <span className={tile}><svg viewBox="0 0 20 20" className="size-[18px]" fill="currentColor"><rect x="2" y="13" width="3" height="5" /><rect x="6.5" y="10" width="3" height="8" /><rect x="11" y="6" width="3" height="12" /><rect x="15.5" y="2" width="3" height="16" /></svg></span>
        <span className={tile}>[A]</span>
        <span className={tile}>----</span>
        <span className={tile}><span className="h-[10px] w-[20px] rounded-[2px] border border-current" /></span>
        <span className={tile}>···</span>
      </div>
    </div>
  );
}

/** Step 2: a prompt with its Copy button under the pointer. */
function CopyWindow() {
  return (
    <div className="relative rounded-[8px] border border-ink/70 bg-stage">
      <Dots />
      <div className="space-y-[7px] px-[14px] pt-[14px] pb-[40px]">
        {["w-[70%]", "w-[85%]", "w-[60%]", "w-[78%]", "w-[40%]"].map((w, i) => <div key={i} className={`h-[3px] rounded-full bg-ink/45 ${w}`} />)}
      </div>
      <span className="absolute right-[12px] bottom-[10px] rounded-[3px] bg-accent px-[8px] py-[3px] text-[12px] leading-none text-stage">[ Copy ]</span>
      <svg viewBox="0 0 16 20" className="absolute -right-[6px] -bottom-[16px] h-[22px] w-[18px]" fill="var(--stage)" stroke="var(--ink)" strokeWidth="1.3" strokeLinejoin="round">
        <path d="M2 1.5v15l4-3.5 2.6 5.5 2.6-1.2-2.5-5.4H14z" />
      </svg>
    </div>
  );
}

/** Step 3: the AI tool adding the component. */
function PasteWindow() {
  return (
    <div className="rounded-[8px] border border-ink/70 bg-stage">
      <Dots />
      <div className="space-y-[3px] overflow-hidden px-[12px] py-[10px] text-[12px] leading-[1.5] whitespace-nowrap text-ink">
        <p><span className="text-ink-2">&gt;</span> paste prompt</p>
        <p><span className="text-ink-2">&gt;</span> adding…</p>
        <p><span className="text-ink-2">✓</span> done.</p>
        <p><span className="inline-block h-[13px] w-[7px] bg-accent align-middle" /></p>
      </div>
    </div>
  );
}

const STEPS: { n: string; title: string; window: ReactNode }[] = [
  { n: "01", title: "Pick", window: <PickWindow /> },
  { n: "02", title: "Copy", window: <CopyWindow /> },
  { n: "03", title: "Paste", window: <PasteWindow /> },
];

/** The facts strip. Icons are drawn here on a 24-unit grid. */
const FACTS = (components: number, animations: number) => [
  { title: `${components} components`, note: "Ready to copy", icon: <><path d="M12 3.5 21 8l-9 4.5L3 8z" /><path d="M3 12l9 4.5 9-4.5" /><path d="M3 16l9 4.5 9-4.5" /></> },
  { title: `${animations} animations`, note: "Live in the browser", icon: <><path d="M3 9c3-4 6-4 9 0s6 4 9 0" /><path d="M3 16c3-4 6-4 9 0s6 4 9 0" /></> },
  { title: "AI ready", note: "Copy → Paste → Ship", icon: <><path d="M8 6 2.5 12 8 18" /><path d="M16 6l5.5 6-5.5 6" /><path d="M13.5 5l-3 14" /></> },
  { title: "MIT license", note: "Free for any project", icon: <><path d="M12 2.5 20 5.5v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10v-6z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></> },
];

export function StartHere({ components, animations, prompt, promptName, promptSlug }: { components: number; animations: number; prompt: string; promptName: string; promptSlug: string }) {
  return (
    <section aria-labelledby="cta-title" className="hero-dots border-t border-line">
      <div className="mx-auto max-w-content bg-stage px-2 py-8 font-mono sm:px-3 lg:py-10">
        <div className="relative rounded-[10px] border border-ink/30">
          {FRAME.map((at) => <span key={at} aria-hidden="true" data-at={at} className="hero-corner -m-px rounded-[3px] border-ink! sm:size-[40px]!" />)}
          <span aria-hidden="true" className="absolute top-1/2 -left-[7px] hidden -translate-y-1/2 text-[16px] leading-none text-ink-2 sm:block">+</span>
          <span aria-hidden="true" className="absolute top-1/2 -right-[7px] hidden -translate-y-1/2 text-[16px] leading-none text-ink-2 sm:block">+</span>

          <div className="grid gap-6 px-2 pt-4 pb-5 sm:px-5 sm:pt-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-5 lg:pb-6">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="shrink-0 rounded-[4px] border border-ink/70 px-[14px] py-[8px] text-[14px] font-medium tracking-[0.04em] text-ink sm:text-[16px]">
                  <span aria-hidden="true">[ </span><span className="nums text-accent">05</span> · START HERE<span aria-hidden="true"> ]</span>
                </p>
                <span aria-hidden="true" className="h-px flex-1 bg-ink/60" />
                <span aria-hidden="true" className="size-[6px] bg-ink lg:mr-6" />
              </div>

              <h2 id="cta-title" className="heading mt-5 text-[clamp(60px,8.4vw,124px)] leading-[0.95] whitespace-nowrap">
                Pick one.
                <br />
                Copy.
                <br />
                <span className="text-accent">Paste.</span><span aria-hidden="true" className="cursor-blink ml-[0.12em]" />
              </h2>

              <div className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
                <span aria-hidden="true" className="pt-[2px] text-[18px] leading-none text-ink sm:text-[22px]">&gt;_</span>
                <p className="max-w-[52ch] font-sans text-[16px] leading-[1.6] text-ink-2 sm:text-[18px]">
                  {components} components. Free, no sign-up. Each prompt carries the full source, so your AI tool adds the component without redrawing it.
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="relative inline-flex">
                  <span aria-hidden="true" className="absolute inset-0 translate-x-[7px] translate-y-[7px] rounded-[6px] border border-dashed border-ink/50" />
                  <Link href="/components/" className="relative inline-flex h-[52px] items-center gap-2 rounded-[6px] bg-accent px-3 text-[16px] font-medium whitespace-nowrap text-stage transition-colors duration-150 hover:bg-accent/85 sm:text-[17px]">
                    Browse components
                    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[22px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h15M13 6l6 6-6 6" /></svg>
                  </Link>
                </span>
                <span aria-hidden="true" className="hidden h-[40px] w-px bg-ink/50 sm:block" />
                <span className="relative inline-flex">
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="pointer-events-none absolute top-1/2 left-[18px] z-10 size-[20px] -translate-y-1/2 text-ink" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
                    <rect x="8" y="8" width="12" height="12" rx="1" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" />
                  </svg>
                  <CopyButton
                    text={prompt}
                    label="Copy sample prompt"
                    announce={`Prompt for ${promptName} copied`}
                    dialogTitle={`Prompt for ${promptName}`}
                    event={{ name: "copy_prompt", slug: promptSlug }}
                    className="h-[52px]! rounded-[6px] border-ink/60! bg-stage! pr-[20px]! pl-[48px]! font-mono! text-[16px]! text-ink! hover:bg-panel!"
                  />
                </span>
              </div>
            </div>

            <div className="min-w-0">
              <ol aria-label="How to use a component" className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-x-[8px] sm:gap-x-[12px]">
                {STEPS.map((s, i) => (
                  <li key={s.n} className="contents">
                    <p className="justify-self-center rounded-[4px] border border-ink/70 px-[8px] py-[5px] text-[13px] sm:px-[10px] whitespace-nowrap text-ink sm:text-[16px]">
                      <span aria-hidden="true" className="hidden text-ink-2 sm:inline">[ </span><span className="nums">{s.n}</span><span aria-hidden="true" className="hidden text-ink-2 sm:inline"> ]</span> {s.title}
                    </p>
                    {i < STEPS.length - 1 && <span aria-hidden="true" className="text-[13px] whitespace-nowrap text-ink-2"><span className="hidden sm:inline">- -</span>&gt;</span>}
                  </li>
                ))}
              </ol>
              <div aria-hidden="true" inert className="mt-2 hidden grid-cols-3 items-start gap-4 sm:grid">
                {STEPS.map((s) => <div key={s.n}>{s.window}</div>)}
              </div>

              <div className="mt-5 overflow-hidden rounded-[8px] border border-ink/70">
                <LazyPiece slug="aurora-range" palette="mono" labels={false} ariaLabel="Aurora range: northern lights over a mountain range and a still lake" className="own-controls aspect-[16/8] w-full" />
                <div className="flex items-center justify-between gap-2 border-t border-ink/40 px-2 py-[10px] text-[12px] whitespace-nowrap sm:text-[14px]">
                  <span className="text-ink-2"><span className="hidden sm:inline">asciiui / </span>live preview</span>
                  <Link href="/animations/aurora-range/" className="inline-flex items-center gap-[8px] rounded-[4px] border border-ink/50 px-[10px] py-[3px] text-ink transition-colors duration-150 hover:bg-panel">
                    <span aria-hidden="true" className="size-[6px] rounded-full bg-accent" /> Aurora range
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <ul className="mx-2 grid border-t border-ink/40 sm:mx-5 sm:grid-cols-2 lg:grid-cols-4">
            {FACTS(components, animations).map((f, n) => (
              <li key={f.title} className={`flex items-center gap-2 py-3 lg:justify-center lg:py-4 ${n > 0 ? "border-t border-ink/30 sm:border-t-0" : ""} ${n % 2 === 1 ? "sm:border-l sm:border-ink/30 sm:pl-3" : ""} ${n === 2 ? "lg:border-l lg:border-ink/30 lg:pl-3" : ""} ${n >= 2 ? "sm:border-t sm:border-ink/30 lg:border-t-0" : ""}`}>
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[32px] shrink-0 text-accent" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                  {f.icon}
                </svg>
                <div className="min-w-0">
                  <p className="text-[15px] font-medium tracking-[0.04em] text-ink uppercase sm:text-[16px]">{f.title}</p>
                  <p className="text-[13px] text-ink-2 sm:text-[14px]">{f.note}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
