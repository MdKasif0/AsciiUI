#!/usr/bin/env node
// asciiui-mcp: an MCP server (stdio) for AsciiUI. Add it with: claude mcp add asciiui -- npx -y asciiui-mcp
// It reads https://asciiui.site/llms-full.txt and the registry items (/r/<name>.json) at run time, so new pieces
// appear without a new release. Logs go to stderr: stdout is the protocol.
import { readFileSync } from "node:fs";
import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import * as z from "zod/v4";
import { absolute, inspect, shown, tagFor, usageFor, writeFiles } from "./project.js";
import { SITE, loadCatalog, local, registryTree, type Item } from "./site.js";

const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string };

const WHEN = "Use when the user wants an ASCII animation, loader, hero background or text effect on their website, or an ASCII art UI component (spinner, button, card, divider, empty state, 404).";
const text = (value: unknown) => ({ content: [{ type: "text" as const, text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }] });
const fail = (message: string) => ({ ...text(message), isError: true });

const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 1);
// A few words people use for what the catalogue calls something else.
const ALIASES: Record<string, string[]> = { loading: ["loader", "progress", "spinner"], loader: ["loading", "progress", "spinner"], spinner: ["loader", "loading"], background: ["hero", "backgrounds"], hero: ["backgrounds", "background"], text: ["type", "letters", "typewriter", "scramble"], logo: ["brand", "wordmark"], "404": ["not", "found", "error"] };

function score(item: Item, query: string[]): number {
  const fields: [string, number][] = [[item.title, 5], [item.slug, 5], [item.tags.join(" "), 3], [item.job, 3], [item.use, 2], [item.description, 1]];
  let total = 0;
  for (const q of query) {
    const forms = [q, ...(ALIASES[q] ?? [])];
    let best = 0;
    for (const [f, w] of fields) {
      const ws = words(f);
      if (forms.some((x) => ws.includes(x))) best = Math.max(best, w);
      else if (forms.some((x) => x.length > 3 && ws.some((y) => y.startsWith(x) || x.startsWith(y)))) best = Math.max(best, w / 2);
    }
    total += best;
  }
  return total;
}

/** A piece's name is its registry name: the slug, except where a component and an animation share one
 * (the animation is then "<slug>-animation"). */
