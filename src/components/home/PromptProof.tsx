import { CopyButton } from "@/components/CopyButton";
import { promptSrc } from "@/lib/prompt-src";
import { LiveAnimation } from "./LiveAnimation";

// "What you copy is what ships" on the home page: a record turning on its deck, the oldest perfect copy there is, large
// and edge to edge, with the wood fading to black behind the words. Under them is the real prompt, the same text the
// button copies, in small type. The type is texture (aria-hidden, inert); the sentence and the button carry the meaning.

export function PromptProof({ slug, name, use, settings, prompt }: { slug: string; name: string; use: string; settings: Record<string, unknown>; prompt: string }) {
  const lit = new RegExp(`("${name}"|Keep every character\\.)`), text = prompt.replace(/\n\n+/g, "\n").slice(0, 4200); // more than any screen shows
  return (
    <section aria-labelledby="proof-title" className="relative mt-10 overflow-hidden bg-stage font-mono lg:mt-[144px] lg:h-[clamp(640px,56vw,1080px)]">
      <LiveAnimation
        slug={slug} name={name} use={use} settings={settings}
        className="relative aspect-[0.89] sm:aspect-[1.2] lg:absolute lg:inset-0 lg:aspect-auto" poster={false} stage="proof-stage h-full"
        controls="right-2 bottom-1 z-20 text-ink! sm:right-3 xl:right-[calc(50vw-616px)]"
      />
      <div className="pointer-events-none relative z-10 mx-auto flex max-w-content flex-col px-2 pb-5 sm:px-3 lg:h-full lg:pt-[clamp(56px,6vw,104px)] lg:pb-7 lg:pl-[calc(min(64vw,50vw+200px)-max(0px,50vw-640px))]">
        <h2 id="proof-title" className="heading text-[clamp(48px,4.9vw,74px)] leading-[0.95]">
          What you <br className="max-lg:hidden" />copy is <br className="max-lg:hidden" />what <span className="text-accent">ships</span>.
        </h2>
        <p className="mt-2 max-w-[38ch] text-[15px] leading-[1.75] text-balance sm:text-[16px]">
          The real prompt for {name}. All {prompt.trimEnd().split("\n").length.toLocaleString("en")} lines go with you.
        </p>
        <CopyButton
          src={promptSrc("home")}
          label="Copy prompt"
          announce={`Prompt for ${name} copied`}
          dialogTitle={`Prompt for ${name}`}
          event={{ name: "copy_prompt", slug }}
          variant="primary"
          className="action-link pointer-events-auto mt-3 self-start"
        />
        {/* It fades out at the foot, since the prompt goes on. */}
        <div aria-hidden="true" inert className="proof-type mt-4 h-[200px] overflow-hidden text-[10px] leading-[16px] whitespace-pre-wrap text-ink/50 select-none [overflow-wrap:anywhere] lg:h-auto lg:min-h-0 lg:flex-1">
          {text.split(lit).map((part, i) => (i % 2 ? <span key={i} className={part.startsWith("Keep") ? "text-accent" : "text-ink"}>{part}</span> : part))}
        </div>
      </div>
    </section>
  );
}
