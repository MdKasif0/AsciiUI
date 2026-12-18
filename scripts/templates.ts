// pnpm templates — writes public/templates/<slug>.zip for every template (prebuild and predev run it): the same files the
// Copy prompt carries, under components/, with a README and the LICENSE. Generated, never committed. A small zip writer
// (stored names, deflated data, fixed timestamps) so the same sources always give the same bytes.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { crc32, deflateRawSync } from "node:zlib";
import { SITE } from "../src/lib/install.ts";
import { templateFiles } from "../src/lib/template-files.ts";
import { templateReadme } from "../src/lib/template-prompt.ts";
import { TEMPLATES } from "../src/lib/templates.ts";

/** A zip archive of these files. Dates are fixed at 2026-01-01 so the bytes depend only on the contents. */
export function zip(entries: { name: string; data: Buffer }[]): Buffer {
  const DOS_TIME = 0, DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1;
  const locals: Buffer[] = [], centrals: Buffer[] = [];
  let offset = 0;
  for (const e of entries) {
    const name = Buffer.from(e.name, "utf8"), packed = deflateRawSync(e.data, { level: 9 }), crc = crc32(e.data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6); local.writeUInt16LE(8, 8);
    local.writeUInt16LE(DOS_TIME, 10); local.writeUInt16LE(DOS_DATE, 12); local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(packed.length, 18); local.writeUInt32LE(e.data.length, 22); local.writeUInt16LE(name.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10); central.writeUInt16LE(DOS_TIME, 12); central.writeUInt16LE(DOS_DATE, 14); central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(packed.length, 20); central.writeUInt32LE(e.data.length, 24); central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(0o100644 * 0x10000, 38); central.writeUInt32LE(offset, 42);
    locals.push(local, name, packed);
    centrals.push(central, name);
    offset += local.length + name.length + packed.length;
  }
  const dir = Buffer.concat(centrals), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, dir, end]);
}

/** What goes in a template's zip, in order. */
export function templateEntries(slug: string) {
  const t = TEMPLATES.find((x) => x.slug === slug);
  if (!t) throw new Error(`No template ${slug}`);
  const files = templateFiles(t), root = `${t.slug}/`;
  return [
    { name: `${root}README.md`, data: Buffer.from(templateReadme(t, files, SITE)) },
    { name: `${root}LICENSE`, data: readFileSync(join(process.cwd(), "LICENSE")) },
    ...files.map((f) => ({ name: `${root}components/${f.path}`, data: Buffer.from(f.source, "utf8") })),
  ];
}

if (import.meta.main) {
  const out = join(process.cwd(), "public", "templates");
  mkdirSync(out, { recursive: true });
  for (const t of TEMPLATES) {
    const bytes = zip(templateEntries(t.slug));
    writeFileSync(join(out, `${t.slug}.zip`), bytes);
    console.log(`templates: ${t.slug}.zip ${(bytes.length / 1024).toFixed(1)} KB`);
  }
}
