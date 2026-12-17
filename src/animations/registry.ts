// Every piece loaded at once, for the lab and the poster page. The site's pages use catalog.ts, which loads
// each piece only when it is needed.
import { createElement as h, type ComponentType } from "react";
import { PREVIEWS, type Piece, type PieceMeta } from "./catalog";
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
import MatrixRain, { defaults as rainDefaults, meta as rainMeta } from "./pieces/matrix-rain";
import Starfield, { defaults as starDefaults, meta as starMeta } from "./pieces/starfield";
import RippleField, { defaults as rippleDefaults, meta as rippleMeta } from "./pieces/ripple-field";
import DriftingDunes, { defaults as dunesDefaults, meta as dunesMeta } from "./pieces/drifting-dunes";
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
import AuroraRange, { defaults as auroraRangeDefaults, meta as auroraRangeMeta } from "./pieces/aurora-range";
import LighthouseCoast, { defaults as lighthouseCoastDefaults, meta as lighthouseCoastMeta } from "./pieces/lighthouse-coast";
import NightCity, { defaults as nightCityDefaults, meta as nightCityMeta } from "./pieces/night-city";
import DesertHighway, { defaults as desertHighwayDefaults, meta as desertHighwayMeta } from "./pieces/desert-highway";
import Campfire, { defaults as campfireDefaults, meta as campfireMeta } from "./pieces/campfire";
import RainGlass, { defaults as rainGlassDefaults, meta as rainGlassMeta } from "./pieces/rain-glass";
import Cloudscape, { defaults as cloudscapeDefaults, meta as cloudscapeMeta } from "./pieces/cloudscape";
import GrowingTree, { defaults as growingTreeDefaults, meta as growingTreeMeta } from "./pieces/growing-tree";
import Murmuration, { defaults as murmurationDefaults, meta as murmurationMeta } from "./pieces/murmuration";
import DeepWhale, { defaults as deepWhaleDefaults, meta as deepWhaleMeta } from "./pieces/deep-whale";
import RingedPlanet, { defaults as ringedPlanetDefaults, meta as ringedPlanetMeta } from "./pieces/ringed-planet";
import AccretionDisk, { defaults as accretionDiskDefaults, meta as accretionDiskMeta } from "./pieces/accretion-disk";
import ReactionDiffusion, { defaults as reactionDiffusionDefaults, meta as reactionDiffusionMeta } from "./pieces/reaction-diffusion";
import IgniteTitle, { defaults as igniteTitleDefaults, meta as igniteTitleMeta } from "./pieces/ignite-title";
import ImageDissolve, { defaults as imageDissolveDefaults, meta as imageDissolveMeta } from "./pieces/image-dissolve";
import ScrollMorph, { defaults as scrollMorphDefaults, meta as scrollMorphMeta } from "./pieces/scroll-morph";

export { JOBS, type Job, type Piece, type PieceMeta } from "./catalog";

const piece = <P,>(meta: PieceMeta, Component: ComponentType<P>, defaults: object, preview: Record<string, unknown> = {}): Piece =>
  ({ meta, Component: Component as unknown as Piece["Component"], defaults: { ...defaults }, preview: { ...PREVIEWS[meta.slug], ...preview } });

/** Every animated piece, in library order. */
export const PIECES: Piece[] = [
  piece(fluidMeta, FluidHero, fluidDefaults),
  piece(globeMeta, Globe, globeDefaults),
  piece(imageMeta, AsciiImage, imageDefaults),
  piece(logoMeta, Logo3D, logoDefaults),
  piece(textMeta, TextEffect, textDefaults),
  piece(medusaMeta, Medusa, medusaDefaults),
  piece(wordmarkMeta, WordmarkAssemble, wordmarkDefaults),
  piece(videoMeta, AsciiVideo, videoDefaults),
  piece(scrambleMeta, ScrambleReveal, scrambleDefaults),
  piece(loaderMeta, OrbitLoader, loaderDefaults),
  piece(lostMeta, SignalLost, lostDefaults),
  piece(flashMeta, Flashlight, flashDefaults),
  piece(rainMeta, MatrixRain, rainDefaults),
  piece(starMeta, Starfield, starDefaults),
  piece(rippleMeta, RippleField, rippleDefaults),
  piece(dunesMeta, DriftingDunes, dunesDefaults),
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
  piece(auroraRangeMeta, AuroraRange, auroraRangeDefaults),
  piece(lighthouseCoastMeta, LighthouseCoast, lighthouseCoastDefaults),
  piece(nightCityMeta, NightCity, nightCityDefaults),
  piece(desertHighwayMeta, DesertHighway, desertHighwayDefaults),
  piece(campfireMeta, Campfire, campfireDefaults),
  piece(rainGlassMeta, RainGlass, rainGlassDefaults),
  piece(cloudscapeMeta, Cloudscape, cloudscapeDefaults),
  piece(growingTreeMeta, GrowingTree, growingTreeDefaults),
  piece(murmurationMeta, Murmuration, murmurationDefaults),
  piece(deepWhaleMeta, DeepWhale, deepWhaleDefaults),
  piece(ringedPlanetMeta, RingedPlanet, ringedPlanetDefaults),
  piece(accretionDiskMeta, AccretionDisk, accretionDiskDefaults),
  piece(reactionDiffusionMeta, ReactionDiffusion, reactionDiffusionDefaults),
  piece(igniteTitleMeta, IgniteTitle, igniteTitleDefaults),
  piece(imageDissolveMeta, ImageDissolve, imageDissolveDefaults),
  piece(scrollMorphMeta, ScrollMorph, scrollMorphDefaults),
];

export const pieceBySlug = (slug: string) => PIECES.find((p) => p.meta.slug === slug);
