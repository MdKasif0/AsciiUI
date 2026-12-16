import type { AsciiStageProps } from "./ascii-stage";

/** The parts of a look a preset sets. Spread one onto a stage: `<AsciiStage {...PRESETS.amber.props} field={…} />`. */
export type PresetProps = Pick<
  AsciiStageProps,
  "style" | "palette" | "colour" | "background" | "glow" | "scanlines" | "grain" | "vignette" | "chroma" | "curve" | "outlines" | "annotate" | "timer"
>;

/** Every finishing pass is named in each preset, so switching presets never leaves one behind. */
const none = { glow: 0, scanlines: 0, grain: 0, vignette: 0, chroma: 0, curve: 0, outlines: 0, background: undefined, colour: undefined, annotate: false, timer: false };

export const PRESETS = {
  signal: { name: "Signal", props: { ...none, style: "classic", palette: "source", outlines: 0.45, glow: 0.35, vignette: 0.3 } },
  mono: { name: "Mono", props: { ...none, style: "classic", palette: "mono" } },
  oldMonitor: { name: "Old monitor", props: { ...none, style: "phosphor", palette: "phosphor", scanlines: 0.5, glow: 0.6, curve: 0.35, vignette: 0.45, grain: 0.12 } },
  amber: { name: "Amber", props: { ...none, style: "classic", palette: "amber", glow: 0.5, scanlines: 0.25, vignette: 0.3 } },
  digitalRain: { name: "Digital rain", props: { ...none, style: { style: "sparse", chars: " .:+01" }, palette: "phosphor", glow: 0.7, chroma: 0.15 } },
  printedPage: { name: "Printed page", props: { ...none, style: "classic", palette: ["#8a857a", "#1b1a17"], background: "#EDE9DF" } },
  halftone: { name: "Halftone", props: { ...none, style: "dots", palette: "source", vignette: 0.25 } },
  trueColour: { name: "True colour", props: { ...none, style: "detailed", palette: "source", glow: 0.3 } },
  brickMosaic: { name: "Brick mosaic", props: { ...none, style: "bricks", palette: "source" } },
  specimen: { name: "Specimen", props: { ...none, style: "detailed", palette: { stops: ["#FFFFFF", "#9EE7FF", "#FF7AC8", "#7A5CFF"], by: "depth" }, glow: 0.5, annotate: true, timer: true } },
} satisfies Record<string, { name: string; props: PresetProps }>;

export type PresetName = keyof typeof PRESETS;