const nameOf = (i: Item) => i.registry.replace(/^.*\//, "").replace(/\.json$/, "");
const find = async (name: string) => {
  const { items, shared } = await loadCatalog();
  const raw = name.trim().toLowerCase();
  // A page link says which kind it is: /animations/<slug>/ is the animation even when a component shares the slug.
  const kind = /\/animations\//.test(raw) ? "animation" : /\/components\//.test(raw) ? "component" : undefined;
  const n = raw.replace(/^.*\/(?:components|animations|r)\//, "").replace(/(\.json|\.md|\/)$/, "");
  const item = items.find((i) => nameOf(i) === n && (!kind || i.kind === kind))
    ?? items.find((i) => (i.slug === n || i.title.toLowerCase() === n) && (!kind || i.kind === kind))
    ?? items.find((i) => i.slug === n || i.title.toLowerCase() === n);
  return { item, items, shared };
};
const notFound = (name: string, items: Item[]) => fail(`No AsciiUI piece named "${name}". Try search_pieces. Names: ${items.map(nameOf).join(", ")}`);

function server() {
  const s = new McpServer({ name: "asciiui", version }, {
    instructions: `AsciiUI (asciiui.site) is a free library of original ASCII art components and canvas animations. ${WHEN} Search with search_pieces, read one with get_piece, then install_piece writes its files (the same files the shadcn registry installs) and returns the line to place. Place that line where the user asked, and set props there.`,
  });

  s.registerTool("search_pieces", {
    title: "Search AsciiUI pieces",
    description: `Find AsciiUI components and animations by what they are for. ${WHEN} Returns up to 8 matches with name, kind, job, aspect and a preview image URL; then call get_piece or install_piece with a name.`,
    inputSchema: z.object({
      query: z.string().describe("What the user wants, in a few words: \"loader\", \"hero background\", \"glitch text\", \"404 page\". Empty lists everything."),
      kind: z.enum(["component", "animation"]).optional().describe("component: text drawn in characters (React, no canvas). animation: a canvas scene with presets, palettes and styles."),
      job: z.string().optional().describe("Only items for this job or category, for example \"Hero backgrounds\", \"Transitions and loaders\", \"Buttons\"."),
    }),
    annotations: { readOnlyHint: true, openWorldHint: true },
  }, async ({ query, kind, job }) => {
    try {
      const { items } = await loadCatalog();
      const q = words(query).filter((w) => !["ascii", "add", "my", "the", "for", "to", "an", "on", "in", "website", "site", "page", "art"].includes(w));
      const hits = items
        .filter((i) => (!kind || i.kind === kind) && (!job || i.job.toLowerCase().includes(job.toLowerCase())))
        .map((i) => ({ i, s: q.length ? score(i, q) : 1 }))
        .filter((h) => h.s > 0)
        .sort((a, b) => b.s - a.s)
        .slice(0, 8);
      if (!hits.length) return text(`Nothing matched "${query}". Kinds: component, animation. Jobs: ${[...new Set(items.map((i) => i.job))].join(", ")}.`);
      return text(hits.map(({ i }) => ({ name: nameOf(i), title: i.title, kind: i.kind, job: i.job, use: i.use, aspect: i.aspect ?? "text", preview: i.preview ?? i.page, page: i.page })));
    } catch (e) { return fail(`Could not read ${SITE}/llms-full.txt: ${(e as Error).message}`); }
  });

  s.registerTool("get_piece", {
    title: "Read an AsciiUI piece",
    description: `The props, usage and install command of one AsciiUI component or animation, for this project. ${WHEN} Call it before install_piece to choose props.`,
    inputSchema: z.object({
      name: z.string().describe("The piece's name from search_pieces, such as \"orbit-loader\" or \"box-card\"."),
      projectDir: z.string().optional().describe("The project's root folder. Defaults to the folder the server runs in."),
    }),
    annotations: { readOnlyHint: true, openWorldHint: true },
  }, async ({ name, projectDir }) => {
    try {
      const { item, items, shared } = await find(name);
      if (!item) return notFound(name, items);
      const p = inspect(projectDir ? absolute(process.cwd(), projectDir) : undefined);
      const registryName = item.registry.split("/").pop()!.replace(/\.json$/, "");
      return text({
        name: nameOf(item), title: item.title, kind: item.kind, job: item.job, description: item.description, page: item.page, preview: item.preview,
        project: { folder: p.dir, framework: p.framework, react: p.react, componentsFolder: p.components ? shown(p.dir, p.components.dir) : null },
        install: p.react
          ? { how: "install_piece, or this command", command: `${p.runner} shadcn@latest add ${item.registry}`, files: item.files.map((f) => `${p.components ? shown(p.dir, p.components.dir) : "<components folder>"}/${f}`) }
          : { how: "This project has no React: use the script tag instead (install_piece returns it with your props).", html: item.scriptTag ?? "Components need React; animations have a script tag." },
        usage: usageFor(item, undefined, p.components?.alias),
        props: item.props,
        ...(item.kind === "animation" && item.scriptTag ? { sharedProps: shared } : {}),
        notes: item.notes,
        registryItem: local(item.registry), registryName,
      });
    } catch (e) { return fail(`Could not read ${SITE}: ${(e as Error).message}`); }
  });

  s.registerTool("install_piece", {
    title: "Install an AsciiUI piece",
    description: `Write an AsciiUI component or animation into the user's components folder (found from components.json), with the runtime it needs: the same files the shadcn registry installs. Returns the import and the line to place, with these props. ${WHEN} If it says it needs a folder, ask the user and call it again with componentsDir.`,
    inputSchema: z.object({
      name: z.string().describe("The piece's name from search_pieces, such as \"orbit-loader\"."),
      props: z.record(z.string(), z.unknown()).optional().describe("Props for the placed element, by name, as get_piece lists them: {\"preset\": \"amber\", \"label\": \"Uploading\"}."),
      componentsDir: z.string().optional().describe("The components folder, relative to the project, when there is no components.json (for example \"src/components\"). Ask the user if unsure."),
      projectDir: z.string().optional().describe("The project's root folder. Defaults to the folder the server runs in."),
      overwrite: z.boolean().optional().describe("Replace files that exist and differ. Only after asking the user: they may have edited them."),
    }),
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
  }, async ({ name, props, componentsDir, projectDir, overwrite }) => {
    try {
      const { item, items } = await find(name);
      if (!item) return notFound(name, items);
      const p = inspect(projectDir ? absolute(process.cwd(), projectDir) : undefined);
      if (!p.react) {
        const tag = tagFor(item, props);
        if (!tag) return fail(`${item.title} is a React component and this project (${p.framework}) has no React. Its page has a Copy prompt to port it: ${item.page}`);
        return text({ installed: [], project: p.framework, note: "No React here, so no files: place this HTML where the piece goes. It loads the piece from asciiui.site.", html: tag, guides: `${SITE}/install/` });
      }
      const folder = componentsDir ? absolute(p.dir, componentsDir) : p.components?.dir;
      if (!folder) return fail(`No components.json in ${p.dir}, so the components folder is unknown. Ask the user where components live (for example src/components), then call install_piece again with componentsDir. Or run "${p.runner} shadcn@latest init" first.`);
      const written = writeFiles(await registryTree(item.registry), folder, !!overwrite);
      const conflicts = written.filter((w) => w.status === "conflict");
      const alias = p.components && (!componentsDir || absolute(p.dir, componentsDir) === p.components.dir) ? p.components.alias : undefined;
      return text({
        piece: item.title,
        files: written.map((w) => ({ path: shown(p.dir, w.path), status: w.status })),
        ...(conflicts.length ? { conflicts: `These files exist and differ, so they were left alone: ${conflicts.map((c) => shown(p.dir, c.path)).join(", ")}. Ask the user, then call again with overwrite: true.` } : {}),
        place: usageFor(item, props, alias),
        ...(alias ? {} : { importNote: `Fix the import path to point at ${shown(p.dir, folder)}/${item.files.at(-1)?.replace(/\.tsx?$/, "")} from the file you place it in.` }),
        notes: item.notes,
      });
    } catch (e) { return fail(`Install failed: ${(e as Error).message}`); }
  });

  return s;
}

const handle = serveStdio(server);
process.on("SIGINT", () => { void handle.close(); });
console.error(`asciiui-mcp ${version} on stdio, reading ${SITE}`);
