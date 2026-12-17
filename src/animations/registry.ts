import { createElement as h, type ComponentType } from "react";
import type { PieceProps, PresetName } from "./runtime/ascii-stage";
import FluidHero, { defaults as fluidDefaults, meta as fluidMeta } from "./pieces/fluid-hero";
import AsciiImage, { defaults as imageDefaults, meta as imageMeta } from "./pieces/ascii-image";
import Logo3D, { defaults as logoDefaults, meta as logoMeta } from "./pieces/logo-3d";
import TextEffect, { defaults as textDefaults, meta as textMeta } from "./pieces/text-effect";
import Medusa, { defaults as medusaDefaults, meta as medusaMeta } from "./pieces/medusa";
import AsciiVideo, { defaults as videoDefaults, meta as videoMeta } from "./pieces/ascii-video";
import ScrambleReveal, { defaults as scrambleDefaults, meta as scrambleMeta } from "./pieces/scramble-reveal";
import Globe, { defaults as globeDefaults, meta as globeMeta } from "./pieces/globe";
import OrbitLoader, { defaults as loaderDefaults, meta as loaderMeta } from "./pieces/orbit-loader";
import SignalLost, { defaults as lostDefaults, meta as lostMeta } from "./pieces/signal-lost";
import Flashlight, { defaults as flashDefaults, meta as flashMeta } from "./pieces/flashlight";
import WordmarkAssemble, { defaults as wordmarkDefaults, meta as wordmarkMeta } from "./pieces/wordmark-assemble";
import TerrainWave, { defaults as terrainDefaults, meta as terrainMeta } from "./pieces/terrain-wave";
import TorusKnot, { defaults as knotDefaults, meta as knotMeta } from "./pieces/torus-knot";
import PulseWave, { defaults as pulseDefaults, meta as pulseMeta } from "./pieces/pulse-wave";
import MagneticField, { defaults as magneticDefaults, meta as magneticMeta } from "./pieces/magnetic-field";
import AuroraRibbon, { defaults as auroraDefaults, meta as auroraMeta } from "./pieces/aurora-ribbon";
import SolarEclipse, { defaults as eclipseDefaults, meta as eclipseMeta } from "./pieces/solar-eclipse";
import HorizonGrid, { defaults as horizonDefaults, meta as horizonMeta } from "./pieces/horizon-grid";
import FireflySwarm, { defaults as fireflyDefaults, meta as fireflyMeta } from "./pieces/firefly-swarm";
import PagodaDusk, { defaults as pagodaDefaults, meta as pagodaMeta } from "./pieces/pagoda-dusk";
import KoiPond, { defaults as koiDefaults, meta as koiMeta } from "./pieces/koi-pond";

/** The four jobs, in filter order. */
export const JOBS = ["Hero backgrounds", "Brand and content", "Transitions and loaders", "Interaction and states"] as const;
export type Job = (typeof JOBS)[number];

export type PieceMeta = {
  slug: string; name: string; job: Job; use: string; description: string; tags: readonly string[];
  /** CSS aspect-ratio the piece keeps when no className sizes it. */
  aspect: string; defaultPreset: PresetName; posterT: number; layers: readonly string[];
};
/** preview: props for library cards and the lab, on top of the defaults (a wipe that loops, say). */
export type Piece = { meta: PieceMeta; Component: ComponentType<PieceProps & Record<string, unknown>>; defaults: Record<string, unknown>; preview: Record<string, unknown> };

const piece = <P,>(meta: PieceMeta, Component: ComponentType<P>, defaults: object, preview: object = {}): Piece =>
  ({ meta, Component: Component as unknown as Piece["Component"], defaults: { ...defaults }, preview: { ...preview } });

