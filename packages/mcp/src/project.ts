// The user's project: is it React, which package manager, where the components folder is, and writing the files
// the registry would install (the same files `shadcn add` writes, to the same places).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import type { Item, RegistryItem } from "./site.js";

type PackageJson = { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
type ComponentsJson = { aliases?: { components?: string } };
type TsConfig = { compilerOptions?: { paths?: Record<string, string[]>; baseUrl?: string } };
/** A JSON file, or null. tsconfig.json may have // comments. */
function readJson<T>(p: string): T | null {
  try { return JSON.parse(readFileSync(p, "utf8").replace(/^\s*\/\/.*$/gm, "")) as T; } catch { return null; }
}

export type Project = {
  dir: string; react: boolean; framework: string;
  runner: string; packageManager: string;
  /** From components.json: the alias (@/components) and the folder it points at. */
  components?: { alias: string; dir: string };
};

export function inspect(dir = process.cwd()): Project {
  const pkg = readJson<PackageJson>(join(dir, "package.json"));
  const deps: Record<string, string> = { ...pkg?.dependencies, ...pkg?.devDependencies };
  const pm = existsSync(join(dir, "pnpm-lock.yaml")) ? "pnpm" : existsSync(join(dir, "yarn.lock")) ? "yarn" : existsSync(join(dir, "bun.lock")) || existsSync(join(dir, "bun.lockb")) ? "bun" : "npm";
  const framework = deps.next ? "Next.js" : deps["@remix-run/react"] || deps["react-router"] ? "React Router" : deps.vite && deps.react ? "Vite + React" : deps.react ? "React" : deps.astro ? "Astro" : deps.vue ? "Vue" : deps.svelte ? "Svelte" : pkg ? "JavaScript" : "no package.json";
  return {
    dir, framework, react: !!deps.react, packageManager: pm,
    runner: { npm: "npx", pnpm: "pnpm dlx", yarn: "yarn dlx", bun: "bunx --bun" }[pm]!,
    components: componentsFolder(dir),
  };
}

/** components.json's components alias, resolved through tsconfig/jsconfig paths (as the shadcn CLI does). */
function componentsFolder(dir: string): Project["components"] {
  const cfg = readJson<ComponentsJson>(join(dir, "components.json"));
  const alias = cfg?.aliases?.components;
  if (!alias) return undefined;
  const ts = readJson<TsConfig>(join(dir, "tsconfig.json")) ?? readJson<TsConfig>(join(dir, "jsconfig.json"));
  const paths = ts?.compilerOptions?.paths ?? {};
  const base = ts?.compilerOptions?.baseUrl ?? ".";
  for (const [key, [to]] of Object.entries(paths)) {
    const prefix = key.replace(/\*$/, "");
    if (to && alias.startsWith(prefix)) return { alias, dir: resolve(dir, base, to.replace(/\*$/, "") + alias.slice(prefix.length)) };
  }
  const rest = alias.replace(/^[@~]\//, "");
  return { alias, dir: resolve(dir, existsSync(join(dir, "src")) ? "src" : ".", rest) };
}

export type Written = { path: string; status: "added" | "unchanged" | "kept (same version)" | "conflict" | "overwritten" };

/** The "// asciiui-x v1.2.3" line near a runtime file's top. */
const version = (text: string) => /^\/\/ (asciiui-[a-z]+ v\d+\.\d+\.\d+)$/m.exec(text.split("\n").slice(0, 3).join("\n"))?.[1];

/** Writes the items' files under the components folder. A file that differs is left alone unless overwrite is set. */
export function writeFiles(items: RegistryItem[], componentsDir: string, overwrite: boolean): Written[] {
  const out: Written[] = [];
  for (const item of items) for (const f of item.files) {
    const target = (f.target ?? f.path).replace(/^@components\//, "");
    const path = join(componentsDir, target);
    if (!path.startsWith(componentsDir)) throw new Error(`Refusing to write outside the components folder: ${target}`);
    if (existsSync(path)) {
      const now = readFileSync(path, "utf8");
      if (now === f.content) { out.push({ path, status: "unchanged" }); continue; }
      if (version(now) && version(now) === version(f.content)) { out.push({ path, status: "kept (same version)" }); continue; }
      if (!overwrite) { out.push({ path, status: "conflict" }); continue; }
      writeFileSync(path, f.content);
      out.push({ path, status: "overwritten" });
      continue;
    }
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, f.content);
    out.push({ path, status: "added" });
  }
  return out;
}

export const absolute = (dir: string, p: string) => (isAbsolute(p) ? p : resolve(dir, p));
export const shown = (dir: string, p: string) => relative(dir, p) || ".";

/** One JSX attribute, as the site's Usage tab writes it. */
const attr = (k: string, v: unknown) =>
  v === true ? k : typeof v === "string" && !/["{}\\\n]/.test(v) ? `${k}="${v}"` : `${k}={${JSON.stringify(v)}}`;

/** The usage for this project: its import alias, and these props (or the page's example when there are none). */
export function usageFor(item: Item, props: Record<string, unknown> | undefined, alias?: string): string {
  let text = alias ? item.usage.replace(/from "@\/components\//, `from "${alias}/`) : item.usage;
  if (props && Object.keys(props).length) {
    const attrs = Object.entries(props).map(([k, v]) => attr(k, v)).join(" ");
    text = text.replace(new RegExp(`<${item.component}\\b[^>]*?(/?)>`), (_m, close: string) => `<${item.component} ${attrs}${close ? " />" : ">"}`);
  }
  return text;
}

/** The <ascii-piece> tag for a page with no React, with props as attributes (others in props='{…}'). */
export function tagFor(item: Item, props: Record<string, unknown> = {}): string | undefined {
  if (!item.scriptTag) return undefined;
  const attrs: string[] = [], own: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(props)) {
    if (k === "fill" || k === "transparent") { if (v) attrs.push(k); }
    else if (!item.scriptAttrs.includes(k)) own[k] = v;
    else if (v === true) attrs.push(k);
    else if (typeof v === "string" || typeof v === "number") attrs.push(`${k}="${String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"`);
    else if (v !== false) attrs.push(`${k}='${JSON.stringify(v).replace(/'/g, "&#39;")}'`);
  }
  if (Object.keys(own).length) attrs.push(`props='${JSON.stringify(own).replace(/'/g, "&#39;")}'`);
  return item.scriptTag.replace(`<ascii-piece name="${item.slug}"`, `<ascii-piece name="${item.slug}"${attrs.map((a) => ` ${a}`).join("")}`);
}
