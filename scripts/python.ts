// pnpm python (also predev and prebuild) — puts Python for Video to ASCII into public/python/runtime-<version>/: Pyodide's
// files from its npm package and the NumPy build made for it, from vendor/, checked against Pyodide's own list. Not committed.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DOWNLOAD_MB, PYODIDE } from "../src/tools/video/python.ts";

const root = process.cwd(), from = join(root, "node_modules", "pyodide"), out = join(root, "public", "python"), name = `runtime-${PYODIDE}`, dir = join(out, name);
const { version } = JSON.parse(readFileSync(join(from, "package.json"), "utf8")) as { version: string };
if (version !== PYODIDE) throw new Error(`pyodide ${version} is installed, but src/tools/video/python.ts says ${PYODIDE}. Set PYODIDE there, and put that release's numpy wheel in vendor/.`);

const lock = JSON.parse(readFileSync(join(from, "pyodide-lock.json"), "utf8")) as { packages: Record<string, { file_name: string; sha256: string }> };
const numpy = lock.packages.numpy, wheel = join(root, "vendor", numpy.file_name);
if (!existsSync(wheel)) throw new Error(`vendor/${numpy.file_name} is missing. Download it from https://cdn.jsdelivr.net/pyodide/v${PYODIDE}/full/${numpy.file_name}`);
if (createHash("sha256").update(readFileSync(wheel)).digest("hex") !== numpy.sha256) throw new Error(`vendor/${numpy.file_name} is not the file Pyodide ${PYODIDE} lists`);

// Older runtimes made by this script.
if (existsSync(out)) for (const f of readdirSync(out)) if (f.startsWith("runtime-") && f !== name) rmSync(join(out, f), { recursive: true });
mkdirSync(dir, { recursive: true });
for (const f of ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip"]) copyFileSync(join(from, f), join(dir, f));
copyFileSync(wheel, join(dir, numpy.file_name));
// The list names 300 packages; the page needs one.
writeFileSync(join(dir, "pyodide-lock.json"), JSON.stringify({ ...lock, packages: { numpy } }));

const mb = readdirSync(dir).reduce((n, f) => n + statSync(join(dir, f)).size, 0) / 1e6;
if (Math.round(mb) !== DOWNLOAD_MB) throw new Error(`Python is ${mb.toFixed(1)} MB: set DOWNLOAD_MB in src/tools/video/python.ts to ${Math.round(mb)}`);
console.log(`Python for the browser: ${name}, ${mb.toFixed(1)} MB`);
