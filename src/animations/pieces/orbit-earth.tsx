"use client";
// AsciiUI · Orbit Earth · https://asciiui.site/animations/orbit-earth
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";
import { blend, clamp, fbm, fontOf, glow, groundOf, lerp, noise, paintedField, RAMPS, random, rgb, rgba, smooth, trace, type Brush, type Layer, type SafeArea, type Scene } from "../runtime/painted-field";

export const meta = {
  slug: "orbit-earth",
  name: "Orbit Earth",
  job: "Hero backgrounds",
  use: "The Earth at night with apps in orbit around it",
  description: "The Earth turns at night under a red sky, painted in coloured characters: city lights glitter on real coastlines, a thin rim of light burns at its edge, and eight app tiles ride two orbits behind and in front of it. The black above stays clear for a bold headline.",
  tags: ["earth", "globe", "space", "orbit", "apps", "integrations", "night", "red", "hero"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 4,
  fps: 60,
  layers: ["Scene"],
} as const;

export type OrbitEarthProps = PieceProps & {
  /** How fast the Earth turns, 0 (still) to 4. */
  spin?: number;
  /** How many app tiles are in orbit, 0 to 8. */
  apps?: number;
  /** The colour of the light around the planet. */
  glowColor?: string;
  /** How much colour lies under the characters, 0 (characters only) to 1. */
  wash?: number;
  /** The night behind the characters. */
  nightColor?: string;
  /** Where your headline sits, in % of the stage: characters there thin out and dim so text over them stays readable. */
  safeArea?: SafeArea;
  ariaLabel?: string;
};

export const defaults = { spin: 1, apps: 8, glowColor: "#FF3A34", wash: 0.74, nightColor: "#050203" };

type Live = OrbitEarthProps & typeof defaults;

// The world by hand: one coast per line, longitude and latitude, then the waters cut out of it.
const COASTS = `-168,66 -162,70 -156,71 -141,70 -128,70 -115,68 -98,68 -94,72 -88,69 -82,69 -82,67 -87,64 -94,61 -94,58 -88,57 -82,55 -80,51 -79,54 -77,57 -78,62 -73,62 -70,59 -65,60 -62,57 -57,53 -56,51 -60,50 -66,50 -70,47 -65,48 -64,46 -60,46 -65,43 -70,43 -70,41 -74,40 -76,37 -76,35 -81,31 -80,27 -80,25 -82,27 -83,30 -89,30 -94,29 -97,27 -97,22 -95,19 -91,19 -90,21 -87,21 -88,16 -83,15 -83,11 -80,9 -77,9 -78,7 -82,8 -86,11 -88,13 -94,16 -97,16 -105,20 -106,23 -112,29 -114,31 -112,27 -110,23 -114,28 -117,32 -120,34 -123,38 -124,43 -124,48 -128,51 -133,56 -140,60 -148,60 -152,59 -158,56 -163,55 -158,58 -162,59 -165,61 -161,64
-77,8 -72,12 -62,10 -52,5 -50,0 -44,-3 -38,-4 -35,-8 -39,-13 -39,-18 -42,-23 -48,-26 -49,-29 -53,-33 -57,-35 -57,-38 -62,-39 -65,-42 -66,-46 -69,-51 -68,-55 -73,-52 -75,-47 -73,-42 -73,-37 -71,-30 -70,-18 -76,-14 -80,-6 -81,-2 -78,2
-6,36 3,37 10,37 11,34 20,31 25,32 33,31 35,28 37,22 39,16 43,12 51,12 48,5 41,-2 39,-7 41,-15 35,-20 35,-24 32,-28 27,-34 20,-35 18,-33 15,-27 12,-18 14,-11 9,-1 10,4 5,6 -4,5 -8,4 -13,9 -17,14 -17,21 -13,27 -10,30
-9,37 -9,43 -2,43 -1,46 -5,48 2,51 8,54 8,57 10,58 11,54 20,54 24,58 30,60 23,60 22,63 25,65 21,65 17,61 19,60 14,55 11,59 6,58 5,62 14,68 25,71 41,67 38,64 44,66 55,68 68,69 73,72 82,73 104,78 114,74 130,71 140,73 160,70 180,69 180,65 172,61 163,60 163,56 157,51 156,57 163,62 156,61 143,59 135,55 141,52 140,48 131,43 127,40 129,36 126,34 126,38 121,39 118,38 122,37 119,35 122,30 119,25 114,22 108,21 106,19 109,13 105,9 103,11 100,13 99,9 104,1 101,3 98,8 98,15 94,17 91,22 87,21 80,15 80,11 77,8 73,16 72,21 67,25 57,26 50,30 48,30 51,25 56,26 60,22 52,16 43,13 39,21 35,28 35,33 36,36 27,37 26,40 30,41 36,42 41,42 38,46 33,46 28,44 28,42 23,40 23,37 20,40 14,45 13,44 18,40 16,38 12,42 8,44 3,43 0,39 -5,36
-73,78 -60,76 -54,70 -51,64 -44,60 -40,65 -24,70 -20,75 -18,80 -33,83 -55,82
-62,66 -68,63 -74,64 -78,70 -88,73 -80,74 -70,70|-116,71 -104,69 -106,73 -117,73|-90,77 -78,76 -62,82 -70,83 -90,81|-59,48 -56,52 -53,47
-5,50 1,51 1,53 -2,56 -2,58 -6,58 -5,55 -3,54 -5,52|-10,52 -6,52 -6,55 -9,54|-24,65 -22,64 -18,63 -14,65 -16,66 -22,66
-85,22 -80,23 -74,20 -78,20 -82,22|-74,20 -68,19 -70,18 -74,18|49,-12 50,-16 47,-25 44,-24 44,-17|80,9 82,7 80,6
130,31 132,33 137,35 141,36 142,40 140,41 138,37 133,35 130,34|140,42 145,43 142,45 141,43|120,22 122,25 121,25|120,14 122,14 122,18 120,18|122,7 126,6 126,9 123,8
109,1 111,-3 116,-4 118,1 119,5 116,7 112,3|95,5 104,-2 106,-6 102,-4 97,2|105,-7 108,-8 114,-8 112,-7|119,-5 121,-3 123,-4 121,0 125,1 120,1|131,-1 138,-2 145,-4 150,-10 143,-9 138,-8 133,-4
114,-22 114,-34 118,-35 124,-33 131,-31 138,-35 144,-38 150,-37 153,-31 153,-26 146,-19 142,-11 140,-17 136,-15 136,-12 130,-12 126,-14 122,-18|145,-41 148,-41 147,-43|173,-35 178,-38 175,-41 174,-39|173,-41 171,-44 168,-47 167,-45 171,-42
-180,-78 -150,-77 -100,-72 -65,-66 -58,-64 -62,-75 -30,-77 0,-70 50,-67 100,-66 150,-68 170,-72 165,-78 180,-78 180,-90 -180,-90`.split(/[\n|]/);
const WATERS = "48,46 53,46 53,41 54,37 49,38 50,41 47,44|-92,47 -88,49 -84,46 -88,47|-88,42 -86,42 -85,46 -88,45|-83,43 -80,45 -84,46|32,0 34,0 33,-3".split("|");
// Big cities, [longitude, latitude, size], and the crowded country between them, [longitude, latitude, reach east, reach north, lights].
const CITIES = [-74, 40.7, 3, -87.6, 41.9, 2.6, -118, 34, 2.8, -122, 37.6, 2, -95.4, 29.8, 2.2, -97, 32.8, 2.2, -84.4, 33.7, 2, -80.2, 26, 2, -77, 39, 2.2, -71, 42.3, 1.8, -83, 42.3, 1.8, -79.4, 43.7, 1.8, -73.6, 45.5, 1.5, -122, 47.5, 1.6, -112, 33.4, 1.7, -105, 39.7, 1.5, -90, 38.6, 1.4, -93, 45, 1.5, -82.5, 28, 1.5, -114, 51, 1, -104, 20.6, 1.4, -99, 19.4, 2.8, -100, 25.7, 1.6, -90.5, 14.6, 1.2, -84, 10, 1, -82.4, 23.1, 1.2, -70, 18.5, 1.2, -66.5, 10.5, 1.4, -74, 4.6, 1.8, -80, -2, 1.1, -77, -12, 1.9, -58.4, -34.6, 2.6, -70.6, -33.4, 1.9, -46.6, -23.5, 3, -43.2, -22.9, 2.4, -44, -20, 1.6, -48, -15.8, 1.6, -38.5, -13, 1.4, -35, -8, 1.4, -38.5, -3.8, 1.3, -48.5, -1.4, 1, -60, -3.1, 0.9, -51, -30, 1.4, -49, -25.4, 1.4, -56, -34.8, 1.1, -64, -31.4, 1.2, 0, 51.5, 2.6, 2.3, 48.9, 2.6, -3.7, 40.4, 2.2, 2.1, 41.4, 1.7, -9, 38.7, 1.4, 4.8, 52, 2, 7, 51.3, 2.2, 13.4, 52.5, 1.8, 11.6, 48.1, 1.6, 9.2, 45.5, 2, 12.5, 41.9, 1.7, 16.4, 48.2, 1.4, 21, 52.2, 1.5, 26, 44.4, 1.2, 23.7, 38, 1.4, 29, 41, 2.2, 30.5, 50.4, 1.6, 37.6, 55.7, 2.6, 30.3, 60, 1.7, 18, 59.3, 1.2, 12.5, 55.7, 1.2, -2.2, 53.5, 1.7, 31.2, 30, 2.6, 3.4, 6.5, 2.2, -7.6, 33.6, 1.4, 3, 36.8, 1.4, 10, 36.8, 1.2, -0.2, 5.6, 1.2, -4, 5.3, 1.3, -17.4, 14.7, 1, 28, -26.2, 2.2, 18.4, -34, 1.4, 31, -29.8, 1.2, 36.8, -1.3, 1.3, 15.3, -4.3, 1.3, 13.2, -8.8, 1.2, 32.5, 15.5, 1.2, 38.7, 9, 1, 44.4, 33.3, 1.6, 51.4, 35.7, 1.9, 46.7, 24.7, 1.6, 55.3, 25.2, 1.7, 39.2, 21.5, 1.2, 67, 24.9, 2, 72.8, 19, 2.4, 77.2, 28.6, 2.8, 88.4, 22.6, 2, 90.4, 23.8, 2, 80.3, 13, 1.6, 77.6, 13, 1.6, 100.5, 13.8, 1.9, 103.8, 1.3, 1.6, 106.8, -6.2, 2.2, 106.7, 10.8, 1.6, 121, 14.6, 1.9, 113.5, 22.8, 2.8, 121.5, 31.2, 2.8, 116.4, 39.9, 2.6, 104, 30.6, 1.8, 114.3, 30.6, 1.6, 127, 37.5, 2.4, 139.7, 35.7, 3, 135.5, 34.7, 2.2, 121.5, 25, 1.6, 151.2, -33.9, 1.7, 145, -37.8, 1.7, 153, -27.5, 1.2, 115.9, -32, 1, 174.8, -36.9, 0.9];
const CROWDS = [-81, 38, 10, 7, 300, -95, 38, 8, 8, 130, -120, 36, 3, 4, 60, -100, 20, 5, 3, 80, -44, -20, 7, 6, 160, -38, -8, 3, 5, 60, -61, -34, 4, 4, 46, -72, 7, 5, 4, 60, 5, 49, 9, 6, 320, 12, 43, 3, 3, 60, 24, 50, 9, 5, 140, -4, 40, 4, 3, 60, -1.5, 53, 2, 2, 60, 31, 28, 0.8, 4, 60, 6, 8, 4, 3, 66, 28, -27, 3, 3, 46, 45, 30, 8, 5, 80, 79, 22, 7, 8, 320, 115, 33, 7, 8, 340, 137, 35, 4, 2, 100, 127, 37, 1.5, 1.5, 34, 103, 14, 5, 6, 80, 110, -7, 4, 1, 46, 42, 55, 9, 4, 90];
const GX = 807, GY = 893, GR = 322; // the globe
const RINGS = [[822, 661, 695, 121, 0.012], [806, 717, 535, 124, 0.055]] as const; // two orbits: centre, half axes, tilt
// The apps on them: picture, orbit, where on it, and the colours of the tile from top to bottom and of the picture.
const TILES = [["spark", 0, -2.32, "#7C50FF", "#230F63", "#F1E9FF"], ["ring", 1, -2.2, "#FFFFFF", "#CFC4DA", "#241C2C"], ["sheet", 0, 2.5, "#38B871", "#0D5230", "#EFFFF5"], ["bars", 1, 2.32, "#FFB948", "#D96A08", "#FFF6E4"], ["dots", 1, -1.0, "#344459", "#0B121C", "#FFFFFF"], ["cube", 0, -0.72, "#FFFFFF", "#CDBFCB", "#1C1418"], ["chat", 1, 0.42, "#7D79FF", "#2F28B8", "#F2F1FF"], ["mail", 0, 0.6, "#FFFFFF", "#D2C3CC", "#F0604A"]] as const;
const LEFT = [[39, 444, 92], [107, 472, 78], [145, 548, 68], [58, 566, 107], [174, 604, 50], [222, 652, 44], [262, 684, 29], [116, 651, 87], [0, 661, 107], [29, 802, 66], [87, 821, 66], [136, 868, 66], [186, 897, 48], [58, 890, 107]] as const;
const RIGHT = [[1589, 396, 97], [1512, 425, 73], [1434, 491, 78], [1386, 529, 53], [1531, 529, 107], [1357, 595, 58], [1279, 642, 46], [1434, 604, 87], [1589, 614, 107], [1589, 784, 58], [1550, 831, 66], [1483, 878, 53], [1570, 897, 87], [1434, 908, 39]] as const;

const charts = new WeakMap<Layer, Uint8ClampedArray>();
/** The world laid flat, once: land in the red channel, city lights in the green one. */
function chart(s: Scene) {
  const l = s.layer("chart", (b) => {
    const { width: w, height: h } = b.canvas, path = (line: string) => trace(b, line.split(" ").map((p) => { const [lon, lat] = p.split(",").map(Number); return [(lon + 180) * 4, (90 - lat) * 6] as const; }));
    b.fillStyle = "#000"; b.fillRect(0, 0, 1440, 1080); b.fillStyle = "#F00"; for (const line of COASTS) { path(line); b.fill(); } b.fillStyle = "#000"; for (const line of WATERS) { path(line); b.fill(); }
    const land = b.getImageData(0, 0, w, h).data, r = random(5), dry = (lon: number, lat: number) => land[(Math.floor(((90 - lat) / 180) * h) * w + Math.floor(((lon + 180) / 360) * w)) * 4] > 90, gauss = () => r() + r() + r() - 1.5;
    const lamp = (lon: number, lat: number, k: number, a: number) => { const g = b.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(0,255,0,${a})`); g.addColorStop(0.4, `rgba(0,255,0,${a * 0.4})`); g.addColorStop(1, "rgba(0,255,0,0)"); b.save(); b.translate((lon + 180) * 4, (90 - lat) * 6); b.scale(4 * k, 6 * k); b.fillStyle = g; b.fillRect(-1, -1, 2, 2); b.restore(); };
    b.globalCompositeOperation = "lighter";
    for (let i = 0; i < CROWDS.length; i += 5) for (let q = 0; q < CROWDS[i + 4]; q++) { const lon = CROWDS[i] + gauss() * CROWDS[i + 2] * 1.2, lat = CROWDS[i + 1] + gauss() * CROWDS[i + 3] * 1.2; if (dry(lon, lat)) lamp(lon, lat, 0.6 + 0.6 * r() ** 2, 0.26 + 0.5 * r()); }
    for (let i = 0; i < CITIES.length; i += 3) { const k = CITIES[i + 2]; lamp(CITIES[i], CITIES[i + 1], 0.9 * k, 0.95); for (let q = 0; q < k * 7; q++) { const lon = CITIES[i] + gauss() * k * 1.1, lat = CITIES[i + 1] + gauss() * k * 0.9; if (dry(lon, lat)) lamp(lon, lat, 0.7 + 0.5 * r(), 0.5); } }
  }, [0, 0, 1440, 1080]), { width: w, height: h } = l.x.canvas;
  let d = charts.get(l); if (!d) charts.set(l, (d = l.x.getImageData(0, 0, w, h).data));
  return { d, w, h };
}

/** A rounded glass tile with a picture on it, k units across. */
function tile(b: Brush, kind: string, x: number, y: number, k: number, turn: number, top: string, low: string, ink: string, lit: number) {
  const q = k / 2, round = (o: number, e: number) => { b.beginPath(); b.moveTo(-q + e, -q + o); for (const [x0, y0, x1, y1] of [[q, -q, q, q], [q, q, -q, q], [-q, q, -q, -q], [-q, -q, q, -q]]) b.arcTo(x0, y0 + o, x1, y1 + o, e); b.closePath(); };
  b.save(); b.translate(x, y); b.rotate(turn); b.lineCap = b.lineJoin = "round";
  b.fillStyle = "rgba(8,0,2,.6)"; round(k * 0.17, k * 0.29); b.fill(); b.fillStyle = low; round(k * 0.09, k * 0.29); b.fill();
  round(0, k * 0.29); b.fillStyle = blend(b, -q * 0.4, -q, q * 0.4, q, [[0, top], [1, low]]); b.fill(); b.strokeStyle = `rgba(255,255,255,${0.5 + 0.4 * lit})`; b.lineWidth = 3.4; b.stroke();
  b.save(); b.clip(); glow(b, 0, q * 1.1, k * 0.7, "#FF5A48", 0.5, 0.5); glow(b, -q * 0.4, -q, k * 0.7, "#FFFFFF", 0.3 + 0.4 * lit, 0.6); b.restore();
  b.fillStyle = b.strokeStyle = ink; b.lineWidth = k * 0.085; const u = k * 0.27;
  if (kind === "spark") { b.beginPath(); for (let i = 0; i < 4; i++) { const a = i * 1.5708; b.quadraticCurveTo(0, 0, Math.cos(a) * u * 1.12, Math.sin(a) * u * 1.12); } b.quadraticCurveTo(0, 0, u * 1.12, 0); b.moveTo(u * 1.12, 0); b.fill(); }
  else if (kind === "ring") for (let i = 0; i < 6; i++) { b.beginPath(); b.ellipse(Math.cos(i * 1.047) * u * 0.55, Math.sin(i * 1.047) * u * 0.55, u * 0.5, u * 0.3, i * 1.047 + 0.7, 0, 6.3); b.lineWidth = k * 0.05; b.stroke(); }
  else if (kind === "sheet") { b.fillRect(-u * 0.86, -u, u * 1.72, u * 2); b.fillStyle = low; for (const [i, j] of [[-0.62, -0.1], [0.08, -0.1], [-0.62, 0.46], [0.08, 0.46]]) b.fillRect(i * u, j * u, u * 0.54, u * 0.36); }
  else if (kind === "bars") for (let i = 0; i < 3; i++) b.fillRect(-u * 0.95 + i * u * 0.7, u * (0.35 - i * 0.62), u * 0.48, u * (0.6 + i * 0.62));
  else if (kind === "dots") for (const [i, j, c] of [[-1, -1, "#3CC8F0"], [1, -1, "#36C98A"], [-1, 1, "#F0486E"], [1, 1, "#F5BC3A"]] as const) { b.fillStyle = c; b.beginPath(); b.arc(i * u * 0.52, j * u * 0.52, u * 0.42, 0, 6.3); b.fill(); }
  else if (kind === "cube") { b.beginPath(); for (let i = 0; i < 6; i++) b.lineTo(Math.sin(i * 1.0472) * u * 1.08, -Math.cos(i * 1.0472) * u * 1.08); b.closePath(); b.stroke(); b.beginPath(); b.moveTo(-u * 0.92, -u * 0.52); b.lineTo(0, 0); b.lineTo(u * 0.92, -u * 0.52); b.moveTo(0, 0); b.lineTo(0, u); b.stroke(); }
  else if (kind === "chat") { b.beginPath(); b.ellipse(0, -u * 0.08, u * 1.1, u * 0.84, 0, 0, 6.3); b.fill(); b.beginPath(); b.moveTo(-u * 0.75, u * 0.3); b.lineTo(-u * 0.95, u * 1.1); b.lineTo(-u * 0.05, u * 0.66); b.fill(); b.fillStyle = low; for (let i = -1; i < 2; i++) { b.beginPath(); b.arc(i * u * 0.5, -u * 0.08, u * 0.17, 0, 6.3); b.fill(); } }
  else { b.fillRect(-u * 1.12, -u * 0.8, u * 2.24, u * 1.6); b.strokeStyle = "#FFFFFF"; b.lineWidth = k * 0.06; b.beginPath(); b.moveTo(-u * 1.12, -u * 0.72); b.quadraticCurveTo(0, u * 0.86, u * 1.12, -u * 0.72); b.stroke(); }
  b.restore();
}

function paint(s: Scene, o: Live) {
  const { x, t, look, c } = s, heat = rgb(o.glowColor), P = s.pointer, beat = 0.92 + 0.08 * Math.sin(t * 0.8);
  x.save(); x.globalCompositeOperation = "lighter"; glow(x, GX, GY - 60, 760, o.glowColor, 0.42 * beat, 0.66); glow(x, GX, GY, 560, o.glowColor, 0.5 * beat); x.restore();
  for (let i = 0; i < 90; i++) { const k = c.hash(i, 3), q = 1640 * c.hash(i, 1) - 20 - look.x * 6 * k, y = -520 + 1300 * c.hash(i, 2) ** 0.7, d = k > 0.86 ? 5.6 : 3.4; x.fillStyle = i % 5 ? `rgba(255,236,232,${0.6 * k * (0.6 + 0.4 * Math.sin(t * (0.5 + 2 * k) + i))})` : `rgba(255,150,90,${0.9 * k})`; x.fillRect(q, y, d, d); }

  // Clouds of soft wool on both sides, lit by the glow of the planet.
  for (const [key, lobes, side] of [["left", LEFT, 1], ["right", RIGHT, -1]] as const) {
    const x0 = side > 0 ? -90 : 1210, wool = s.relief(key, [x0, 300, x0 + 480, 910], (clay) => clay.each([x0, 300, x0 + 480, 910], (px, py) => { let z = 0; for (const [cx, cy, r] of lobes) { const h = r * r - (px - cx) ** 2 - (py - cy) ** 2; if (h > 0) z += h ** 2.5; } return z ? z ** 0.2 + 26 * fbm(px / 96, py / 78, 4) + 5 * noise(px / 17, py / 14) : undefined; }));
    s.light(wool, (p, k) => { const deep = side > 0 ? smooth(10, 210, p.x) : smooth(1600, 1400, p.x), l = clamp(0.06 + 0.66 * p.nx * side - 0.46 * p.ny + 0.12 * p.ridge) * (0.42 + 0.58 * deep), near = s.near(p.x, p.y, 170) * 0.5, v = clamp(l * beat + near), e = smooth(0.02, 0.4, p.nz); k[0] = 14 + 214 * v ** 1.45; k[1] = 1 + 50 * v ** 2.8; k[2] = 3 + 44 * v ** 2.6; k[3] = e * smooth(x0 + (side > 0 ? 470 : 10), x0 + (side > 0 ? 330 : 150), p.x); }, side * (10 * Math.sin(t * 0.1) - 6) - look.x * 16, 5 * Math.sin(t * 0.14 + side));
  }

  // Both orbits: their far halves and far apps, then the globe, then the near ones.
  const on = (ring: number, a: number) => { const [cx, cy, rx, ry, tilt] = RINGS[ring], u = Math.cos(a) * rx, v = Math.sin(a) * ry; return [cx + u - v * tilt - look.x * 12, cy + v + u * tilt] as const; };
  const orbit = (front: boolean) => RINGS.forEach((_, ring) => { for (let i = 0; i < 84; i++) { const a = (front ? 0 : Math.PI) + (i / 84) * Math.PI, m = a + 0.019, f = Math.sin(a), run = Math.exp(-((Math.sin((a - t * (0.34 - 0.08 * ring) - ring * 2) / 2) / 0.12) ** 2)), [x0, y0] = on(ring, a), [x1, y1] = on(ring, a + 0.039); x.strokeStyle = `rgba(255,${(130 + 100 * run) | 0},${(104 + 120 * run) | 0},${clamp((front ? 0.62 : 0.34) + 0.2 * Math.abs(Math.cos(m)) * (0.6 + 0.4 * f) + run)})`; x.lineWidth = (front ? 3.6 : 2.6) + 3 * run; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); } });
  const apps = (front: boolean) => TILES.slice(0, Math.round(clamp(o.apps, 0, 8))).map((q, i) => ({ q, i, a: q[2] + (t - 4) * (q[1] ? 0.05 : 0.036) })).filter(({ a }) => Math.sin(a) >= 0 === front).sort((m, n) => Math.sin(m.a) - Math.sin(n.a)).forEach(({ q, i, a }) => { const [px, py] = on(q[1], a), g = s.near(px, py, 120), k = (88 + 9 * Math.sin(a)) * (1 + 0.16 * g); tile(x, q[0], px, py + 5 * Math.sin(t * 0.9 + i * 1.7) - 8 * g, k, 0.17 * Math.sin(i * 2.4 + 0.6 + t * 0.35), q[3], q[4], q[5], g); });
  orbit(false); apps(false);

  // The Earth at night, turning.
  for (const [r, a] of [[168, 0.3], [104, 0.5], [58, 0.72]] as const) { x.strokeStyle = rgba(o.glowColor, a * 0.36 * beat); x.lineWidth = r; x.beginPath(); x.arc(GX, GY, GR, 0, 6.2832); x.stroke(); }
  const { d, w, h } = chart(s), lon0 = -0.98 - (t - 4) * 0.026 * o.spin - look.x * 0.35, lat0 = -0.12 + look.y * 0.14, cl = Math.cos(lat0), sl = Math.sin(lat0);
  s.shade(x, [GX - GR - 4, GY - GR - 6, GX + GR + 4, 910], (px, py, k) => {
    const u = (px - GX) / GR, v = (GY - py) / GR, e = Math.sqrt(u * u + v * v); if (e > 1.012) return;
    const z = Math.sqrt(Math.max(0, 1 - e * e)), lat = Math.asin(clamp(v * cl + z * sl, -1, 1)), lon = lon0 + Math.atan2(u, z * cl - v * sl), g = lon * 57.2958, q = lat * 57.2958, wob = 1.5 * (noise(g / 2.2 + 90, q / 2) - 0.5), mx = (((g + wob + 180) / 360) % 1 + 1) % 1, i = (Math.min(h - 1, Math.floor(((90 - q - wob) / 180) * h)) * w + Math.floor(mx * w)) * 4;
    const land = d[i] / 255, i2 = (Math.min(h - 1, Math.floor(((90 - q) / 180) * h)) * w + Math.floor(((((g + 180) / 360) % 1 + 1) % 1) * w)) * 4, lamps = d[i2 + 1] / 255, day = 0.5 + 0.72 * clamp(0.55 * z + 0.42 * v - 0.3 * u), rough = noise(g / 3.4, q / 2.6), air = smooth(0.5, 0.86, fbm(g / 22 + t * 0.012, q / 9, 4)), rim = (1 - z) ** 2.4, shine = (0.75 + 0.25 * Math.sin(t * 2 + g * 3)) * lamps;
    k[0] = (lerp(8, 44, land) + 26 * land * rough) * day + 62 * air * day + 300 * shine + heat[0] * rim * 0.95 * beat + 120 * rim * rim; k[1] = (lerp(24, 42, land) + 22 * land * rough) * day + 70 * air * day + 196 * shine + heat[1] * rim * 0.95 * beat + 150 * rim * rim; k[2] = (lerp(66, 58, land) + 18 * land * rough) * day + 92 * air * day + 88 * shine + heat[2] * rim * 0.95 * beat + 140 * rim * rim; k[3] = smooth(1.012, 0.992, e);
  });
  x.save(); x.globalCompositeOperation = "lighter"; for (const [r, ink, a] of [[24, o.glowColor, 0.42], [10, "#FFB4A0", 0.55], [3.6, "#FFFFFF", 0.95]] as const) { x.strokeStyle = blend(x, GX - GR, 0, GX + GR, 0, [[0, rgba(ink, a)], [0.5, rgba(ink, a * 0.8)], [1, rgba(ink, a)]]); x.lineWidth = r; x.beginPath(); x.arc(GX, GY, GR + 2, Math.PI, 6.2832); x.stroke(); } glow(x, GX + 60, GY - GR, 300, "#FF9A84", 0.6 * beat, 0.09); x.restore();
  orbit(true); apps(true);

  // Embers rising in front.
  for (let i = 0; i < 40; i++) { const f = (c.hash(i, 31) + t * (0.02 + 0.03 * c.hash(i, 32))) % 1, q = 1600 * c.hash(i, 33) + 24 * Math.sin(t * 0.5 + i) - look.x * 30, y = 920 - 520 * f, d2 = 3 + 3.4 * c.hash(i, 34); x.fillStyle = `rgba(255,${120 + 90 * c.hash(i, 35)},90,${Math.sin(f * 3.14) * 0.9})`; x.fillRect(q, y, d2, d2); }
  if (P.down) glow(x, P.x, P.y, 140, o.glowColor, 0.5);
}

export default function OrbitEarth(props: OrbitEarthProps) {
  const p = { ...defaults, ...props } as Live, own = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset;
  const latest = useRef({ p, own });
  useEffect(() => { latest.current = { p, own }; });
  const field = useMemo(() => {
    const draw = paintedField<Live>(paint, { ink: 0.62 });
    return (c: FieldContext) => { const { p: o, own } = latest.current; draw(c, { ground: groundOf(c, o.transparent, o.nightColor), wash: own ? o.wash : 0, safeArea: o.safeArea }, o); };
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);
  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: p.transparent ? "transparent" : stage.background ?? p.nightColor }}>
      <AsciiStage {...stage} style={own ? RAMPS : stage.style} wash={own ? p.wash : 0} glow={own && p.glow === undefined ? 0.25 : stage.glow} fontSize={fontOf(stage.style)} maxCols={400} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel ?? "The Earth at night with glowing city lights and a bright red rim, two orbits carrying app tiles around it and red clouds on both sides, drawn in coloured text characters"} />
    </div>
  );
}
