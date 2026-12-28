// Server and build-time only. Each piece's meta lives in its "use client" file, so a server component that
// imports it gets a client reference, not the object. This reads the literal from the file instead.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import type { PieceMeta } from "@/animations/catalog";

export type ServerPieceMeta = PieceMeta;
/** Library order: the grid, previous and next. A piece missing here goes last. */
export const ORDER = ["fluid-hero", "medusa", "globe", "starfield", "ripple-field", "drifting-dunes", "matrix-rain", "terrain-wave", "aurora-ribbon", "horizon-grid", "koi-pond", "ascii-video", "ascii-image", "logo-3d", "wordmark-assemble", "scramble-reveal", "orbit-loader", "pulse-wave", "torus-knot", "solar-eclipse", "pagoda-dusk", "text-effect", "signal-lost", "flashlight", "magnetic-field", "firefly-swarm", "aurora-range", "lighthouse-coast", "night-city", "desert-highway", "campfire", "rain-glass", "cloudscape", "growing-tree", "murmuration", "deep-whale", "ringed-planet", "accretion-disk", "reaction-diffusion", "ignite-title", "image-dissolve", "scroll-morph", "meadow-wall", "panda-lake", "galleon-cove", "bloom-branch", "lantern-isle", "redwood-trail", "snack-podium", "reaching-hands", "glass-torus", "lotus-camera", "studio-bike", "neon-coupe", "rocket-launch", "soda-splash", "tuna-wave", "balloon-canopy", "ink-cloud", "smash-burger", "sheep-hill", "koi-sun", "lantern-bridge", "tentacle-field", "cabin-sunset", "storm-front", "tokyo-fireworks", "circuit-trace", "first-snow", "pendulum-clock", "hourglass", "heartbeat-line", "web-weaver", "yarn-cat", "jelly-raid", "autumn-leaves", "weather-scene", "summit-trail", "open-sign", "parcel-run", "goal-flask", "voice-orb", "status-coin", "vault-door", "crane-stack", "night-owl", "bank-card", "castle-strength", "paper-plane", "balance-scale", "record-player", "little-town", "window-seat", "service-rack", "waiting-line", "prize-wheel", "desk-lamp", "paper-shredder", "stage-curtain", "gift-box", "birthday-cake", "daylight-map", "moon-tonight", "speed-dial", "data-skyline", "instant-photo", "nixie-countdown", "pool-race", "marble-run", "plug-socket", "good-dog", "cookie-bites", "streak-garden", "slide-projector", "bookshelf", "misty-valley", "marble-arch", "quiet-coast", "shield-dome", "alpine-meadow", "island-grove", "city-park", "light-fibres", "glass-mind", "lily-pond", "track-bike", "river-cabin", "grumpy-pup", "ramen-bowl", "glass-tiles", "lone-tree", "dune-eclipse", "orbit-earth", "pendant-lamp"];

const dir = () => join(process.cwd(), "src", "animations", "pieces");

const source = (slug: string) => {
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`Bad slug: ${slug}`);
  return readFileSync(join(dir(), `${slug}.tsx`), "utf8");
};
/** A literal from the piece's own file. These literals hold only strings, numbers, booleans, arrays and objects. */
const literal = (slug: string, re: RegExp) => {
  const m = re.exec(source(slug));
  if (!m) throw new Error(`${slug}: no literal for ${re}`);
  // Drop the type assertions inside (`] as Place[],`, `"kohaku" as "kohaku" | "gold",`): what is left is plain JavaScript.
  return new Function(`return (${m[1].replace(/(?<=[\]}"'\d])\s+as\s+[^\n]*?(?=,\s*\w+:|,\s*\n|\n)/g, "")});`)();
};

/** The meta of one piece, from its file. */
export const readPieceMeta = (slug: string): ServerPieceMeta => literal(slug, /export const meta = (\{[\s\S]*?\n\}) as const;/);
/** The defaults of one piece, from its file. */
export const readPieceDefaults = (slug: string): Record<string, unknown> => literal(slug, /export const defaults = (\{[\s\S]*?\})(?: as const)?;\n/);

/** Every piece slug, from the files, in library order. */
export const pieceSlugs = () => readdirSync(dir()).filter((f) => f.endsWith(".tsx")).map((f) => f.slice(0, -4))
  .sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99));
/** Meta and defaults of every piece, for the client, which loads each piece's code only when it shows it. */
export const readCatalog = () => pieceSlugs().map((slug) => ({ meta: readPieceMeta(slug), defaults: readPieceDefaults(slug) }));
