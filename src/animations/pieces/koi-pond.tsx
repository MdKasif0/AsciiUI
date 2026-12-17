"use client";
// AsciiUI · Koi pond · https://asciiui.site/animations/koi-pond
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef } from "react";
import { AsciiStage, pieceStage, type FieldContext, type PieceProps } from "../runtime/ascii-stage";

export const meta = {
  slug: "koi-pond",
  name: "Koi pond",
  job: "Hero backgrounds",
  use: "A swimming koi with flowing fins",
  description: "A sculpted kohaku koi swimming smoothly through a dark pond, with undulating spine, translucent pectoral and tail fins, and subtle water ripples. Hover to guide it toward your cursor.",
  tags: ["koi", "fish", "organic", "water", "hero", "aesthetic"],
  aspect: "4 / 5",
  defaultPreset: "trueColour",
  posterT: 1.6,
  layers: ["Koi", "Fin"],
} as const;

export type KoiPondProps = PieceProps & {
  /** Swimming speed multiplier, 0.3 to 2.2. */
  swimSpeed?: number;
  /** Fish size on stage, 0.6 to 1.4. */
  scale?: number;
  /** Colour pattern: classic red-white kohaku, sanke with blue-slate, or golden yamabuki. */
  pattern?: "kohaku" | "sanke" | "gold";
  /** Primary marking colour. */
  markingColor?: string;
  /** Subtle water ripple colour. */
  waterColor?: string;
  ariaLabel?: string;
};

export const defaults = {
  swimSpeed: 1.0,
  scale: 1.0,
  pattern: "kohaku" as "kohaku" | "sanke" | "gold",
  markingColor: "#D9411E",
  waterColor: "#3D6A9E",
  ariaLabel: "A swimming koi fish with flowing fins rendered in ASCII characters",
};

type Live = KoiPondProps & typeof defaults;
const rgb = (hex: string) => {
  const h = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? "ffffff";
  return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16));
};

