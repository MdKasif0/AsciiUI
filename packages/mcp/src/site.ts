// What the server knows, read from asciiui.site at run time: llms-full.txt (every item, its usage and props) and the
// shadcn registry items (/r/<name>.json, the exact files). Nothing about the pieces is built into the package, so it
// never needs a new release when pieces change. ASCIIUI_SITE points it at another copy of the site (a local preview).

export const SITE = (process.env.ASCIIUI_SITE ?? "https://asciiui.site").replace(/\/$/, "");
const CANONICAL = "https://asciiui.site";
/** Links in the site's files are absolute to asciiui.site: read them from SITE instead. */
export const local = (url: string) => (url.startsWith(CANONICAL) ? SITE + url.slice(CANONICAL.length) : url);

export type Prop = { name: string; type: string; default?: string; description?: string; required: boolean };
export type Item = {
  kind: "component" | "animation";
  slug: string; title: string; description: string; job: string; use: string; tags: string[];
  aspect?: string; page: string; preview?: string; registry: string; component: string; files: string[];
  usage: string; props: Prop[]; notes: string[]; scriptTag?: string; scriptAttrs: string[]; section: string;
};
export type RegistryFile = { path: string; type: string; target?: string; content: string };
export type RegistryItem = { name: string; registryDependencies?: string[]; files: RegistryFile[] };

async function get(url: string): Promise<string> {
  const res = await fetch(local(url), { headers: { "user-agent": "asciiui-mcp" } });
  if (!res.ok) throw new Error(`${local(url)}: HTTP ${res.status}`);
  return res.text();
}

const unescape = (s: string) => s.replace(/\\\|/g, "|").replace(/^`|`$/g, "");
/** The cells of a markdown table row, keeping escaped pipes inside cells. */
const cells = (row: string) => row.replace(/^\|\s*|\s*\|$/g, "").split(/\s*(?<!\\)\|\s*/);

function parseItem(section: string): Item | null {
  const field = (k: string) => new RegExp(`^- ${k}: (.*)$`, "m").exec(section)?.[1]?.trim();
  const kind = field("Kind");
  if (kind !== "component" && kind !== "animation") return null;
  const page = field("Page") ?? "";
  const block = (heading: string, lang: string) => new RegExp(`### ${heading}[\\s\\S]*?\`\`\`${lang}\\n([\\s\\S]*?)\\n\`\`\``).exec(section)?.[1];
  const sub = (heading: string) => new RegExp(`### ${heading}\\n\\n([\\s\\S]*?)(?=\\n### |$)`).exec(section)?.[1] ?? "";
  const props = sub("Props").split("\n").filter((l) => l.startsWith("| ") && !l.startsWith("| Prop ") && !l.startsWith("| ---")).map((row) => {
    const [name, type, def, description] = cells(row);
    return { name: name.replace(" (required)", ""), required: name.includes("(required)"), type: unescape(type ?? ""), default: def ? unescape(def) : undefined, description: description ? unescape(description) : undefined };
  });
  const attrs = /Settings go in attributes: ([^.]*?), plus/.exec(section)?.[1];
  return {
    kind, page,
    slug: /\/(?:components|animations)\/([^/]+)\//.exec(page)?.[1] ?? "",
    title: /^## (.+)$/m.exec(section)?.[1] ?? "",
    description: /^> (.+)$/m.exec(section)?.[1] ?? "",
    job: field(kind === "animation" ? "Job" : "Category") ?? "",
    use: field("Use") ?? "",
    tags: (field("Tags") ?? "").split(/,\s*/).filter(Boolean),
    aspect: field("Aspect"),
    preview: field("Preview"),
    registry: field("Registry item") ?? "",
    component: /default, (\w+)/.exec(field("Export") ?? "")?.[1] ?? "",
    files: (field("Files") ?? "").replace(/ \(.*\)$/, "").split(/,\s*/).filter(Boolean),
    usage: block("Usage", "tsx") ?? "",
    props,
    notes: sub("Notes").split("\n").filter((l) => l.startsWith("- ")).map((l) => l.slice(2)),
    scriptTag: block("Install", "html"),
    scriptAttrs: attrs ? attrs.split(/,\s*/) : [],
    section,
  };
}

let catalog: Promise<{ items: Item[]; shared: Prop[] }> | null = null;
/** Every item, read once per process from llms-full.txt. */
export function loadCatalog() {
  catalog ??= get(`${CANONICAL}/llms-full.txt`).then((text) => {
    const parts = text.split(/\n(?=## )/);
    const shared = parts.find((p) => p.startsWith("## Shared animation props")) ?? "";
    return {
      items: parts.map(parseItem).filter((i): i is Item => !!i),
      shared: parseItem(`## Shared\n\n- Kind: animation\n\n### Props\n\n${shared.split("\n").filter((l) => l.startsWith("|")).join("\n")}`)?.props ?? [],
    };
  }).catch((e) => { catalog = null; throw e; });
  return catalog;
}

const registry = new Map<string, Promise<RegistryItem>>();
/** A registry item and, first, everything it depends on (the runtime), each once. */
export async function registryTree(url: string, seen = new Set<string>()): Promise<RegistryItem[]> {
  if (seen.has(url)) return [];
  seen.add(url);
  if (!registry.has(url)) registry.set(url, get(url).then((t) => JSON.parse(t) as RegistryItem));
  const item = await registry.get(url)!;
  const deps: RegistryItem[] = [];
  for (const d of item.registryDependencies ?? []) deps.push(...(await registryTree(d, seen)));
  return [...deps, item];
}
