// Runs after `next build`. Next exports the Open Graph route as out/og/opengraph-image
// (no file extension, so some static hosts would not serve it as a PNG).
// Copy it to out/og.png, the URL every page's metadata points at, and drop the route.
import { copyFileSync, existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";

const out = join(process.cwd(), "out");
const from = join(out, "og", "opengraph-image");
const to = join(out, "og.png");

if (!existsSync(from)) throw new Error(`postbuild: ${from} is missing; did the build run?`);
const png = readFileSync(from);
if (!png.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) throw new Error("postbuild: Open Graph image is not a PNG");
copyFileSync(from, to);
rmSync(join(out, "og"), { recursive: true, force: true });
console.log(`postbuild: wrote out/og.png (${png.length} bytes)`);