function createKoi() {
  let fx = 0.5, fy = 0.5, heading = -2.35, lastT = -1;

  return (c: FieldContext, o: Live) => {
    const { cols, rows, aspect, t, pointer, lum, r, g, b, layer, depth } = c;
    const dt = lastT < 0 || t < lastT ? 0.016 : Math.min(0.05, t - lastT);
    lastT = t;

    const sp = o.swimSpeed;
    // Target point: pointer when hovered, otherwise a graceful figure-8 loop.
    const tx = pointer.inside ? (pointer.x / cols - 0.5) * aspect * (cols / rows) : Math.sin(t * 0.32 * sp) * 0.18;
    const ty = pointer.inside ? pointer.y / rows - 0.5 : Math.sin(t * 0.64 * sp) * 0.12 - 0.02;

    const cx = (fx - 0.5) * aspect * (cols / rows);
    const cy = fy - 0.5;
    const desired = Math.atan2(ty - cy, tx - cx);
    const distToTarget = Math.hypot(tx - cx, ty - cy);

    if (pointer.inside && distToTarget > 0.04) {
      const diff = Math.atan2(Math.sin(desired - heading), Math.cos(desired - heading));
      heading += diff * (1 - Math.exp(-3.2 * dt));
      const move = Math.min(distToTarget, 0.22 * sp * dt);
      fx = c.clamp(fx + (Math.cos(heading) * move) / (aspect * (cols / rows)), 0.15, 0.85);
      fy = c.clamp(fy + Math.sin(heading) * move, 0.15, 0.85);
    } else {
      // Gentle idle swim angle & drift.
      const idleHeading = -2.25 + 0.28 * Math.sin(t * 0.45 * sp);
      const diff = Math.atan2(Math.sin(idleHeading - heading), Math.cos(idleHeading - heading));
      heading += diff * (1 - Math.exp(-2 * dt));
      fx += (0.46 + 0.05 * Math.sin(t * 0.38 * sp) - fx) * (1 - Math.exp(-1.5 * dt));
      fy += (0.52 + 0.04 * Math.cos(t * 0.32 * sp) - fy) * (1 - Math.exp(-1.5 * dt));
    }

    const ch = Math.cos(-heading), sh = Math.sin(-heading);
    const Mark = o.pattern === "gold" ? [242, 184, 52] : rgb(o.markingColor);
    const White = o.pattern === "gold" ? [252, 232, 175] : [236, 233, 228];
    const Slate = rgb(o.waterColor);
    const koiScale = 0.72 * o.scale;

    for (let y = 0, i = 0; y < rows; y++) {
      const ny = (y + 0.5) / rows;
      for (let x = 0; x < cols; x++, i++) {
        const nx = (x + 0.5) / cols;
        // Local coordinates centered on fish, rotated so +u is forward (head) and -u is tail.
        const dx = (nx - fx) * aspect * (cols / rows);
        const dy = ny - fy;
        const u = (dx * ch - dy * sh) / koiScale;
        const v = (dx * sh + dy * ch) / koiScale;

        // S-curve spine offset along u in [-0.72, 0.42].
        const tBody = c.clamp((0.42 - u) / 1.14, 0, 1);
        const bend = Math.sin(t * 3.8 * sp - tBody * 5.2) * (0.018 + 0.145 * Math.pow(tBody, 1.8));
        const lv = v - bend;

        // Body half-width profile along tBody.
        let bodyW = 0;
        if (u <= 0.42 && u >= -0.46) {
          const tb = (0.42 - u) / 0.88;
          // Teardrop koi silhouette: rounded snout, wide shoulders around tb=0.25, tapering to tail.
          bodyW = 0.165 * Math.sin(Math.pow(tb, 0.58) * Math.PI) * (1 - 0.35 * tb) + 0.018 * (1 - tb);
        }

        // Tail fin (u from -0.42 to -0.78): graceful forked fan.
        let inTail = 0;
        if (u < -0.40 && u > -0.78) {
          const tt = (-0.40 - u) / 0.38;
          const tailSpan = 0.03 + 0.17 * Math.pow(tt, 0.85);
          const notch = Math.exp(-Math.pow(lv / 0.04, 2)) * 0.28 * tt;
          if (Math.abs(lv) < tailSpan && tt < 1 - notch) {
            const ray = 0.5 + 0.5 * Math.sin((lv / tailSpan) * 18);
            inTail = c.smoothstep(tailSpan, tailSpan * 0.65, Math.abs(lv)) * (0.45 + 0.55 * ray) * (1 - tt * 0.45);
          }
        }

        // Pectoral fins (left & right around u = 0.05..0.22).
        let inFin = 0;
        for (const side of [-1, 1]) {
          const fu = u - 0.12;
          const fv = (lv - side * 0.11) * side;
          const sweep = 0.04 * Math.sin(t * 3.8 * sp - 0.9);
          const rx = fu * 0.85 + fv * 0.52 + sweep;
          const ry = -fu * 0.52 + fv * 0.85;
          const fd = Math.hypot(rx / 0.12, (ry - 0.08) / 0.14);
          if (fd < 1 && fv > -0.02) {
            const ray = 0.55 + 0.45 * Math.sin(Math.atan2(ry, rx) * 16);
            inFin = Math.max(inFin, c.smoothstep(1, 0.4, fd) * ray * 0.82);
          }
        }

        const bodyDist = bodyW > 0 ? Math.abs(lv) / bodyW : 99;
        if (bodyDist < 1) {
          // 3D cylindrical shading across the koi's back.
          const ridge = Math.sqrt(Math.max(0, 1 - bodyDist * bodyDist));
          const shade = 0.42 + 0.58 * ridge;

          // Organic kohaku patches in body-local space.
          const patch = c.fbm(u * 4.2 + 1.7, lv * 5.2 + 3.1, 2);
          const headSpot = Math.hypot(u - 0.22, lv * 1.4) < 0.13 ? 1 : 0;
          const isRed = headSpot || patch > 0.53;
          const isSlate = o.pattern === "sanke" && patch < 0.38;

          let cr = White[0], cg = White[1], cb = White[2];
          if (isRed) {
            cr = Mark[0]; cg = Mark[1]; cb = Mark[2];
          } else if (isSlate) {
            cr = Slate[0]; cg = Slate[1]; cb = Slate[2];
          }
          // Subtle warm/blue rim tint on flanks.
          const flank = 1 - ridge;
          cr = Math.round(cr * (1 - flank * 0.25) + Slate[0] * flank * 0.25);
          cg = Math.round(cg * (1 - flank * 0.25) + Slate[1] * flank * 0.25);
          cb = Math.round(cb * (1 - flank * 0.15) + Slate[2] * flank * 0.22);

          lum[i] = c.clamp(shade);
          r[i] = cr; g[i] = cg; b[i] = cb;
          layer[i] = 0;
          depth[i] = 0.2 + flank * 0.3;
          continue;
        }

        const finVal = Math.max(inTail, inFin);
        if (finVal > 0.04) {
          const tip = inTail > 0 ? c.clamp((-0.4 - u) / 0.38) : 0.4;
          lum[i] = c.clamp(finVal * 0.78);
          r[i] = Math.round(White[0] + (Slate[0] - White[0]) * tip * 0.85);
          g[i] = Math.round(White[1] + (Slate[1] - White[1]) * tip * 0.85);
          b[i] = Math.round(White[2] + (Slate[2] - White[2]) * tip * 0.85);
          layer[i] = 1;
          depth[i] = 0.6;
          continue;
        }

        // Subtle dark water ripple rings around the koi.
        const distBody = Math.hypot(u * 0.75, lv);
        const ripple = Math.sin(distBody * 34 - t * 3.5 * sp) * Math.exp(-distBody * 3.8);
        if (ripple > 0.12) {
          lum[i] = ripple * 0.22;
          r[i] = Slate[0]; g[i] = Slate[1]; b[i] = Slate[2];
          depth[i] = 0.95;
        }
      }
    }
  };
}

export default function KoiPond(props: KoiPondProps) {
  const p = { ...defaults, ...props } as Live;
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const field = useMemo(() => {
    const draw = createKoi();
    return (c: FieldContext) => draw(c, latest.current);
  }, []);
  const stage = pieceStage(p, meta.defaultPreset);

  return (
    <div className={p.className} style={{ position: "relative", width: "100%", aspectRatio: p.className ? undefined : meta.aspect, background: stage.background ?? "#000" }}>
      <AsciiStage {...stage} field={field} posterT={meta.posterT} ariaLabel={p.ariaLabel} />
    </div>
  );
}
