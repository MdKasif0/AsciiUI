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

export const CATEGORIES = {
  loaders: "Loaders",
  backgrounds: "Backgrounds",
  text: "Text effects",
  buttons: "Buttons",
  cards: "Cards and frames",
  dividers: "Dividers",
  empty: "Empty states",
} as const;

export type AsciiCategory = keyof typeof CATEGORIES;

/** Props every ASCII component accepts. Animated ones also take speed and paused. */
export type BaseAsciiProps = { color?: string; className?: string };

export type AsciiEntry = {
  /** Also the file name: src/ascii/<slug>.tsx. The copied prompt is built from that file. */
  slug: string;
  name: string;
  category: AsciiCategory;
  description: string;
  tags: string[];
  /** Size of the default render, in characters. */
  cols: number;
  rows: number;
  animated: boolean;
  /** Example JSX, shown next to the preview and in the prompt. */
  usage: string;
  Component: ComponentType<BaseAsciiProps>;
};

const ORDER = Object.keys(CATEGORIES) as AsciiCategory[];

const ENTRIES: AsciiEntry[] = [
  {
    slug: "line-spinner",
    name: "Line spinner",
    category: "loaders",
    description: "A wheel of slash-drawn spokes in a dotted ring. The lit spoke sweeps round and leaves a fading trail.",
    tags: ["spinner", "loading", "status", "inline"],
    cols: 29,
    rows: 17,
    animated: true,
    usage: `<LineSpinner label="Loading" />`,
    Component: LineSpinner,
  },
  {
    slug: "matrix-rain",
    name: "Matrix rain",
    category: "backgrounds",
    description: "Near and far layers of glyph trails over a dot mesh, each fading from a bright head into dots.",
    tags: ["rain", "code", "background", "hero"],
    cols: 56,
    rows: 20,
    animated: true,
    usage: `<MatrixRain cols={56} rows={20} />`,
    Component: MatrixRain,
  },
  {
    slug: "block-banner",
    name: "Block-letter banner",
    category: "text",
    description: "Extruded block letters from an original bitmap font: solid face, dithered side, dotted ground.",
    tags: ["banner", "heading", "logo", "letters"],
    cols: 60,
    rows: 7,
    animated: false,
    usage: `<BlockBanner text="ASCII" depth={1} />`,
    Component: BlockBanner,
  },
  {
    slug: "bracket-button",
    name: "Bracket button",
    category: "buttons",
    description: "A real button in tall block brackets. Shaded ramps point at the label and ripple on hover and focus.",
    tags: ["button", "cta", "link", "keyboard"],
    cols: 22,
    rows: 3,
    animated: true,
    usage: `<BracketButton label="Continue" onClick={() => {}} />`,
    Component: BracketButton,
  },
  {
    slug: "terminal-window",
    name: "Terminal window",
    category: "cards",
    description: "A double-ruled terminal with a shaded title bar, dim output, a scroll track and a dithered shadow.",
    tags: ["terminal", "window", "code", "frame"],
    cols: 51,
    rows: 13,
    animated: false,
    usage: `<TerminalWindow title="~/asciiui" lines={["$ pnpm build", "  done"]} />`,
    Component: TerminalWindow,
  },
  {
    slug: "wave-divider",
    name: "Wave divider",
    category: "dividers",
    description: "A band of rolling swell: a clean crest line over a dithered body, three wave trains at different speeds.",
    tags: ["divider", "separator", "wave", "section"],
    cols: 72,
    rows: 6,
    animated: true,
    usage: `<WaveDivider cols={72} rows={6} label="Section" />`,
    Component: WaveDivider,
  },
  {
    slug: "block-progress-bar",
    name: "Block progress bar",
    category: "loaders",
    description: "Solid block fill with a 1/8-cell leading edge, a travelling sheen, a dithered track and a quarter ruler.",
    tags: ["progress", "loading", "bar", "upload"],
    cols: 40,
    rows: 4,
    animated: true,
    usage: `<BlockProgressBar value={62} label="Uploading" />`,
    Component: BlockProgressBar,
  },
  {
    slug: "bouncing-ball",
    name: "Bouncing ball",
    category: "loaders",
    description: "A lit, dithered sphere that bounces, squashes on landing and casts a shadow that tightens as it drops.",
    tags: ["ball", "loading", "3d", "playful"],
    cols: 31,
    rows: 15,
    animated: true,
    usage: `<BouncingBall label="Loading" />`,
    Component: BouncingBall,
  },
  {
    slug: "wave-bars",
    name: "Wave bars",
    category: "loaders",
    description: "Equaliser bars with eighth-block tops that rise and fall in a travelling wave, over a dithered reflection.",
    tags: ["equaliser", "audio", "loading", "bars"],
    cols: 32,
    rows: 8,
    animated: true,
    usage: `<WaveBars bars={11} rows={6} />`,
    Component: WaveBars,
  },
  {
    slug: "starfield",
    name: "Starfield",
    category: "backgrounds",
    description: "Stars fly out of a vanishing point, growing from dots into bright glyphs, the nearest leaving streaks.",
    tags: ["stars", "space", "warp", "hero"],
    cols: 56,
    rows: 20,
    animated: true,
    usage: `<Starfield cols={56} rows={20} />`,
    Component: Starfield,
  },
  {
    slug: "typewriter",
    name: "Typewriter",
    category: "text",
    description: "Types with a human rhythm, holds, erases and moves on, with a faint ghost of the text still to come.",
    tags: ["typing", "headline", "cursor", "rotate"],
    cols: 19,
    rows: 1,
    animated: true,
    usage: `<Typewriter text={["Build it in ASCII.", "Ship it tonight."]} cursorColor="#FFB000" />`,
    Component: Typewriter,
  },
  {
    slug: "boxed-button",
    name: "Boxed button",
    category: "buttons",
    description: "A real button drawn as a box on a dithered offset shadow. Hover thickens the frame; pressing pushes it down.",
    tags: ["button", "cta", "3d", "press"],
    cols: 20,
    rows: 4,
    animated: false,
    usage: `<BoxedButton label="Get started" onClick={() => {}} />`,
    Component: BoxedButton,
  },
  {
    slug: "orbiting-box",
    name: "Orbiting box",
    category: "loaders",
    description: "A wireframe cube turning in 3D, shaded by depth, with a satellite that slips behind it on a dotted orbit.",
    tags: ["cube", "3d", "loading", "wireframe"],
    cols: 33,
    rows: 15,
    animated: true,
    usage: `<OrbitingBox label="Loading" />`,
    Component: OrbitingBox,
  },
  {
    slug: "typing-dots",
    name: "Typing dots",
    category: "loaders",
    description: "A rounded chat bubble whose three half-block dots hop in turn, with a caption by the tail.",
    tags: ["chat", "typing", "bubble", "presence"],
    cols: 21,
    rows: 5,
    animated: true,
    usage: `<TypingDots label="Ada is typing" />`,
    Component: TypingDots,
  },
  {
    slug: "ripple-field",
    name: "Ripple field",
    category: "backgrounds",
    description: "Three drifting drops whose rings overlap into a dithered interference pattern that fades at the edges.",
    tags: ["water", "ripple", "interference", "hero"],
    cols: 56,
    rows: 20,
    animated: true,
    usage: `<RippleField cols={56} rows={20} />`,
    Component: RippleField,
  },
  {
    slug: "glitch-text",
    name: "Glitch text",
    category: "text",
    description: "Clean text that breaks up in short bursts: characters flip to noise while sliced copies tear sideways.",
    tags: ["glitch", "headline", "error", "cyber"],
    cols: 11,
    rows: 1,
    animated: true,
    usage: `<GlitchText text="SIGNAL LOST" intensity={0.6} />`,
    Component: GlitchText,
  },
  {
    slug: "loading-button",
    name: "Loading button",
    category: "buttons",
    description: "A real button in a rounded frame that becomes a spinner and block progress bar, then confirms.",
    tags: ["button", "async", "progress", "submit"],
    cols: 29,
    rows: 3,
    animated: true,
    usage: `<LoadingButton label="Deploy" loading={isSaving} progress={0.4} />`,
    Component: LoadingButton,
  },
  {
    slug: "box-card",
    name: "Box card",
    category: "cards",
    description: "A box-drawn card with a dithered dusk illustration, a title row, wrapped body text and a footer.",
    tags: ["card", "article", "illustration", "frame"],
    cols: 42,
    rows: 18,
    animated: false,
    usage: `<BoxCard title="Field notes" body="Every pixel is a character." meta="v1.0" />`,
    Component: BoxCard,
  },
  {
    slug: "drifting-dunes",
    name: "Drifting dunes",
    category: "backgrounds",
    description: "Four ridges of dunes sliding past at parallax speeds under a starry sky, lit on one face, with wind-combed ripples.",
    tags: ["desert", "landscape", "parallax", "hero"],
    cols: 56,
    rows: 20,
    animated: true,
    usage: `<DriftingDunes cols={56} rows={20} />`,
    Component: DriftingDunes,
  },
  {
    slug: "scramble-reveal",
    name: "Scramble reveal",
    category: "text",
    description: "Letters spin through noise and lock in from left to right over a decoder strip and a lock counter.",
    tags: ["decode", "headline", "reveal", "hacker"],
    cols: 18,
    rows: 3,
    animated: true,
    usage: `<ScrambleReveal text="ACCESS GRANTED" />`,
    Component: ScrambleReveal,
  },
  {
    slug: "ticket-stub",
    name: "Ticket stub",
    category: "cards",
    description: "An admission ticket with event details, a seeded barcode and a perforated tear-off stub.",
    tags: ["ticket", "event", "pass", "barcode"],
    cols: 49,
    rows: 11,
    animated: false,
    usage: `<TicketStub title="ASCII Nights" date="12.31.26" seat="A-14" number="0042" />`,
    Component: TicketStub,
  },
  {
    slug: "scissors-cut-line",
    name: "Scissors cut line",
    category: "dividers",
    description: "A dashed tear line that scissors snip along, leaving the two parted edges of the cut behind them.",
    tags: ["divider", "coupon", "cut", "dashed"],
    cols: 64,
    rows: 3,
    animated: true,
    usage: `<ScissorsCutLine cols={64} label="cut here" />`,
    Component: ScissorsCutLine,
  },
  {
    slug: "not-found",
    name: "404 screen",
    category: "empty",
    description: "Extruded block numerals with a dithered hole in the zero, a horizon rule, a message and a link home.",
    tags: ["404", "error", "not found", "page"],
    cols: 34,
    rows: 9,
    animated: false,
    usage: `<NotFound title="Page not found" href="/" />`,
    Component: NotFound,
  },
  {
    slug: "empty-inbox",
    name: "Empty inbox",
    category: "empty",
    description: "An empty tray with z's drifting up out of it, a title, a message and an optional action.",
    tags: ["empty", "inbox", "zero", "mail"],
    cols: 28,
    rows: 13,
    animated: true,
    usage: `<EmptyInbox title="Inbox zero" actionLabel="Refresh" onAction={refresh} />`,
    Component: EmptyInbox,
  },
];

/** All components, grouped by category (sort is stable, so file order holds within a category). */
export const registry: AsciiEntry[] = [...ENTRIES].sort((a, b) => ORDER.indexOf(a.category) - ORDER.indexOf(b.category));

export const getEntry = (slug: string) => registry.find((e) => e.slug === slug);
