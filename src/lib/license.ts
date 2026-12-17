// The licence header every file a user receives carries, and the sentence each detail page shows.
// Pure (no Node, no React): the site, the build scripts and the checks all read it from here.

export const LICENSE_SENTENCE = "MIT licence. Free for personal and commercial use. No credit needed.";
export const LICENSE_LINE = `// ${LICENSE_SENTENCE}`;

/** The two header lines for a file: what it is and where it lives on the site, then the licence. */
export const licenseHeader = (name: string, url: string) => `// AsciiUI · ${name} · ${url}\n${LICENSE_LINE}\n`;

const HEADER = /^\/\/ AsciiUI · [^\n]+\n\/\/ MIT licence\.[^\n]*\n/m;

/** True when the file carries exactly this header. */
export const hasHeader = (source: string, header: string) => source.includes(header);

/** The file without its header, so a poster's source hash ignores it (the header never changes a frame). */
export const stripHeader = (source: string) => source.replace(HEADER, "");

/**
 * Puts the header in place, or replaces an old one. It goes right after the file's first statement ("use client" or
 * the first import), and after a runtime file's version line: the shadcn CLI deletes comments that come before a
 * file's first statement, and prompts and the MCP server read the version on line 2.
 */
export function withHeader(source: string, header: string): string {
  const lines = stripHeader(source).split("\n");
  const at = /^\/\/ asciiui-[a-z]+ v\d/.test(lines[1] ?? "") ? 2 : 1;
  return [...lines.slice(0, at), header.trimEnd(), ...lines.slice(at)].join("\n");
}