/** Every animated piece, in library order. */
export const PIECES: Piece[] = [
  piece(fluidMeta, FluidHero, fluidDefaults, {
    children: h("div", { style: { fontFamily: "var(--font-ui, ui-sans-serif, system-ui, sans-serif)", color: "#F4F1EA" } },
      h("h2", { style: { fontSize: "clamp(32px, 5vw, 64px)", lineHeight: 1.02, letterSpacing: "-0.02em", fontWeight: 600, margin: 0 } }, "Ship the thing people remember."),
      h("p", { style: { fontSize: "clamp(15px, 1.4vw, 18px)", lineHeight: 1.5, color: "#B9B5AC", margin: "16px 0 24px", maxWidth: "30rem" } }, "A headline over live ink. Move your cursor through it, or tap to make a splash."),
      h("a", { href: "#", style: { display: "inline-block", padding: "10px 18px", background: "#F4F1EA", color: "#0B0B0C", textDecoration: "none", fontSize: 15 } }, "Get started")),
  }),
  piece(globeMeta, Globe, globeDefaults),
  piece(imageMeta, AsciiImage, imageDefaults),
  piece(logoMeta, Logo3D, logoDefaults),
  piece(textMeta, TextEffect, textDefaults, {
    style: { margin: 0, padding: "clamp(24px, 6vw, 80px)", color: "#F4F1EA", fontFamily: "var(--font-ui, ui-sans-serif, system-ui, sans-serif)", fontSize: "clamp(32px, 6vw, 72px)", lineHeight: 1.05, letterSpacing: "-0.02em", fontWeight: 600 },
  }),
  piece(medusaMeta, Medusa, medusaDefaults),
  piece(wordmarkMeta, WordmarkAssemble, wordmarkDefaults),
  piece(videoMeta, AsciiVideo, videoDefaults),
  piece(scrambleMeta, ScrambleReveal, scrambleDefaults, { loop: true }),
  piece(loaderMeta, OrbitLoader, loaderDefaults),
  piece(lostMeta, SignalLost, lostDefaults, {
    children: h("a", { href: "#", style: { padding: "8px 16px", border: "1px solid #3A3A42", color: "#E8E5DE", background: "rgba(0,0,0,0.6)", textDecoration: "none", fontFamily: "var(--font-ui, ui-sans-serif, system-ui, sans-serif)", fontSize: 14 } }, "Back to home"),
  }),
  piece(flashMeta, Flashlight, flashDefaults),
  piece(terrainMeta, TerrainWave, terrainDefaults, {
    children: h("div", { style: { fontFamily: "var(--font-ui, ui-sans-serif, system-ui, sans-serif)", color: "#F4F1EA" } },
      h("h2", { style: { fontSize: "clamp(28px, 4.5vw, 56px)", lineHeight: 1.04, letterSpacing: "-0.02em", fontWeight: 600, margin: 0 } }, "Built for scale."),
      h("p", { style: { fontSize: "clamp(14px, 1.3vw, 17px)", lineHeight: 1.5, color: "#B9B5AC", margin: "12px 0 0", maxWidth: "28rem" } }, "Topographic ridges in live glyphs. Move your cursor to raise a swell.")),
  }),
  piece(knotMeta, TorusKnot, knotDefaults),
  piece(pulseMeta, PulseWave, pulseDefaults),
  piece(magneticMeta, MagneticField, magneticDefaults),
  piece(auroraMeta, AuroraRibbon, auroraDefaults, {
    children: h("div", { style: { fontFamily: "var(--font-ui, ui-sans-serif, system-ui, sans-serif)", color: "#F4F1EA" } },
      h("h2", { style: { fontSize: "clamp(28px, 4.5vw, 56px)", lineHeight: 1.04, letterSpacing: "-0.02em", fontWeight: 600, margin: 0 } }, "Light in motion."),
      h("p", { style: { fontSize: "clamp(14px, 1.3vw, 17px)", lineHeight: 1.5, color: "#D6D2C9", margin: "12px 0 0", maxWidth: "28rem" } }, "Silky aurora ribbons rendered in live glyphs.")),
  }),
  piece(eclipseMeta, SolarEclipse, eclipseDefaults),
  piece(horizonMeta, HorizonGrid, horizonDefaults),
  piece(fireflyMeta, FireflySwarm, fireflyDefaults),
  piece(pagodaMeta, PagodaDusk, pagodaDefaults),
  piece(koiMeta, KoiPond, koiDefaults),
];

export const pieceBySlug = (slug: string) => PIECES.find((p) => p.meta.slug === slug);
