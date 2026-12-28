"use client";
// AsciiUI · Plug and socket · https://asciiui.site/animations/plug-socket
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps, type StyleSpec } from "../runtime/ascii-stage";

export const meta = {
  slug: "plug-socket",
  name: "Plug and socket",
  job: "Interaction and states",
  use: "You're offline, and back again, in one line of cable",
  description: "A single cable draws your visitor's screen on one side and a cloud on the other, with a plug and a socket hanging loose between them. Left alone it watches the browser's own connection: offline, the plug swings and sparks and the cloud rains; back online, it snaps home and light runs the length of the line. Or tell it the state yourself, to connect a shop, a bank or a calendar. For offline pages, reconnecting, integrations and pairing.",
  tags: ["offline", "online", "connection", "reconnect", "connect", "integration", "network", "sync", "plug", "error", "state"],
  aspect: "16 / 9",
  defaultPreset: "trueColour",
  posterT: 1.7,
  loopSeconds: null,
  fps: 60,
  layers: ["Cable", "Sparks and light"],
} as const;

type State = "off" | "connecting" | "on";

export type PlugSocketProps = PieceProps & {
  /** The connection. "auto" follows the visitor's own: the browser says when it goes and when it is back. "demo" plays all three. */
  status?: "auto" | "demo" | "off" | "connecting" | "on";
  /** What it says while unplugged, while it tries, and once connected; and a line under each. */
  off?: string;
  offNote?: string;
  connecting?: string;
  connectingNote?: string;
  on?: string;
  onNote?: string;
  /** The button while unplugged. Empty hides it. */
  action?: string;
  /** Called by the button. Try again here: return a promise and it shows connecting until it settles. */
  onRetry?: () => void | Promise<unknown>;
  /** The names of the two ends, under the screen and the cloud. */
  from?: string;
  to?: string;
  /** The two cables, and the light that runs through them. */
  cable?: string;
  second?: string;
  light?: string;
  ariaLabel?: string;
};

export const defaults = { status: "auto" as "auto" | "demo" | "off" | "connecting" | "on", off: "You're offline", offNote: "Your work is safe. We'll plug back in by ourselves.", connecting: "Connecting…", connectingNote: "One moment", on: "Back online", onNote: "Everything is up to date", action: "Try now", from: "", to: "", cable: "#FF7A59", second: "#4FC3E8", light: "#FFF1C4" };

type Live = PlugSocketProps & typeof defaults;

/** Under the default look: everything in Round dots, the lights on their own layer so a style list can set them apart. */
const LAYER_STYLES: StyleSpec[] = ["dots", "dots"];
const TAU = Math.PI * 2;
const rgb = (hex: string) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff"; return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); };
/** As many cells as divide the stage evenly, so the picture reaches both edges at any width: about 5px each, smaller on a phone. */
function useCells(box: RefObject<HTMLElement | null>) {
  const [cols, setCols] = useState(0);
  useEffect(() => {
    const look = new ResizeObserver(() => {
      const css = box.current?.clientWidth ?? 0, w = Math.round(css * Math.min(2, devicePixelRatio || 1)); if (!w) return;
      const small = Math.max(1, Math.floor(w / Math.min(240, Math.max(120, css / 5))));
      setCols(Math.floor(w / (w % small <= w % (small + 1) ? small : small + 1)));
    });
    if (box.current) look.observe(box.current);
    return () => look.disconnect();
  }, [box]);
  return cols || ("auto" as const);
}
/** Side by side on a wide stage; on a tall one the line runs down it in an S. The screen, the cloud, where plug and socket meet, and which way the plug points. */
const WIDE = { screen: [-0.6, 0.31], cloud: [0.61, 0.335], meet: [0.005, 0.42], turn: 0, room: 1.76, across: 1 }, TALL = { screen: [0, 0.16], cloud: [0.03, 0.68], meet: [0.015, 0.45], turn: Math.PI, room: 0.64, across: 0.86 };
/** The demo: hanging loose, trying, then home. */
const DEMO = [3.6, 5, 9];
const demoAt = (t: number): State => { const q = t % DEMO[2]; return q < DEMO[0] ? "off" : q < DEMO[1] ? "connecting" : "on"; };

/* ── The line ────────────────────────────────────────────────────────────── */

