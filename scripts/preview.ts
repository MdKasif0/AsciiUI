// pnpm preview — serve the static export in out/ the way a static host would.
// `next start` does not work with output: "export", so this is the local preview.
// Node built-ins only; run `pnpm build` first. It applies out/_headers and out/_redirects, as the host does.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { redirects } from "../src/lib/redirects.ts";

const root = join(process.cwd(), "out");
const port = Number(process.env.PORT ?? 3000);
const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".wasm": "application/wasm",
  ".css": "text/css; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".mp4": "video/mp4",
  ".json": "application/json",
  ".md": "text/markdown; charset=utf-8",
};

// The headers a host sets from out/_headers (Netlify and Cloudflare Pages syntax): a path, then indented "Name: value" lines.
const rules: { re: RegExp; headers: [string, string][] }[] = [];
for (const line of (await readFile(join(root, "_headers"), "utf8").catch(() => "")).split("\n")) {
  if (!line.trim() || line.trim().startsWith("#")) continue;
  if (!/^\s/.test(line)) rules.push({ re: new RegExp(`^${line.trim().replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`), headers: [] });
  else { const i = line.indexOf(":"); rules.at(-1)?.headers.push([line.slice(0, i).trim(), line.slice(i + 1).trim()]); }
}
const headersFor = (path: string) => Object.fromEntries(rules.filter((r) => r.re.test(path)).flatMap((r) => r.headers));

const moved = new Map(redirects(await readFile(join(root, "_redirects"), "utf8").catch(() => "")).map(([from, to, status]) => [from, { to, status }]));

async function resolve(urlPath: string): Promise<string | null> {
  const file = normalize(join(root, decodeURIComponent(urlPath)));
  if (file !== root && !file.startsWith(root + sep)) return null; // no escaping out/
  try {
    const info = await stat(file);
    return info.isDirectory() ? (await stat(join(file, "index.html")), join(file, "index.html")) : file;
  } catch {
    return null;
  }
}

try {
  await stat(join(root, "index.html"));
} catch {
  console.error("preview: out/index.html not found. Run `pnpm build` first.");
  process.exit(1);
}

createServer(async (req, res) => {
  const path = new URL(req.url ?? "/", "http://localhost").pathname;
  const go = moved.get(path);
  if (go) { res.writeHead(go.status, { location: go.to }).end(); return; }
  const file = await resolve(path);
  const status = file ? 200 : 404;
  const body = await readFile(file ?? join(root, "404.html"));
  res.writeHead(status, { ...headersFor(path), "content-type": types[file ? extname(file) : ".html"] ?? "application/octet-stream" });
  res.end(body);
}).listen(port, () => console.log(`preview: http://localhost:${port}`));
