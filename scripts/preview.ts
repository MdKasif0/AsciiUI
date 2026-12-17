// pnpm preview — serve the static export in out/ the way a static host would.
// `next start` does not work with output: "export", so this is the local preview.
// Node built-ins only; run `pnpm build` first.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";

const root = join(process.cwd(), "out");
const port = Number(process.env.PORT ?? 3000);
const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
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
};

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
  const file = await resolve(path);
  const status = file ? 200 : 404;
  const body = await readFile(file ?? join(root, "404.html"));
  res.writeHead(status, { "content-type": types[file ? extname(file) : ".html"] ?? "application/octet-stream" });
  res.end(body);
}).listen(port, () => console.log(`preview: http://localhost:${port}`));
