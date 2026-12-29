// The home page's "What you copy is what ships": this animation, with these settings, inside the prompt that carries both.
// The page prints its first lines; scripts/llms.ts writes the whole of it to /prompts/home.txt, which the button copies.
import { pieceFiles } from "./animation-files.ts";
import { readPieceDefaults, readPieceMeta } from "./animation-meta.ts";
import { buildAnimationPrompt } from "./animation-prompt.ts";

export const SHOWCASE = "record-player";
export const SHOWCASE_SETTINGS = { colour: "#F6C21C" };

export function homePrompt() {
  const { name, job, defaultPreset } = readPieceMeta(SHOWCASE);
  return buildAnimationPrompt({ slug: SHOWCASE, name, job, ...pieceFiles(SHOWCASE), settings: SHOWCASE_SETTINGS, defaults: { ...readPieceDefaults(SHOWCASE), preset: defaultPreset } });
}
