"use client";

// What the grid, the detail pages and the home page need to know about the pieces, with no piece code in it.
// Each piece's code loads on its own (next/dynamic) when its stage is about to be seen.
import dynamic from "next/dynamic";
import { createElement as h, type ComponentType } from "react";
import type { PieceProps, PresetName, StyleName } from "./runtime/ascii-stage";
import POSTER_VERSIONS_JSON from "./poster-versions.json";
const POSTER_VERSIONS: Record<string, string> = POSTER_VERSIONS_JSON;

/** The four jobs, in filter order. */
export const JOBS = ["Hero backgrounds", "Brand and content", "Transitions and loaders", "Interaction and states"] as const;
export type Job = (typeof JOBS)[number];

export type PieceMeta = {
  slug: string; name: string; job: Job; use: string; description: string; tags: readonly string[];
  /** CSS aspect-ratio the piece keeps when no className sizes it. */
  aspect: string; defaultPreset: PresetName; posterT: number; layers: readonly string[];
  /** Seconds after which the piece repeats exactly, or null when it evolves without a visible repeat. */
  loopSeconds?: number | null;
  /** The frame rate it is built for. */
  fps?: number;
  /** The glyph style it draws in under its default preset, when that is not the preset's own. */
  style?: StyleName;
};
export type PieceComponent = ComponentType<PieceProps & Record<string, unknown>>;
/** preview: props for cards and the lab, on top of the defaults (a wipe that loops, say). */
export type Piece = { meta: PieceMeta; Component: PieceComponent; defaults: Record<string, unknown>; preview: Record<string, unknown> };

/** Style names and labels, as in the runtime's STYLES (check:prompts keeps them equal), without loading it. */
export const STYLE_LABELS: Record<StyleName, string> = {
  classic: "Classic", detailed: "Detailed", blocks: "Blocks", braille: "Braille", dots: "Round dots",
  dither: "Dither", tiles: "Tiles", bricks: "Bricks", phosphor: "Phosphor", sparse: "Sparse",
};
export const STYLE_NAMES = Object.keys(STYLE_LABELS) as StyleName[];

const ui = "var(--font-ui, ui-sans-serif, system-ui, sans-serif)";
/** Extra props the site shows a piece with: a headline inside the hero, a link under the 404. */
export const PREVIEWS: Record<string, Record<string, unknown>> = {
  // On the site the stage plays through on its own; in a page it follows the scroll.
  "scroll-morph": { progressSource: "time" },
  "fluid-hero": {
    children: h("div", { style: { fontFamily: ui, color: "#F4F1EA" } },
      h("h2", { style: { fontSize: "clamp(32px, 5vw, 64px)", lineHeight: 1.02, letterSpacing: "-0.02em", fontWeight: 600, margin: 0 } }, "Ship the thing people remember."),
      h("p", { style: { fontSize: "clamp(15px, 1.4vw, 18px)", lineHeight: 1.5, color: "#B9B5AC", margin: "16px 0 24px", maxWidth: "30rem" } }, "A headline over live ink. Move your cursor through it, or tap to make a splash."),
      h("a", { href: "#", style: { display: "inline-block", padding: "10px 18px", background: "#F4F1EA", color: "#0B0B0C", textDecoration: "none", fontSize: 15 } }, "Get started")),
  },
  "text-effect": {
    // No colour of its own: the text takes the stage's (light on black, dark ink on a white stage).
    style: { margin: 0, padding: "clamp(24px, 6vw, 80px)", fontFamily: ui, fontSize: "clamp(32px, 6vw, 72px)", lineHeight: 1.05, letterSpacing: "-0.02em", fontWeight: 600 },
  },
  "scramble-reveal": { loop: true },
  // On the site these play by themselves until someone presses them, and the dates run on.
  "prize-wheel": { demo: true },
  "paper-shredder": { demo: true },
  "stage-curtain": { demo: true },
  "gift-box": { demo: true },
  "birthday-cake": { demo: true },
  "speed-dial": { demo: true },
  "instant-photo": { demo: true },
  "plug-socket": { status: "demo" },
  "good-dog": { demo: true },
  "cookie-bites": { demo: true },
  "streak-garden": { demo: true },
  "bookshelf": { demo: true },
  "pool-race": { repeat: true },
  "daylight-map": { time: "day" },
  "moon-tonight": { date: "month" },
  "web-weaver": {
    children: h("a", { href: "#", style: { display: "inline-block", padding: "0.45em 1.1em", borderRadius: 8, background: "#FFB24A", color: "#141210", textDecoration: "none", fontFamily: ui, fontSize: "clamp(11px, 1.6cqw, 15px)", fontWeight: 600 } }, "New project"),
  },
  "yarn-cat": {
    children: h("a", { href: "#", style: { display: "inline-block", padding: "0.45em 1.1em", borderRadius: 8, background: "#F0913C", color: "#141210", textDecoration: "none", fontFamily: ui, fontSize: "clamp(11px, 1.6cqw, 15px)", fontWeight: 600 } }, "Back to home"),
  },
  "signal-lost": {
    children: h("a", { href: "#", style: { padding: "8px 16px", border: "1px solid #3A3A42", color: "#E8E5DE", background: "rgba(0,0,0,0.6)", textDecoration: "none", fontFamily: ui, fontSize: 14 } }, "Back to home"),
  },
};

