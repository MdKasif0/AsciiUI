"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { LOADERS, posterPhone, posterSrc } from "@/animations/catalog";
import { ActionLink } from "@/components/ui/ActionLink";
import { cn } from "@/lib/cn";
import { useAtTop } from "@/lib/use-at-top";
import { useStagePlay } from "@/lib/use-stage-play";
import { shatter, sideOf } from "./shatter";

/** One world behind the headline: a template's own scene. `light` turns the words black; `veil` quiets the scene under them. */
export type World = { slug: string; name: string; piece: string; veil: string; light?: boolean; deep?: boolean };

const HOLD_MS = 8000;
/** Where the words sit, in % of the stage: characters there thin out. */
const SAFE = { wide: { x: 22, y: 16, w: 56, h: 48 }, tall: { x: 0, y: 4, w: 100, h: 52 } };

const media = (query: string) => ({
  subscribe: (cb: () => void) => { const mq = matchMedia(query); mq.addEventListener("change", cb); return () => mq.removeEventListener("change", cb); },
  now: () => matchMedia(query).matches,
});
const reduce = media("(prefers-reduced-motion: reduce)"), wide = media("(min-width: 1024px)");
const no = () => false;

/** A world's scene, live, with its veil. It says so once it has drawn, so the one before it can stay until then. `picture`: its poster, on top until then. */
function Scene({ world, paused, picture, onDrawn }: { world: World; paused: boolean; picture: boolean; onDrawn: (slug: string) => void }) {
  const box = useRef<HTMLDivElement>(null), isWide = useSyncExternalStore(wide.subscribe, wide.now, no), Piece = LOADERS[world.piece];
  const drawn = useCallback(() => onDrawn(world.slug), [onDrawn, world.slug]);
  useEffect(() => {
    // A scene held still draws once, and may do so too early to report it: half a second after its canvas is there, it has.
    let ticks = 0;
    const timer = setInterval(() => { if (box.current?.querySelector("canvas") && ++ticks > 4) { clearInterval(timer); drawn(); } }, 120);
    return () => clearInterval(timer);
  }, [drawn]);
  return (
    <div ref={box} data-world={world.slug} className="absolute inset-0" style={{ background: world.veil }}>
      <Piece paused={paused} safeArea={isWide ? SAFE.wide : SAFE.tall} onStats={drawn} className="absolute inset-0 h-full w-full" />
      {picture && (
        // The largest thing a visitor sees first: phones fetch only the part they show.
        <picture>
          <source media="(max-width: 479px)" srcSet={posterPhone(world.piece)} />
          <img src={posterSrc(world.piece)} alt="" fetchPriority="high" className="hero-first absolute inset-x-0 bottom-0 w-full object-cover" />
        </picture>
      )}
      <div aria-hidden="true" className="hero-veil pointer-events-none absolute inset-0" style={{ "--veil": world.veil, "--side": sideOf(world) } as React.CSSProperties} />
    </div>
  );
}

/**
 * The home page's hero: one headline, and behind it the scene of one template after another. Every 8 s the world breaks
 * into characters, outwards from the headline's cursor, and the next is there underneath. It stays on a world the visitor
 * picks, and waits while the pointer or the keyboard is on the menu, off screen, paused or under reduced motion (which
 * also swaps worlds at once, with nothing flying).
 */
