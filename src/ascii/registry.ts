import type { ComponentType } from "react";
import BlockBanner from "./block-banner";
import DriftingDunes from "./drifting-dunes";
import ScrambleReveal from "./scramble-reveal";
import TicketStub from "./ticket-stub";
import ScissorsCutLine from "./scissors-cut-line";
import NotFound from "./not-found";
import EmptyInbox from "./empty-inbox";
import OrbitingBox from "./orbiting-box";
import TypingDots from "./typing-dots";
import RippleField from "./ripple-field";
import GlitchText from "./glitch-text";
import LoadingButton from "./loading-button";
import BoxCard from "./box-card";
import BlockProgressBar from "./block-progress-bar";
import BouncingBall from "./bouncing-ball";
import WaveBars from "./wave-bars";
import Starfield from "./starfield";
import Typewriter from "./typewriter";
import BoxedButton from "./boxed-button";
import BracketButton from "./bracket-button";
import LineSpinner from "./line-spinner";
import MatrixRain from "./matrix-rain";
import TerminalWindow from "./terminal-window";
import WaveDivider from "./wave-divider";
import { META, type AsciiMeta } from "./meta";

export { CATEGORIES, META, type AsciiCategory, type AsciiMeta } from "./meta";

/** Props every ASCII component accepts. Animated ones also take speed and paused. */
export type BaseAsciiProps = { color?: string; className?: string; speed?: number; paused?: boolean };

export type AsciiEntry = AsciiMeta & { Component: ComponentType<BaseAsciiProps> };

const COMPONENTS: Record<string, ComponentType<BaseAsciiProps>> = {
  "line-spinner": LineSpinner,
  "matrix-rain": MatrixRain,
  "block-banner": BlockBanner,
  "bracket-button": BracketButton,
  "terminal-window": TerminalWindow,
  "wave-divider": WaveDivider,
  "block-progress-bar": BlockProgressBar,
  "bouncing-ball": BouncingBall,
  "wave-bars": WaveBars,
  "starfield": Starfield,
  "typewriter": Typewriter,
  "boxed-button": BoxedButton,
  "orbiting-box": OrbitingBox,
  "typing-dots": TypingDots,
  "ripple-field": RippleField,
  "glitch-text": GlitchText,
  "loading-button": LoadingButton,
  "box-card": BoxCard,
  "drifting-dunes": DriftingDunes,
  "scramble-reveal": ScrambleReveal,
  "ticket-stub": TicketStub,
  "scissors-cut-line": ScissorsCutLine,
  "not-found": NotFound,
  "empty-inbox": EmptyInbox,
};

/** Metadata joined with the live component, in library order. */
export const registry: AsciiEntry[] = META.map((m) => ({ ...m, Component: COMPONENTS[m.slug] }));

export const getEntry = (slug: string) => registry.find((e) => e.slug === slug);
