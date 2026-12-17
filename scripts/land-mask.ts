// node scripts/land-mask.ts — writes the dot map's land mask into src/ascii/dot-map.tsx, on your machine, once.
// Source: Natural Earth 1:110m physical "land" polygons (ne_110m_land, public domain, naturalearthdata.com), read from
// the Natural Earth project's own GeoJSON export on GitHub. The mask is a 120 × 50 grid, equirectangular, longitude
// -180 to 180 and latitude 75 to -58 (the far north and Antarctica are cropped so the continents read well). A cell is
// land when at least 3 of 9 points spread over it fall inside a land polygon, which keeps islands like Japan and
// New Zealand. Each row is 120 bits, written as 30 hex digits, between the LAND markers in the component.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const URL = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_110m_land.geojson";
const COLS = 120, ROWS = 50, NORTH = 75, SOUTH = -58;
const file = join(process.cwd(), "src", "ascii", "dot-map.tsx");

type Ring = [number, number][];
const res = await fetch(URL);
if (!res.ok) throw new Error(`Natural Earth download failed: ${res.status} ${URL}`);
const geo = (await res.json()) as { features: { geometry: { type: string; coordinates: unknown } }[] };
const rings: Ring[] = geo.features.flatMap(({ geometry: g }) =>
  g.type === "Polygon" ? (g.coordinates as Ring[]) : g.type === "MultiPolygon" ? (g.coordinates as Ring[][]).flat() : []);

/** Even-odd rule over every ring, so holes (lakes, inland seas) stay water. */
function land(lon: number, lat: number) {
  let inside = false;
  for (const r of rings)
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [xi, yi] = r[i], [xj, yj] = r[j];
      if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
    }
  return inside;
}

const rows: string[] = [];
for (let y = 0; y < ROWS; y++) {
  let bits = "";
  for (let x = 0; x < COLS; x++) {
    let hits = 0;
    for (let sy = 0; sy < 3; sy++)
      for (let sx = 0; sx < 3; sx++)
        hits += land(-180 + ((x + (sx + 0.5) / 3) * 360) / COLS, NORTH - ((y + (sy + 0.5) / 3) * (NORTH - SOUTH)) / ROWS) ? 1 : 0;
    bits += hits >= 3 ? "1" : "0";
  }
  rows.push(BigInt("0b" + bits).toString(16).padStart(COLS / 4, "0"));
}

const src = readFileSync(file, "utf8");
const start = src.indexOf("// LAND:start"), end = src.indexOf("// LAND:end");
if (start < 0 || end < 0) throw new Error("dot-map.tsx has no // LAND:start and // LAND:end markers");
const body = `// LAND:start (written by scripts/land-mask.ts from Natural Earth 110m land, public domain)\nconst LAND =\n${rows.map((r, i) => `  "${r}"${i < ROWS - 1 ? " +" : ";"}`).join("\n")}\n`;
writeFileSync(file, src.slice(0, start) + body + src.slice(end));
console.log(rows.map((r) => [...BigInt("0x" + r).toString(2).padStart(COLS, "0")].map((b) => (b === "1" ? "·" : " ")).join("")).join("\n"));