type Point = [number, number];
/** The points of a path with its corners rounded off. */
function round(p: Point[], r: number) {
  const out: Point[] = [p[0]];
  for (let k = 1; k < p.length - 1; k++) {
    const [a, b, d] = [p[k - 1], p[k], p[k + 1]], near = (q: Point): Point => { const l = Math.hypot(q[0] - b[0], q[1] - b[1]) || 1, m = Math.min(r, l / 2) / l; return [b[0] + (q[0] - b[0]) * m, b[1] + (q[1] - b[1]) * m]; }, s = near(a), e = near(d);
    for (let q = 0; q <= 6; q++) { const f = q / 6, g = 1 - f; out.push([g * g * s[0] + 2 * g * f * b[0] + f * f * e[0], g * g * s[1] + 2 * g * f * b[1] + f * f * e[1]]); }
  }
  return [...out, p[p.length - 1]];
}
const bend = (a: Point, b: Point, d: Point, e: Point): Point[] => Array.from({ length: 25 }, (_, k) => { const f = k / 24, g = 1 - f, w = [g ** 3, 3 * g * g * f, 3 * g * f * f, f ** 3]; return [w[0] * a[0] + w[1] * b[0] + w[2] * d[0] + w[3] * e[0], w[0] * a[1] + w[1] * b[1] + w[2] * d[1] + w[3] * e[1]]; });
const arc = (x: number, y: number, r: number, from: number, to: number): Point[] => Array.from({ length: 17 }, (_, k) => { const a = ((from + ((to - from) * k) / 16) * Math.PI) / 180; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
/** A laptop, starting at its hinge and ending at the right of its foot. A cloud, starting where its cable comes in. Both around (0, 0). */
const LAPTOP = round([[-0.19, 0.135], [0.19, 0.135], [0.19, -0.135], [-0.19, -0.135], [-0.19, 0.135], [-0.262, 0.2], [0.262, 0.2]], 0.034), LOBES = [[0.17, 0.025, 0.085], [0.015, -0.055, 0.13], [-0.165, 0.02, 0.09]];
const CLOUD: Point[] = [[-0.165, 0.11], ...arc(0.17, 0.025, 0.085, 90, -72), ...arc(0.015, -0.055, 0.13, -8, -172), ...arc(-0.165, 0.02, 0.09, -108, -270)];

/** On a light page: things keep their real colours, with ink wherever they aren't white. The backdrop (depth 1) is only as strong as its light. */
function onPaper(c: FieldContext) {
  c.trueColour = true;
  const { lum, r, g, b, alpha, depth } = c;
  for (let i = 0; i < lum.length; i++) {
    const l = Math.min(1, lum[i]), back = depth[i] === 1, k = back ? 0.62 : 0.34 + 0.5 * Math.min(1, l * 1.7);
    if (back) { alpha[i] *= Math.min(1, l * 1.6); lum[i] = Math.min(1, l * 1.2); } else lum[i] = 1 - (l * Math.min(r[i], g[i], b[i]) * 0.95) / 255;
    r[i] *= k; g[i] *= k; b[i] *= k;
  }
}
/** Dots too dark to see are left out, thinning away rather than stopping at an edge: every dot costs the same to paint. */
function trim(c: FieldContext) {
  const { lum, r, g, b } = c;
  for (let i = 0; i < lum.length; i++) { const seen = lum[i] * Math.max(r[i], g[i], b[i]); if (seen < 20 && seen < 5 + 15 * c.hash(i, 5)) lum[i] = 0; }
}

const STEEL = [206, 214, 228];
/** From unplugged to connected it always shows itself trying, for at least this long. */
const TRY = 0.9;

function createField() {
  let join = -1, speed = 0, glow = 0, homeAt = -9, homed = false, triedAt = -9, told: State | "" = "", pressed = false, skip = 0, wasTall: boolean | null = null, near = new Float32Array(0), along = new Float32Array(0);
  return (c: FieldContext, o: Live, given: State, demo: boolean, tell: (s: State) => void, place: (tall: boolean, L: typeof WIDE, z: number, wide: number) => void) => {
    const { cols, rows, aspect, t, lum, r, g, b, layer, depth, pointer } = c, dt = Math.min(0.05, c.dt || 0), wide = aspect * (cols / rows), tall = wide < 1.2, L = tall ? TALL : WIDE, z = Math.min(1, wide / (L.room + (tall ? 0 : 0.12))), one = 1 / (rows * z), oy = tall ? 0 : (1 - z) * 0.4;
    const put = (i: number, l: number, C: readonly number[], k = 1, near = 0.4, ly = 0) => { lum[i] = c.clamp(l); r[i] = C[0] * k; g[i] = C[1] * k; b[i] = C[2] * k; depth[i] = near; layer[i] = ly; };
    /** Light falling on what is already there: brighter, and tinted by the lamp's colour. */
    const light = (i: number, l: number, C: readonly number[], tint = 0.6) => { if (l <= 0.004) return; const k = Math.min(1, l * tint * 1.6); lum[i] = Math.min(1, lum[i] + l); r[i] += (C[0] - r[i]) * k; g[i] += (C[1] - g[i]) * k; b[i] += (C[2] - b[i]) * k; };
    if (wasTall !== tall) { wasTall = tall; place(tall, L, z, wide); }
    // In the demo the button works too: it jumps ahead to the part where it connects.
    if (demo && given === "connecting" && !pressed) skip = t - DEMO[0]; pressed = given === "connecting";
    let state = !demo ? given : c.dt || !skip ? demoAt(t - skip) : pressed ? given : "on";
    if (!demo && c.dt && state === "on" && told !== "on" && told) { if (told === "off") triedAt = t; if (t - triedAt < TRY && t >= triedAt) state = "connecting"; }
    if (state !== told) { if (state === "connecting") triedAt = t; told = state; tell(state); }
    // How far together they are: 0 hanging loose, 1 home. A spring, so it snaps and settles.
    const want = state === "on" ? 1 : state === "connecting" ? 0.66 : 0;
    if (!c.dt || join < 0) { join = want; speed = 0; glow = want === 1 ? 1 : 0; homed = want === 1; homeAt = -9; }
    else {
      speed += ((want - join) * (want === 1 ? 190 : 42) - speed * (want === 1 ? 17 : 9)) * dt; join += speed * dt; if (join >= 1 && speed > 0) { join = 1; speed *= -0.18; } join = Math.max(0, join);
      if (want < 1) homed = false; else if (join > 0.96 && !homed) { homed = true; homeAt = t; }
      glow = c.clamp(glow + dt * (homed ? 3 : -4));
    }
    const home = t - homeAt, on = glow, A = rgb(o.cable), B = rgb(o.second), F = rgb(o.light), dim = 0.66 + 0.34 * on, U = (x: number) => (((x + 0.5) / cols - 0.5) * wide) / z, V = (y: number) => ((y + 0.5) / rows - oy) / z;
    const each = (u0: number, u1: number, v0: number, v1: number, draw: (i: number, u: number, v: number) => void) => {
      const x0 = Math.max(0, Math.floor(((u0 * z) / wide + 0.5) * cols)), x1 = Math.min(cols - 1, Math.ceil(((u1 * z) / wide + 0.5) * cols)), y0 = Math.max(0, Math.floor((v0 * z + oy) * rows)), y1 = Math.min(rows - 1, Math.ceil((v1 * z + oy) * rows));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) draw(y * cols + x, U(x), V(y));
    };

    // Where everything is: the two ends bob a little, and the plug and the socket swing while they are loose.
    const loose = 1 - c.clamp(join), shiver = state === "connecting" ? 0.0035 * Math.sin(t * 46) : 0, S: Point = [L.screen[0], L.screen[1] + 0.005 * Math.sin(t * 1.1)], K: Point = [L.cloud[0], L.cloud[1] + 0.008 * Math.sin(t * 0.9 + 1)], ca = Math.cos(L.turn), sa = Math.sin(L.turn), size = L.across;
    const put2 = (a: number, e: number): Point => [L.meet[0] + a * ca - e * sa, L.meet[1] + a * sa + e * ca], drawn = pointer.inside && loose > 0.5 ? 0.02 : 0;
    const plug = { at: put2(-0.001 - loose * (0.072 - drawn) + shiver, loose * (0.018 + 0.016 * Math.sin(t * 1.7))), a: L.turn + loose * (0.34 + 0.13 * Math.sin(t * 1.7 + 0.6)) }, socket = { at: put2(0.001 + loose * (0.08 - drawn) - shiver, loose * (0.03 + 0.014 * Math.sin(t * 1.4 + 2))), a: L.turn + loose * (0.3 + 0.1 * Math.sin(t * 1.4 + 2.5)) };
    const back = (p: Point, a: number, d: number): Point => [p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d], tail = back(plug.at, plug.a, -0.105), head = back(socket.at, socket.a, 0.1);
    const foot: Point = [S[0] + 0.262 * size, S[1] + 0.2 * size], laptop = LAPTOP.map(([x, y]): Point => [S[0] + x * size, S[1] + y * size]), cloud = CLOUD.map(([x, y]): Point => [K[0] + x * size, K[1] + y * size]), gate = cloud[0];
    const lines = [[...laptop, ...bend(foot, [foot[0] + 0.13, foot[1]], back(tail, plug.a, tall ? -0.12 : -0.15), tail)], [...bend(head, back(head, socket.a, 0.13), [gate[0] - (tall ? 0.17 : 0.12), gate[1]], gate), ...cloud]];

    // Behind it all: a warm light on one side and a cool one on the other, stronger once the current runs.
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const u = U(x), v = V(y), p1 = Math.exp(-((Math.hypot(u - S[0], v - S[1]) / 0.42) ** 2)), p2 = Math.exp(-((Math.hypot(u - K[0], v - K[1]) / 0.42) ** 2)), m = p1 + p2 + 0.001; put(i, (p1 + p2) * (0.1 + 0.16 * on) + (p1 + p2 > 0.08 ? 0.06 * (c.hash(x, y) - 0.5) : 0), [(A[0] * p1 + B[0] * p2) / m, (A[1] * p1 + B[1] * p2) / m, (A[2] * p1 + B[2] * p2) / m], 0.8, 1);
    }
    // Rain from the cloud until it has company.
    for (let k = 0; k < 13; k++) { const h = c.hash(k, 3), fall = (t * (0.55 + 0.25 * h) + h * 7) % 1, x = K[0] + (-0.17 + 0.34 * ((k + 0.5) / 13) + 0.012 * h) * size, y = K[1] + (0.135 + fall * (tall ? 0.09 : 0.16)) * size; if (on < 0.98) each(x - 0.012, x + 0.012, y - 0.02, y + 0.02, (i, u, v) => { if (Math.abs(u - x) < Math.max(0.003, one * 0.52) && Math.abs(v - y) < 0.014) put(i, 0.85 * (1 - on) * Math.sin(fall * Math.PI), B, 1, 0.5); }); }
    // Light fills the screen and the cloud.
    if (on > 0.02) {
      each(S[0] - 0.19 * size, S[0] + 0.19 * size, S[1] - 0.135 * size, S[1] + 0.135 * size, (i, u, v) => { if (Math.abs(u - S[0]) < 0.186 * size && Math.abs(v - S[1]) < 0.131 * size) put(i, 0.78 * on, A.map((q, j) => c.mix(q, F[j], 0.62)), 1, 0.7); });
      each(K[0] - 0.27 * size, K[0] + 0.27 * size, K[1] - 0.2 * size, K[1] + 0.12 * size, (i, u, v) => { const x = (u - K[0]) / size, y = (v - K[1]) / size; if (LOBES.some(([a, e, q]) => Math.hypot(x - a, y - e) < q) || (Math.abs(x) < 0.17 && y > -0.02 && y < 0.11)) put(i, 0.78 * on, B.map((q, j) => c.mix(q, F[j], 0.62)), 1, 0.7); });
    }

    // The two cables: how far each cell is from the line, and how far along it that is.
    const n = cols * rows; if (near.length !== n) { near = new Float32Array(n); along = new Float32Array(n); }
    const R = Math.max(0.0125, one * 1.15), wash = 0.036;
    lines.forEach((p, k) => {
      near.fill(9); let s = 0;
      for (let q = 1; q < p.length; q++) { const [ax, ay] = p[q - 1], [bx, by] = p[q], l = Math.hypot(bx - ax, by - ay), steps = Math.max(1, Math.ceil(l / (one * 0.7))); for (let e = 0; e < steps; e++) { const f = e / steps, px = ax + (bx - ax) * f, py = ay + (by - ay) * f, at = s + l * f; each(px - wash, px + wash, py - wash, py + wash, (i, u, v) => { const d = Math.hypot(u - px, v - py); if (d < Math.abs(near[i])) { near[i] = v - py > (u - px) * 0.35 ? d : -d; along[i] = at; } }); } s += l; }
      const C = k ? B : A, whole = s;
      for (let i = 0; i < n; i++) {
        const d = Math.abs(near[i]); if (d > wash) continue;
        // Current: from the cloud to the screen once it is home; until then only a faint pulse that gives up at the gap.
        const gone = k ? along[i] : whole - along[i] + 3, wave = (gone * 1.6 + t * (on > 0.5 ? 1.5 : 0.5)) % 1, pulse = Math.exp(-(((wave - 0.5) / 0.11) ** 2)) * (on > 0.5 ? on : 0.18);
        if (d < R) {
          const q = near[i] / R, body = (0.8 - 0.34 * q - 0.16 * q * q) * dim, w = c.clamp(pulse * 1.1 + 0.18 * on);
          if (c.paper) put(i, body * (1 - 0.55 * pulse), C, 1, 0.25); else put(i, body + 0.6 * pulse, [c.mix(C[0], F[0], w), c.mix(C[1], F[1], w), c.mix(C[2], F[2], w)], 1, 0.25, pulse > 0.6 ? 1 : 0);
        } else if (on > 0.05 || pulse > 0.05) light(i, (0.2 * on + 0.35 * pulse) * (1 - (d - R) / (wash - R)) ** 2, C, 0.6);
      }
    });

    // The plug and the socket, each in its own frame: x towards the other one.
    const part = (at: Point, a: number, draw: (i: number, x: number, y: number) => void) => { const cs = Math.cos(a), sn = Math.sin(a); each(at[0] - 0.16, at[0] + 0.16, at[1] - 0.16, at[1] + 0.16, (i, u, v) => { const x = u - at[0], y = v - at[1]; draw(i, x * cs + y * sn, -x * sn + y * cs); }); };
    const block = (x: number, y: number, x0: number, x1: number, h: number, q: number) => { const e = Math.hypot(Math.max(0, x0 + q - x, x - x1 + q), Math.max(0, Math.abs(y) - h + q)); return e < q; };
    if (join < 0.985) part(plug.at, plug.a, (i, x, y) => { if (x > -0.01 && x < 0.052 && Math.abs(Math.abs(y) - 0.021) < Math.max(0.0068, one * 0.75)) put(i, 1 - 0.3 * c.clamp(x / 0.052), STEEL, 1, 0.12); });
    part(socket.at, socket.a, (i, x, y) => {
      if (block(x, y, 0.07, 0.112, 0.022, 0.012)) put(i, 0.6 * dim, B, 0.8, 0.2);
      if (block(x, y, 0, 0.08, 0.052, 0.018)) { const face = x < 0.012, hole = x < 0.034 && Math.abs(Math.abs(y) - 0.021) < 0.0095 && join < 0.9; put(i, hole ? 0.06 : (face ? 1 : 0.8 - 0.36 * ((y + 0.052) / 0.104)) * dim, hole ? [40, 60, 80] : B.map((q) => c.mix(q, 255, face ? 0.3 : 0.08)), 1, 0.15); }
    });
    part(plug.at, plug.a, (i, x, y) => {
      if (block(x, y, -0.112, -0.07, 0.022, 0.012)) put(i, (Math.floor((x + 0.2) / 0.011) % 2 ? 0.4 : 0.72) * dim, A, 0.85, 0.2);
      if (block(x, y, -0.082, 0, 0.045, 0.02)) { const ridge = x > -0.055 && x < -0.022 && Math.floor((x + 0.2) / 0.0105) % 2 === 0 && Math.abs(y) < 0.03; put(i, ((ridge ? 0.52 : 0.84) - 0.34 * ((y + 0.045) / 0.09)) * dim, A.map((q) => c.mix(q, 255, 0.1)), 1, 0.15); }
    });

    // Two faces. Apart, they look at each other across the gap; together, they are pleased. With few cells to draw them in, they spread out.
    const blink = t % 3.7 < 0.13 ? 0.12 : 1, gaze = loose * 0.013, few = Math.max(0, one - 0.0125), wideEyes = Math.max(0.052 * size, one * 3.4), lips = Math.max(0.036 * size, one * 2.6);
    ([[S, 1, A], [K, -1, B]] as [Point, number, number[]][]).forEach(([p, way, C], k) => {
      // Set on the edge between two cells, so both eyes always come out the same.
      const snap = (q: number, half: number) => (Math.round(q / one + half) - half) * one, fx = snap(p[0] + (tall ? 0 : way * gaze), cols / 2), fy = snap(p[1] + (k ? 0.012 : 0) + (tall ? way * gaze : 0), oy * rows), w = Math.max(0.0075, one), ink = C.map((q, j) => c.mix(q, F[j], 0.4));
      each(p[0] - 0.13, p[0] + 0.13, p[1] - 0.09, p[1] + 0.1, (i, u, v) => {
        const x = Math.abs(u - fx) - wideEyes, y = v - fy + 0.018 + 2.6 * few, m = Math.abs(u - fx) / lips, low = v - fy - 1.2 * few; let hit: boolean;
        if (on > 0.5) hit = (Math.abs(x) < 0.022 && Math.abs(y + 0.008 - (x / 0.022) ** 2 * 0.016) < w) || (m < 1 && Math.abs(low - 0.03 - (1 - m * m) * 0.022) < w);
        else hit = Math.hypot(x / Math.max(0.0145, one * 1.6), y / (Math.max(0.02, one * 1.7) * blink)) < 1 || (state === "connecting" ? Math.abs(Math.hypot(u - fx, low - 0.038) - 0.0115) < w * 0.7 : m < 1 && Math.abs(low - 0.046 + (1 - m * m) * Math.max(0.015, one * 1.2)) < w * 0.85);
        if (hit) { if (on > 0.5) put(i, 0.1, [90, 50, 40], 1, 0.1); else if (c.paper) put(i, 0.3, C, 1, 0.1, 1); else put(i, state === "connecting" ? 0.95 : 0.8, ink, 1, 0.1, 1); }
      });
    });

    // Sparks: now and then from the loose prongs, and a burst when it goes home.
    const spark = (x: number, y: number, l: number) => each(x - one, x + one, y - one, y + one, (i, u, v) => { if (Math.abs(u - x) < one * 0.75 && Math.abs(v - y) < one * 0.75) put(i, l, F, 1, 0.02, 1); });
    const tip = back(plug.at, plug.a, 0.055), beat = Math.floor((t + 0.6) / 2.1), age = (t + 0.6) % 2.1, burst = (from: Point, q: number, life: number, many: number, fast: number, seed: number) => { if (q < 0 || q > life) return; for (let k = 0; k < many; k++) { const a = c.hash(seed, k) * TAU, v = fast * (0.4 + 0.6 * c.hash(seed, k, 2)), x = from[0] + Math.cos(a) * v * q, y = from[1] + Math.sin(a) * v * q + 0.55 * q * q; spark(x, y, (1 - q / life) * (0.6 + 0.4 * c.hash(k, Math.floor(t * 30)))); } };
    if (state !== "on" && loose > 0.2) { burst(tip, age, 0.55, 11, 0.42, beat); if (age < 0.16 || (age > 0.24 && age < 0.32)) { const to = back(socket.at, socket.a, 0.004); for (let k = 0; k <= 16; k++) { const f = k / 16, jag = k % 16 ? (c.hash(k, Math.floor(t * 28)) - 0.5) * 0.045 : 0; spark(c.mix(tip[0], to[0], f) + jag * sa, c.mix(tip[1], to[1], f) + jag * ca, 1); } each(tip[0] - 0.2, tip[0] + 0.2, tip[1] - 0.2, tip[1] + 0.2, (i, u, v) => light(i, 0.4 * Math.exp(-((Math.hypot(u - tip[0], v - tip[1]) / 0.07) ** 2)), F)); } }
    if (home >= 0 && home < 1.1) { burst(put2(0, 0), home, 0.8, 24, 0.75, 77 + beat); each(-2, 2, 0, 1.2, (i, u, v) => { const d = Math.hypot(u - L.meet[0], v - L.meet[1]); light(i, 0.75 * (1 - home / 1.1) * Math.exp(-(((d - home * 0.9) / 0.035) ** 2)) + 0.5 * Math.exp(-home * 7 - (d / 0.16) ** 2), F, 0.8); }); }
    if (c.paper) onPaper(c); else trim(c);
  };
}