const lazy = (load: () => Promise<{ default: ComponentType<never> }>) => dynamic(load as () => Promise<{ default: PieceComponent }>, { ssr: false });
/** One loader per piece. Each import() is written out so the bundler makes one chunk per piece. */
export const LOADERS: Record<string, PieceComponent> = {
  "fluid-hero": lazy(() => import("./pieces/fluid-hero")),
  medusa: lazy(() => import("./pieces/medusa")),
  globe: lazy(() => import("./pieces/globe")),
  "ascii-video": lazy(() => import("./pieces/ascii-video")),
  "ascii-image": lazy(() => import("./pieces/ascii-image")),
  "logo-3d": lazy(() => import("./pieces/logo-3d")),
  "wordmark-assemble": lazy(() => import("./pieces/wordmark-assemble")),
  "scramble-reveal": lazy(() => import("./pieces/scramble-reveal")),
  "orbit-loader": lazy(() => import("./pieces/orbit-loader")),
  "text-effect": lazy(() => import("./pieces/text-effect")),
  "signal-lost": lazy(() => import("./pieces/signal-lost")),
  flashlight: lazy(() => import("./pieces/flashlight")),
  "matrix-rain": lazy(() => import("./pieces/matrix-rain")),
  starfield: lazy(() => import("./pieces/starfield")),
  "ripple-field": lazy(() => import("./pieces/ripple-field")),
  "drifting-dunes": lazy(() => import("./pieces/drifting-dunes")),
  "terrain-wave": lazy(() => import("./pieces/terrain-wave")),
  "torus-knot": lazy(() => import("./pieces/torus-knot")),
  "pulse-wave": lazy(() => import("./pieces/pulse-wave")),
  "magnetic-field": lazy(() => import("./pieces/magnetic-field")),
  "aurora-ribbon": lazy(() => import("./pieces/aurora-ribbon")),
  "solar-eclipse": lazy(() => import("./pieces/solar-eclipse")),
  "horizon-grid": lazy(() => import("./pieces/horizon-grid")),
  "firefly-swarm": lazy(() => import("./pieces/firefly-swarm")),
  "pagoda-dusk": lazy(() => import("./pieces/pagoda-dusk")),
  "koi-pond": lazy(() => import("./pieces/koi-pond")),
  "aurora-range": lazy(() => import("./pieces/aurora-range")),
  "lighthouse-coast": lazy(() => import("./pieces/lighthouse-coast")),
  "night-city": lazy(() => import("./pieces/night-city")),
  "desert-highway": lazy(() => import("./pieces/desert-highway")),
  "campfire": lazy(() => import("./pieces/campfire")),
  "rain-glass": lazy(() => import("./pieces/rain-glass")),
  "cloudscape": lazy(() => import("./pieces/cloudscape")),
  "growing-tree": lazy(() => import("./pieces/growing-tree")),
  "murmuration": lazy(() => import("./pieces/murmuration")),
  "deep-whale": lazy(() => import("./pieces/deep-whale")),
  "ringed-planet": lazy(() => import("./pieces/ringed-planet")),
  "accretion-disk": lazy(() => import("./pieces/accretion-disk")),
  "reaction-diffusion": lazy(() => import("./pieces/reaction-diffusion")),
  "ignite-title": lazy(() => import("./pieces/ignite-title")),
  "image-dissolve": lazy(() => import("./pieces/image-dissolve")),
  "scroll-morph": lazy(() => import("./pieces/scroll-morph")),
  "meadow-wall": lazy(() => import("./pieces/meadow-wall")),
  "panda-lake": lazy(() => import("./pieces/panda-lake")),
  "galleon-cove": lazy(() => import("./pieces/galleon-cove")),
  "bloom-branch": lazy(() => import("./pieces/bloom-branch")),
  "lantern-isle": lazy(() => import("./pieces/lantern-isle")),
  "redwood-trail": lazy(() => import("./pieces/redwood-trail")),
  "snack-podium": lazy(() => import("./pieces/snack-podium")),
  "reaching-hands": lazy(() => import("./pieces/reaching-hands")),
  "glass-torus": lazy(() => import("./pieces/glass-torus")),
  "lotus-camera": lazy(() => import("./pieces/lotus-camera")),
  "studio-bike": lazy(() => import("./pieces/studio-bike")),
  "neon-coupe": lazy(() => import("./pieces/neon-coupe")),
  "rocket-launch": lazy(() => import("./pieces/rocket-launch")),
  "soda-splash": lazy(() => import("./pieces/soda-splash")),
  "tuna-wave": lazy(() => import("./pieces/tuna-wave")),
  "balloon-canopy": lazy(() => import("./pieces/balloon-canopy")),
  "ink-cloud": lazy(() => import("./pieces/ink-cloud")),
  "smash-burger": lazy(() => import("./pieces/smash-burger")),
  "sheep-hill": lazy(() => import("./pieces/sheep-hill")),
  "koi-sun": lazy(() => import("./pieces/koi-sun")),
  "lantern-bridge": lazy(() => import("./pieces/lantern-bridge")),
  "tentacle-field": lazy(() => import("./pieces/tentacle-field")),
  "cabin-sunset": lazy(() => import("./pieces/cabin-sunset")),
  "storm-front": lazy(() => import("./pieces/storm-front")),
  "tokyo-fireworks": lazy(() => import("./pieces/tokyo-fireworks")),
  "circuit-trace": lazy(() => import("./pieces/circuit-trace")),
  "first-snow": lazy(() => import("./pieces/first-snow")),
  "pendulum-clock": lazy(() => import("./pieces/pendulum-clock")),
  "hourglass": lazy(() => import("./pieces/hourglass")),
  "heartbeat-line": lazy(() => import("./pieces/heartbeat-line")),
  "web-weaver": lazy(() => import("./pieces/web-weaver")),
  "yarn-cat": lazy(() => import("./pieces/yarn-cat")),
  "jelly-raid": lazy(() => import("./pieces/jelly-raid")),
  "autumn-leaves": lazy(() => import("./pieces/autumn-leaves")),
  "weather-scene": lazy(() => import("./pieces/weather-scene")),
  "summit-trail": lazy(() => import("./pieces/summit-trail")),
  "open-sign": lazy(() => import("./pieces/open-sign")),
  "parcel-run": lazy(() => import("./pieces/parcel-run")),
  "goal-flask": lazy(() => import("./pieces/goal-flask")),
  "voice-orb": lazy(() => import("./pieces/voice-orb")),
  "status-coin": lazy(() => import("./pieces/status-coin")),
  "vault-door": lazy(() => import("./pieces/vault-door")),
  "crane-stack": lazy(() => import("./pieces/crane-stack")),
  "night-owl": lazy(() => import("./pieces/night-owl")),
  "bank-card": lazy(() => import("./pieces/bank-card")),
  "castle-strength": lazy(() => import("./pieces/castle-strength")),
  "paper-plane": lazy(() => import("./pieces/paper-plane")),
  "balance-scale": lazy(() => import("./pieces/balance-scale")),
  "record-player": lazy(() => import("./pieces/record-player")),
  "little-town": lazy(() => import("./pieces/little-town")),
  "window-seat": lazy(() => import("./pieces/window-seat")),
  "service-rack": lazy(() => import("./pieces/service-rack")),
  "waiting-line": lazy(() => import("./pieces/waiting-line")),
  "prize-wheel": lazy(() => import("./pieces/prize-wheel")),
  "desk-lamp": lazy(() => import("./pieces/desk-lamp")),
  "paper-shredder": lazy(() => import("./pieces/paper-shredder")),
  "stage-curtain": lazy(() => import("./pieces/stage-curtain")),
  "gift-box": lazy(() => import("./pieces/gift-box")),
  "birthday-cake": lazy(() => import("./pieces/birthday-cake")),
  "daylight-map": lazy(() => import("./pieces/daylight-map")),
  "moon-tonight": lazy(() => import("./pieces/moon-tonight")),
  "speed-dial": lazy(() => import("./pieces/speed-dial")),
  "data-skyline": lazy(() => import("./pieces/data-skyline")),
  "instant-photo": lazy(() => import("./pieces/instant-photo")),
  "nixie-countdown": lazy(() => import("./pieces/nixie-countdown")),
  "pool-race": lazy(() => import("./pieces/pool-race")),
  "marble-run": lazy(() => import("./pieces/marble-run")),
  "plug-socket": lazy(() => import("./pieces/plug-socket")),
  "good-dog": lazy(() => import("./pieces/good-dog")),
  "cookie-bites": lazy(() => import("./pieces/cookie-bites")),
  "streak-garden": lazy(() => import("./pieces/streak-garden")),
  "slide-projector": lazy(() => import("./pieces/slide-projector")),
  "bookshelf": lazy(() => import("./pieces/bookshelf")),
  "misty-valley": lazy(() => import("./pieces/misty-valley")),
  "marble-arch": lazy(() => import("./pieces/marble-arch")),
  "quiet-coast": lazy(() => import("./pieces/quiet-coast")),
  "shield-dome": lazy(() => import("./pieces/shield-dome")),
  "alpine-meadow": lazy(() => import("./pieces/alpine-meadow")),
  "island-grove": lazy(() => import("./pieces/island-grove")),
  "city-park": lazy(() => import("./pieces/city-park")),
  "light-fibres": lazy(() => import("./pieces/light-fibres")),
  "glass-mind": lazy(() => import("./pieces/glass-mind")),
  "lily-pond": lazy(() => import("./pieces/lily-pond")),
  "track-bike": lazy(() => import("./pieces/track-bike")),
  "river-cabin": lazy(() => import("./pieces/river-cabin")),
  "grumpy-pup": lazy(() => import("./pieces/grumpy-pup")),
  "ramen-bowl": lazy(() => import("./pieces/ramen-bowl")),
  "glass-tiles": lazy(() => import("./pieces/glass-tiles")),
  "lone-tree": lazy(() => import("./pieces/lone-tree")),
  "dune-eclipse": lazy(() => import("./pieces/dune-eclipse")),
  "orbit-earth": lazy(() => import("./pieces/orbit-earth")),
  "pendant-lamp": lazy(() => import("./pieces/pendant-lamp")),
};

