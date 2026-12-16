// Server and build-time only: reads component source from disk. Never import this from a client component.
// It also runs under plain Node (pnpm check:prompts), so it imports only Node built-ins and types.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { AsciiMeta } from "@/ascii/meta";

/** Absolute path of a component's source file. */
export function sourcePath(slug: string): string {
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`Bad slug: ${slug}`);
  return join(process.cwd(), "src", "ascii", `${slug}.tsx`);
}

/** The component file exactly as it is on disk. */
export function readSource(slug: string): string {
  return readFileSync(sourcePath(slug), "utf8");
}

/**
 * The prompt a visitor copies. The source goes in unchanged; a newline is
 * added before </source> only if the file does not already end with one.
 */
export function buildPrompt(meta: Pick<AsciiMeta, "slug" | "name" | "usage">, source = readSource(meta.slug)): string {
  return `Add the ASCII component "${meta.name}" from AsciiUI (asciiui.site) to my project.

1. First check my project: framework, TypeScript or JavaScript, and where components live.
2. Create ${meta.slug}.tsx in my components folder with exactly the code inside <source>. Keep every character and space. Do not redraw, reformat or "improve" the art.
3. If my project is not React, port the logic to my stack and keep all art strings exactly as written.
4. Use it like this: ${meta.usage}
   In the Next.js App Router, a server component cannot pass functions (such as onClick) as props; put that usage in a small "use client" component.
5. Add no packages. Keep the reduced-motion and accessibility behaviour.
6. If you are unsure where to place it, ask me. When done, list the files you changed.

<source>
${source}${source.endsWith("\n") ? "" : "\n"}</source>
`;
}
