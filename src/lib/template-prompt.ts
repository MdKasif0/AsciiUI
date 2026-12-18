// The Copy prompt for a template, and the README in its zip. Pure: no React, no Node, so pnpm check:prompts runs the
// same code under plain Node.
import type { PromptFile } from "./animation-prompt.ts";
import type { TemplateMeta } from "./templates.ts";

/** The usage snippet: the import and the element, with the props most people change first. */
export function templateUsage(t: TemplateMeta): string {
  return `import ${t.component} from "@/components/ascii/templates/${t.slug}";

export default function Page() {
  return (
    <${t.component}
${t.example.split("\n").map((l) => `      ${l}`).join("\n")}
    />
  );
}`;
}

const steps = (files: PromptFile[]) =>
  files.map((f) => `   - ${f.path}${f.version ? ` (skip it if it already exists with the same version line, "// ${f.version}", near its top)` : ""}`).join("\n");

export function buildTemplatePrompt(t: TemplateMeta, files: PromptFile[]): string {
  return `Add the "${t.name}" template from AsciiUI (asciiui.site) to my project: ${t.use.charAt(0).toLowerCase() + t.use.slice(1)}. It is a whole ${t.kind.toLowerCase()} section over an animated ASCII background.

1. Check my project first: framework, TypeScript or JavaScript, where components live, and whether it uses the App Router.
2. Create these ${files.length} files in my components folder with exactly the code inside each <file> tag. Keep every character. Do not rewrite, reformat, "optimise" or merge them. Keep the folders, so the imports between them still work:
${steps(files)}
3. The section brings its own CSS in a <style> tag (every class starts with "${t.prefix}"), so it needs no CSS framework. Its colours and fonts are CSS variables on .${t.prefix}hero (${t.cssVars.join(", ")}): change them there to match my brand.
4. The background draws with the font in the CSS variable --ascii-font, or the system monospace when it is not set. If my project loads a monospace font (JetBrains Mono looks best), set --ascii-font to it on :root.
5. Place it at the top of my page, and change the words and links to mine with its props (fix the import path to match where you put the files):

${templateUsage(t)}

6. If my project is not React, rebuild the section's HTML and CSS by hand and place the background with AsciiUI's script tag, <script type="module" src="https://asciiui.site/v1/asciiui.js"></script> and <ascii-piece name="${t.piece}"></ascii-piece>, absolutely positioned behind the content.
7. Add no packages. Keep the background's Pause button, its reduced-motion still frame and its off-screen pause.
8. When done, list the files you changed and where you placed the section.

${files.map((f) => `<file path="${f.path}">\n${f.source}${f.source.endsWith("\n") ? "" : "\n"}</file>`).join("\n\n")}
`;
}

/** The README that opens the zip. */
export function templateReadme(t: TemplateMeta, files: PromptFile[], site: string): string {
  return `# ${t.name}

${t.description}

From AsciiUI: ${site}/templates/${t.slug}/
MIT licence. Free for personal and commercial use. No credit needed.

## What's inside

${files.map((f) => `- components/${f.path}`).join("\n")}

The section imports the piece, and the piece imports the runtime, so keep the folders as they are.

## Use it (React, Next.js, Vite)

1. Copy the \`components\` folder into your project (next to your other components).
2. Optional: the background draws with the font in the CSS variable --ascii-font (the system monospace when unset). Set it to a monospace font you load, such as JetBrains Mono.
3. Place the section at the top of your page:

\`\`\`tsx
${templateUsage(t)}
\`\`\`

In the Next.js App Router the background is a client component ("use client"), and the section can stay a server component.

## Change it

- Words and links: the props (${t.props.join(", ")}).
- Colours and fonts: the CSS variables at the top of the section (${t.cssVars.join(", ")}).
- The scene: pass scene={{ ${t.sceneProps.join(", ")} }}.

## Or ask your AI tool

The Copy prompt on ${site}/templates/${t.slug}/ carries the same files, with steps for your coding assistant.
`;
}
