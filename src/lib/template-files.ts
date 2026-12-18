// Server and build-time only: reads a template's files from disk. Never import this from a client component.
// It also runs under plain Node (check:prompts, the zip script), so it imports only Node built-ins and pure modules.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pieceFiles } from "./animation-files.ts";
import type { PromptFile } from "./animation-prompt.ts";
import type { TemplateMeta } from "./templates.ts";

/** The files a template needs, as the prompt and the zip place them: the runtime, the piece, then the template. */
export function templateFiles(t: TemplateMeta): PromptFile[] {
  if (!/^[a-z0-9-]+$/.test(t.slug)) throw new Error(`Bad slug: ${t.slug}`);
  const source = readFileSync(join(process.cwd(), "src", "animations", "templates", `${t.slug}.tsx`), "utf8");
  if (!source.includes(`from "../pieces/${t.piece}"`)) throw new Error(`${t.slug}: doesn't import its piece, ${t.piece}`);
  return [...pieceFiles(t.piece).files, { path: `ascii/templates/${t.slug}.tsx`, source }];
}
