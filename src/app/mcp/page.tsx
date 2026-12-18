import type { Metadata } from "next";
import Link from "next/link";
import { GridLines, SectionRail } from "@/components/editorial/Editorial";
import { Snippet } from "@/components/Snippet";
import { CHANNELS, SITE } from "@/lib/install";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = {
  ...pageMeta({
    title: "MCP server",
    description: "Let your AI coding tool search, read and install AsciiUI components and animations itself: one line for Claude Code, Cursor or VS Code.",
    path: "/mcp/",
  }),
  // Listed once the package is on npm (CHANNELS.mcp).
  ...(CHANNELS.mcp ? {} : { robots: { index: false, follow: false } }),
};

const SETUPS: { id: string; name: string; where: string; text: string }[] = [
  { id: "claude-code", name: "Claude Code", where: "Run in your project's folder.", text: "claude mcp add asciiui -- npx -y asciiui-mcp" },
  {
    id: "cursor", name: "Cursor", where: "In .cursor/mcp.json in your project (or ~/.cursor/mcp.json for every project).",
    text: JSON.stringify({ mcpServers: { asciiui: { command: "npx", args: ["-y", "asciiui-mcp"] } } }, null, 2),
  },
  {
    id: "vscode", name: "VS Code", where: "In .vscode/mcp.json in your project, then start it from the file or the MCP servers list.",
    text: JSON.stringify({ servers: { asciiui: { type: "stdio", command: "npx", args: ["-y", "asciiui-mcp"] } } }, null, 2),
  },
];

const TOOLS: [string, string][] = [
  ["search_pieces", "Finds components and animations by what they are for (a loader, a hero background, glitch text), with a preview image of each."],
  ["get_piece", "Reads one piece's props and usage, and the install command for your project's package manager."],
  ["install_piece", "Writes the piece and its runtime into your components folder, the same files the shadcn registry installs, and returns the line to place with your props. On a site with no React it returns the script tag instead."],
];

export default function McpPage() {
  return (
    <section className="relative overflow-hidden">
      <GridLines />
      <div className="relative mx-auto max-w-content px-2 pt-6 pb-10 sm:px-3 sm:pt-8 sm:pb-14">
        <div className="label flex items-center justify-between gap-2 border-b border-line pb-2 text-ink-2">
          <span>Install</span>
          <span>MCP server · asciiui-mcp</span>
        </div>
        <div className="grid grid-cols-1 gap-4 pt-4 lg:grid-cols-12 lg:gap-3">
          <div className="lg:col-span-7">
            <h1 className="heading text-title text-balance">Ask for it, and your AI tool <span className="text-accent">installs</span> it.</h1>
            <p className="mt-2 max-w-[56ch] text-lede text-ink-2">
              Add the AsciiUI server once. Then say &ldquo;add an ASCII loader to my hero&rdquo;: it finds a piece, writes the files and places it.
            </p>
          </div>
          <p className="text-small text-ink-2 lg:col-span-5 lg:pt-1">
            It runs on your machine with npx and reads {SITE.replace("https://", "")} as it goes, so new pieces show up without an update. It sends nothing about your project anywhere.
          </p>
        </div>

        {SETUPS.map((s, i) => (
          <div key={s.id} className="mt-6">
            <SectionRail index={String(i + 1).padStart(2, "0")} id={s.id} title={s.name} />
            <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-12">
              <p className="text-body lg:col-span-5">{s.where}</p>
              <Snippet className="lg:col-span-7" title={`${s.name} setup`} text={s.text} event={{ name: "install_mcp", slug: s.id }} />
            </div>
          </div>
        ))}

        <div className="mt-6">
          <SectionRail index="04" title="What it can do" meta={`${TOOLS.length} tools`} />
          <dl className="mt-3 grid grid-cols-1 overflow-hidden rounded-lg border border-line lg:grid-cols-3">
            {TOOLS.map(([k, v]) => (
              <div key={k} className="border-b border-line p-2 last:border-b-0 lg:border-r lg:border-b-0 lg:last:border-r-0">
                <dt className="font-mono text-[12px] text-ink">{k}</dt>
                <dd className="mt-1 text-small text-ink-2">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-small text-ink-2">
            Without MCP, the same catalogue is at <a href={`${SITE}/llms.txt`} className="text-ink underline underline-offset-2">llms.txt</a>, and every page&apos;s Install tab has the shadcn command. No React? Use the <Link href="/install/" className="text-ink underline underline-offset-2">script tag</Link>.
          </p>
        </div>
      </div>
    </section>
  );
}
