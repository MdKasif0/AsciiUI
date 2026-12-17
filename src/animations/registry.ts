// Every piece loaded at once, for the lab and the poster page. The site's pages use catalog.ts, which loads
// each piece only when it is needed.
import type { ComponentType } from "react";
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

export { JOBS, type Job, type Piece, type PieceMeta } from "./catalog";

const piece = <P,>(meta: PieceMeta, Component: ComponentType<P>, defaults: object): Piece =>
  ({ meta, Component: Component as unknown as Piece["Component"], defaults: { ...defaults }, preview: { ...PREVIEWS[meta.slug] } });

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
];

export const pieceBySlug = (slug: string) => PIECES.find((p) => p.meta.slug === slug);