export function HeroWorlds({ worlds }: { worlds: World[] }) {
  const [shown, setShown] = useState(0), [want, setWant] = useState(0); // on stage; and asked for, getting ready underneath
  const [light, setLight] = useState(!!worlds[0].light), [bar, setBar] = useState(!!worlds[0].light); // black words, for a bright world; and in the header and the menu
  const [ready, setReady] = useState(false); // the first scene has drawn: its picture can go
  const [tour, setTour] = useState(true), [held, setHeld] = useState(false), [inView, setInView] = useState(true);
  const top = useAtTop(); // the header is see-through then, over the scene
  const still = useSyncExternalStore(reduce.subscribe, reduce.now, no);
  const [choice, setChoice] = useState<boolean | null>(null); // null: the visitor has not pressed Pause or Play yet
  const paused = choice ?? still;
  const root = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), dust = useRef<HTMLCanvasElement>(null), cursor = useRef<HTMLSpanElement>(null);
  const stop = useRef<(() => void) | null>(null), turn = useRef<number[]>([]);
  useStagePlay(stage, choice === false);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.25 });
    io.observe(root.current!);
    return () => { io.disconnect(); stop.current?.(); turn.current.forEach(clearTimeout); };
  }, []);

  const auto = tour && ready && !held && inView && !paused && !still && want === shown;
  useEffect(() => {
    if (!auto) return;
    const timer = setInterval(() => { if (!document.hidden) setWant((shown + 1) % worlds.length); }, HOLD_MS);
    return () => clearInterval(timer);
  }, [auto, shown, worlds.length]);

  const onDrawn = useCallback((slug: string) => {
    const at = worlds.findIndex((w) => w.slug === slug);
    if (at === shown) return setReady(true);
    if (at !== want) return;
    const old = stage.current?.querySelector<HTMLCanvasElement>(`[data-world="${worlds[shown].slug}"] canvas`), over = dust.current, c = cursor.current;
    stop.current?.();
    const flies = old && over && c && !still;
    if (flies) {
      const box = over.getBoundingClientRect(), r = c.getBoundingClientRect();
      stop.current = shatter(old, over, worlds[shown], { x: (r.left + r.width / 2 - box.left) / box.width, y: (r.top + r.height / 2 - box.top) / box.height });
    }
    setReady(true);
    setShown(at);
    // The words change colour together, when the wave has passed them; the header and the menu, further off, a little later.
    turn.current.forEach(clearTimeout);
    turn.current = [setLight, setBar].map((set, n) => window.setTimeout(() => set(!!worlds[at].light), flies ? [260, 540][n] : 0));
  }, [worlds, shown, want, still]);

  const pick = (n: number) => { setTour(false); setWant(n); };
  const world = worlds[shown];
  // The old scene stays on top until the new one has drawn. Same keys throughout, so the new one is never started twice.
  const live = want === shown ? [shown] : [want, shown];

  return (
    // Up under the header (65px with its line), which globals.css makes see-through while data-header is set.
    <section ref={root} aria-labelledby="hero-title" data-header={top ? (bar ? "light" : "dark") : undefined}
      className={cn("relative -mt-[65px] flex h-svh min-h-[600px] flex-col overflow-hidden bg-stage font-mono transition-colors duration-150 sm:min-h-[640px] lg:min-h-[580px]", light ? "text-stage" : "text-ink")}>
      <div ref={stage} className="own-controls absolute inset-0">
        {live.map((n) => <Scene key={worlds[n].slug} world={worlds[n]} paused={paused} picture={!ready && n === 0} onDrawn={onDrawn} />)}
        <canvas ref={dust} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
      </div>

      {/* The words. The pointer goes through them to the scene, except on the buttons. */}
      <div className="pointer-events-none relative mx-auto flex w-full max-w-content flex-1 items-start justify-center px-2 pt-[104px] text-center sm:px-3 sm:pt-[120px] lg:pt-[clamp(104px,18svh,220px)]">
        <div className="flex max-w-[900px] flex-col items-center">
          <h1 id="hero-title" className="heading text-[clamp(44px,7vw,104px)] leading-[1] text-balance">
            <span aria-hidden="true" className={light ? undefined : "text-accent"}>&gt; </span>
            <span className={light ? "bg-accent" : "text-accent"}>ASCII</span> art for your website.<span ref={cursor} aria-hidden="true" className="cursor-blink ml-[0.1em]" />
          </h1>
          <p className="mt-2 max-w-[54ch] text-[15px] leading-[1.75] text-balance sm:mt-3 sm:text-[16px]">
            Whole templates, animations and components. Copy a prompt, paste it into your AI tool, and it&apos;s on your site.
          </p>
          <div className="pointer-events-auto mt-3 flex flex-wrap justify-center gap-2 sm:mt-4">
            <ActionLink href="/templates/" look={light ? "light-primary" : "primary"} arrow>Browse Templates</ActionLink>
            <ActionLink href="/animations/" look={light ? "light-quiet" : "scene-quiet"}>Explore Animations</ActionLink>
          </div>
        </div>
      </div>

      {/* The worlds, by the name of the template each belongs to. */}
      <div className={cn("relative h-7 border-t transition-colors duration-150", bar ? "border-stage/20 text-stage" : "border-ink/20 text-ink")} onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHeld(false); }}>
        <div className="mx-auto flex h-full max-w-content items-center gap-[12px] px-2 sm:gap-2 text-[14px] sm:px-3">
          <ul aria-label="Scene behind the headline" className="-ml-[6px] flex min-[380px]:-ml-1 sm:-ml-[10px] min-w-0 gap-[2px]">
            {worlds.map((w, n) => (
              <li key={w.slug}>
                <button type="button" aria-label={w.name} aria-pressed={n === want} onClick={() => pick(n)}
                  className={cn("flex h-4 items-center gap-[1ch] rounded-xs px-[6px] min-[380px]:px-1 sm:px-[10px] whitespace-nowrap transition-colors duration-150", n === want ? "bg-accent text-stage" : bar ? "hover:bg-stage/10" : "hover:bg-stage/40")}>
                  <span aria-hidden="true" className="nums">{String(n + 1).padStart(2, "0")}</span>
                  <span aria-hidden="true" className="hidden lg:inline">{w.name}</span>
                </button>
              </li>
            ))}
          </ul>
          <Link href={`/templates/${world.slug}/`} className="ml-auto inline-flex h-4 shrink-0 items-center underline-offset-4 hover:underline">
            <span>Get<span className="max-[349px]:sr-only"> this hero</span><span className="sr-only">: {world.name}</span></span>
          </Link>
          <button type="button" onClick={() => setChoice(!paused)} className="inline-flex h-4 w-[5ch] shrink-0 items-center underline-offset-4 hover:underline">
            {paused ? "Play" : "Pause"}
          </button>
        </div>
      </div>
    </section>
  );
}