/** A piece from the meta and defaults the server read from its file, with its loader. */
export const lazyPiece = ({ meta, defaults }: { meta: PieceMeta; defaults: Record<string, unknown> }): Piece =>
  ({ meta, defaults, preview: PREVIEWS[meta.slug] ?? {}, Component: LOADERS[meta.slug] });

/** Pieces drawn in the DOM (no glyph style, no canvas). */
export const DOM_PIECES = new Set(["text-effect"]);
/**
 * A piece's poster: its default look, a glyph style's, or (light) its default look drawn transparent on white. The URL
 * carries a hash of the piece's poster images (pnpm posters writes it): the host caches /posters for a year.
 */
export const posterSrc = (slug: string, style = "", light = false) => file(slug, light ? "-light" : style && !DOM_PIECES.has(slug) ? `-${style}` : "");
const file = (slug: string, end: string) => `/posters/${slug}${end}.webp${POSTER_VERSIONS[slug] ? `?v=${POSTER_VERSIONS[slug]}` : ""}`;
/** The default look at 400 px, for a strip of little pictures. */
export const posterThumb = (slug: string) => file(slug, "-thumb");
/** And at 720 px. */
export const posterSmall = (slug: string) => file(slug, "-small");
/** Both widths of the default look, for srcSet, so a phone fetches a third of the bytes. The other looks have only the one. */
export const posterSet = (slug: string, { style = "", light = false, portrait = false } = {}) => (light || (style && !DOM_PIECES.has(slug)) ? undefined : `${posterSmall(slug)} 720w, ${posterSrc(slug)} ${portrait ? 960 : 1200}w`);
/** The part of the home page's first picture that phones show (`heroPiece` in scripts/poster-files.ts). */
export const posterPhone = (slug: string) => file(slug, "-phone");