const watch = (tell: () => void) => { addEventListener("online", tell); addEventListener("offline", tell); return () => { removeEventListener("online", tell); removeEventListener("offline", tell); }; };

export default function PlugSocket(props: PlugSocketProps) {
  const p = { ...defaults, ...props } as Live, root = useRef<HTMLDivElement>(null), alive = useRef(true), [draw] = useState(createField), [trying, setTrying] = useState(false), up = useSyncExternalStore(watch, () => navigator.onLine, () => true);
  const given: State = trying ? "connecting" : p.status === "auto" ? (up ? "on" : "off") : p.status === "demo" ? "off" : p.status, [state, setState] = useState<State>(given);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const field = (c: FieldContext) => draw(c, p, given, p.status === "demo" || (!!p.paused && p.seek !== undefined && p.status === "auto"), setState, (tall, L, z, wide) => {
    const words = root.current?.querySelector<HTMLElement>("[data-words]"), ends = root.current?.querySelectorAll<HTMLElement>("[data-end]") ?? [], oy = tall ? 0 : (1 - z) * 0.4;
    if (words) words.style.bottom = tall ? "4%" : "7%";
    ends.forEach((el, k) => { const [x, y] = k ? L.cloud : L.screen; el.style.visibility = "visible"; el.style.left = `${((x * z) / wide + 0.5) * 100}%`; el.style.top = `${((y + (k ? 0.14 : 0.235)) * z + oy) * 100}%`; });
  });
  const retry = () => {
    const job = p.onRetry?.(), done = () => { if (alive.current) setTrying(false); }; setTrying(true);
    // With nothing to wait for, it tries for a moment and then shows what the browser says.
    if (job && typeof job.then === "function") job.then(done, done); else setTimeout(done, 1400);
  };
  const stage = pieceStage(p, meta.defaultPreset), cells = useCells(root);
  const style = !p.asciiStyle && (p.preset ?? meta.defaultPreset) === meta.defaultPreset ? LAYER_STYLES : stage.style;
  const [title, note] = state === "on" ? [p.on, p.onNote] : state === "connecting" ? [p.connecting, p.connectingNote] : [p.off, p.offNote], ink = p.transparent ? "#1C1B19" : "#F6F2EA";
  return (
    <div ref={root} className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000", containerType: "size", overflow: "hidden" }}>
      <AsciiStage {...stage} cols={p.cols === undefined || p.cols === "auto" ? cells : p.cols} style={style} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel} />
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", fontFamily: "ui-sans-serif, system-ui, sans-serif", lineHeight: 1.2, color: ink, textAlign: "center", textShadow: p.transparent ? undefined : "0 0 8px #000, 0 0 3px #000" }}>
        {[p.from, p.to].map((w, k) => <span key={k} data-end style={{ visibility: "hidden", position: "absolute", translate: "-50% 0", fontSize: "clamp(10.5px, 1.5cqw, 17px)", opacity: 0.86, whiteSpace: "nowrap" }}>{w}</span>)}
        <div data-words style={{ position: "absolute", left: "8%", right: "8%", bottom: "7%", display: "flex", flexDirection: "column", alignItems: "center", gap: "clamp(3px, 0.8cqw, 9px)" }}>
          <div role="status" style={{ display: "grid", gap: "clamp(2px, 0.5cqw, 6px)" }}>
            <p style={{ margin: 0, fontSize: "clamp(16px, min(3.3cqw, 7.5cqh), 38px)", fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.1, textWrap: "balance" }}>{title}</p>
            {note && <p style={{ margin: 0, fontSize: "clamp(11px, min(1.6cqw, 4cqh), 17px)", opacity: 0.84 }}>{note}</p>}
          </div>
          {p.action && <button type="button" onClick={retry} disabled={state !== "off"} style={{ pointerEvents: "auto", marginTop: "clamp(2px, 0.5cqw, 6px)", padding: "0.45em 1.2em", minHeight: 28, border: 0, borderRadius: 8, background: p.transparent ? "#1C1B19" : p.light, color: p.transparent ? "#fff" : "#17120E", font: "inherit", fontSize: "clamp(11px, min(1.5cqw, 4cqh), 16px)", fontWeight: 600, textShadow: "none", cursor: "pointer", visibility: state === "off" ? "visible" : "hidden" }}>{p.action}</button>}
        </div>
      </div>
    </div>
  );
}
