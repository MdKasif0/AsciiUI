// Server and build-time only: reads animation source from disk. Never import this from a client component.
// It also runs under plain Node (pnpm check:prompts), so it imports only Node built-ins and the pure prompt module.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { versionLine, type PromptFile } from "./animation-prompt.ts";

const read = (...parts: string[]) => readFileSync(join(process.cwd(), "src", "animations", ...parts), "utf8");

/** The files a piece needs, runtime first, as the prompt places them; and the default export's name. */
export function pieceFiles(slug: string): { files: PromptFile[]; component: string } {
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`Bad slug: ${slug}`);
  const source = read("pieces", `${slug}.tsx`), files: PromptFile[] = [];
  for (const name of ["ascii-stage.tsx", "media-field.ts"]) {
    if (!source.includes(`from "../runtime/${name.replace(/\.tsx?$/, "")}"`)) continue;
    const text = read("runtime", name);
    files.push({ path: `ascii/runtime/${name}`, source: text, version: versionLine(text) });
  }
  files.push({ path: `ascii/pieces/${slug}.tsx`, source });
  const component = /export default function (\w+)/.exec(source)?.[1];
  if (!component) throw new Error(`${slug}: no default export function`);
  return { files, component };
}
