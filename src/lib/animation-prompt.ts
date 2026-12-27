// The Copy prompt for an animated piece. Pure: no React, no Node, so the detail page builds it in the
// browser from the panel's settings, and pnpm check:prompts runs the same code under plain Node.

/** A file the prompt carries: where it goes in the user's project, and its exact text. */
export type PromptFile = { path: string; source: string; version?: string };

export type AnimationPromptInput = {
  slug: string; name: string; job: string;
  /** The default export's name, such as Globe. */
  component: string;
  /** The runtime files first, then the piece. */
  files: PromptFile[];
  /** Props as the panel has them now. */
  settings: Record<string, unknown>;
  /** The piece's defaults (with defaultPreset as preset): settings equal to them are left out. */
  defaults: Record<string, unknown>;
  /** Text that goes between the tags, for pieces that wrap your content. */
  children?: string;
};

/**
 * A runtime file's version line, such as "// asciiui-stage v1.0.2". It sits right after the file's first statement
 * ("use client" or an import), not above it: the shadcn CLI strips comments that come before the first statement.
 */
export const versionLine = (source: string) => /^[^\n]*\n\/\/ (asciiui-[a-z]+ v\d+\.\d+\.\d+)\n/.exec(source)?.[1];

/** What goes between the tags in the usage, for pieces that wrap your content. */
export const CHILDREN: Record<string, string> = {
  "fluid-hero": "{/* your headline, text and buttons */}",
  "aurora-ribbon": "{/* your headline, text and buttons */}",
  "horizon-grid": "{/* your headline, text and buttons */}",
  "terrain-wave": "{/* your headline, text and buttons */}",
  "paper-plane": '<a href="/">Back to home</a>',
  "web-weaver": '<a href="/new">New project</a>',
  "yarn-cat": '<a href="/">Back to home</a>',
  "signal-lost": '<a href="/">Back to home</a>',
  "status-coin": '<a href="/orders">See your order</a>',
  "stage-curtain": "{/* what the curtain hides: an image, a video, a headline */}",
  "vault-door": '<a href="/login">Sign in</a>',
};

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** One JSX attribute. Strings are quoted when that is safe; everything else is a JSON expression. */
export function attr(key: string, value: unknown): string {
  if (value === true) return key;
  if (typeof value === "string" && !/["{}\\\n]/.test(value)) return `${key}="${value}"`;
  return `${key}={${JSON.stringify(value)}}`;
}

/** The settings that differ from the defaults, in a stable order. Values that cannot be written (a dropped File) are skipped. */
export function changed(settings: Record<string, unknown>, defaults: Record<string, unknown>) {
  return Object.keys(settings)
    .filter((k) => settings[k] !== undefined && k !== "children" && !same(settings[k], defaults[k]))
    .filter((k) => { const v = settings[k]; return v === null || ["string", "number", "boolean"].includes(typeof v) || Array.isArray(v) || Object.getPrototypeOf(v) === Object.prototype; })
    .map((k) => [k, settings[k]] as const);
}

/** The usage snippet: the import and the element with the changed props. */
export function usage(p: Pick<AnimationPromptInput, "slug" | "component" | "settings" | "defaults" | "children">): string {
  const attrs = changed(p.settings, p.defaults).map(([k, v]) => attr(k, v));
  const one = `<${p.component}${attrs.map((a) => ` ${a}`).join("")}`;
  const open = one.length > 88 ? `<${p.component}\n${attrs.map((a) => `  ${a}`).join("\n")}\n` : one;
  const tag = p.children ? `${open}>\n  ${p.children}\n</${p.component}>` : `${open}${open.endsWith("\n") ? "" : " "}/>`;
  return `import ${p.component} from "@/components/ascii/pieces/${p.slug}";\n\n${tag}`;
}

/** Read the attributes back out of a usage snippet, for the check script. */
export function parseUsage(snippet: string): Record<string, unknown> {
  const out: Record<string, unknown> = {}, body = snippet.slice(snippet.indexOf("<"));
  const re = /\s([A-Za-z][\w]*)(?:="([^"]*)"|=\{((?:[^{}]|\{[^{}]*\})*)\})?(?=[\s/>])/g;
  const head = body.slice(0, body.search(/\/?>/) + 1);
  for (const m of head.matchAll(re)) out[m[1]] = m[2] !== undefined ? m[2] : m[3] !== undefined ? JSON.parse(m[3]) : true;
  return out;
}

export function buildAnimationPrompt(p: AnimationPromptInput): string {
  const runtime = p.files.slice(0, -1), piece = p.files[p.files.length - 1];
  const steps = [
    ...runtime.map((f) => `   - ${f.path}${f.version ? ` (skip it if it already exists with the same version line, "// ${f.version}", near its top)` : ""}`),
    `   - ${piece.path}`,
  ].join("\n");
  // A piece that shows media reads it from the public folder; the demo file is on asciiui.site.
  const src = p.settings.src ?? p.defaults.src, local = typeof src === "string" && src.startsWith("/") ? src : "";
  const media = !local ? "" : local === p.defaults.src
    ? `\n   It shows ${local} from my public folder, which is AsciiUI's demo file: download https://asciiui.site${local} to public${local} so it works at once, or pass src (and alt) for my own file.`
    : `\n   It shows ${local}: that is my own file, to put at public${local}.`;
  return `Add the animated ASCII piece "${p.name}" from AsciiUI (asciiui.site) to my project. Job: ${p.job}.

1. Check my project first: framework, TypeScript or JavaScript, where components live, and whether it uses the App Router (then keep "use client").
2. Create ${p.files.length === 1 ? "this file" : `these ${p.files.length} files`} in my components folder with exactly the code inside each <file> tag. Keep every character. Do not rewrite, reformat, "optimise" or merge them. Keep the folders, so the imports between them still work:
${steps}
3. Load a monospace font (JetBrains Mono is recommended) and point the piece at it with a CSS variable, for example :root { --ascii-font: "JetBrains Mono", ui-monospace, monospace; }. Without the variable the piece draws with the system monospace font, and looks different.
4. Place it like this, with my settings (fix the import path to match where you put the files):${media}

${usage(p)}

5. If my project is not React (plain HTML, Webflow, Framer, WordPress, Vue, Svelte), do not port the files: place the same piece with AsciiUI's script tag instead, <script type="module" src="https://asciiui.site/v1/asciiui.js"></script> and <ascii-piece name="${p.slug}"></ascii-piece>, with my settings as attributes (see https://asciiui.site/animations/${p.slug}.md).
6. Add no packages. Keep the reduced-motion poster, the pause control and the off-screen pause.
7. When done, list the files you changed and where you placed the piece.

${p.files.map((f) => `<file path="${f.path}">\n${f.source}${f.source.endsWith("\n") ? "" : "\n"}</file>`).join("\n\n")}
`;
}
