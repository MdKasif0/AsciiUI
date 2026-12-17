// Server and build-time only. Each piece's meta lives in its "use client" file, so a server component that
// imports it gets a client reference, not the object. This reads the literal from the file instead.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type ServerPieceMeta = { slug: string; name: string; job: string; use: string; description: string; aspect: string; tags: string[] };

const dir = () => join(process.cwd(), "src", "animations", "pieces");

/** The meta of one piece, from its file. The literal holds only strings, numbers and arrays of them. */
export function readPieceMeta(slug: string): ServerPieceMeta {
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`Bad slug: ${slug}`);
  const src = readFileSync(join(dir(), `${slug}.tsx`), "utf8");
  const m = /export const meta = (\{[\s\S]*?\n\}) as const;/.exec(src);
  if (!m) throw new Error(`${slug}: no meta literal`);
  return new Function(`return (${m[1]});`)() as ServerPieceMeta;
}

/** Every piece slug, from the files. */
export const pieceSlugs = () => readdirSync(dir()).filter((f) => f.endsWith(".tsx")).map((f) => f.slice(0, -4));
