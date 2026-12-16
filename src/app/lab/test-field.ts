import type { FieldContext, Vec3 } from "@/animations/runtime/ascii-stage";

/** A good still for reduced motion: the sphere in front of the ring, lit from the upper left. */
export const posterT = 1.4;

const BOUND = 2.4; // every surface sits inside this sphere, so rays that miss it skip the march
const eye: Vec3 = [0, 0, -4.6];
const rd: Vec3 = [0, 0, 0];
const start: Vec3 = [0, 0, 0];
const n: Vec3 = [0, 0, 0];
const light: Vec3 = [0, 0, 0];
const rgb: Vec3 = [0, 0, 0];

/**
 * Test field: a lit, raymarched sphere orbiting a tilted torus, joined with a
 * smooth union. Uses lum (shading), colour (warm sphere, cool ring), pointer
 * (moves the light, and a soft halo on the background) and noise (background).
 */
export function orbitField(c: FieldContext) {
  const { cols, rows, aspect, t, pointer, lum, r, g, b } = c;
  const a = t * 0.9, sx = Math.cos(a) * 1.7, sz = Math.sin(a) * 1.7, sy = Math.sin(t * 1.3) * 0.35;
  const tilt = 1.05 + 0.25 * Math.sin(t * 0.4), ct = Math.cos(tilt), st = Math.sin(tilt);
  const spin = t * 0.5, cs = Math.cos(spin), ss = Math.sin(spin);
  const torus = (x: number, y: number, z: number) => {
    const x1 = cs * x - ss * z, z1 = ss * x + cs * z;
    return c.sdTorus(x1, ct * y - st * z1, st * y + ct * z1, 1.05, 0.3);
  };
  const sphere = (x: number, y: number, z: number) => c.sdSphere(x - sx, y - sy, z - sz, 0.5);
  const scene = (x: number, y: number, z: number) => c.opSmoothUnion(torus(x, y, z), sphere(x, y, z), 0.3);

  // The pointer moves the light; without it the light drifts slowly.
  const lx = pointer.inside ? (pointer.x / cols - 0.5) * 6 : Math.cos(t * 0.3) * 2.5;
  const ly = pointer.inside ? (0.5 - pointer.y / rows) * 5 : 1.8;
  c.v3.norm([lx, ly, -2.5], light);

  const half = rows / 2;
  for (let y = 0, i = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++, i++) {
      rd[0] = ((x + 0.5 - cols / 2) * aspect) / half; rd[1] = (half - y - 0.5) / half; rd[2] = 1.9;
      c.v3.norm(rd, rd);
      const bdot = c.v3.dot(eye, rd), h = bdot * bdot - (c.v3.dot(eye, eye) - BOUND * BOUND);
      let d = -1, t0 = 0;
      if (h > 0) {
        t0 = Math.max(0, -bdot - Math.sqrt(h));
        c.v3.add(eye, c.v3.scale(rd, t0, start), start);
        d = c.raymarch(start, rd, scene, 2 * Math.sqrt(h) + 0.1);
      }
      if (d < 0) {
        // Background: faint drifting noise, brighter around the pointer.
        let l = 0.16 * c.smoothstep(0.05, 0.7, c.fbm(x * 0.03, y * 0.055, t * 0.12, 3));
        if (pointer.inside) { const dx = (x - pointer.x) * aspect, dy = y - pointer.y; l += 0.22 * Math.exp(-Math.sqrt(dx * dx + dy * dy) * 0.18); }
        lum[i] = l; r[i] = 150; g[i] = 170; b[i] = 210;
        continue;
      }
      const px = start[0] + rd[0] * d, py = start[1] + rd[1] * d, pz = start[2] + rd[2] * d;
      c.normal(scene, px, py, pz, n);
      const diffuse = Math.max(0, c.v3.dot(n, light));
      const ndl2 = 2 * c.v3.dot(n, light);
      const spec = Math.max(0, -(rd[0] * (ndl2 * n[0] - light[0]) + rd[1] * (ndl2 * n[1] - light[1]) + rd[2] * (ndl2 * n[2] - light[2]))) ** 24;
      const rim = (1 - Math.abs(c.v3.dot(n, rd))) ** 3;
      lum[i] = c.clamp(0.1 + 0.72 * diffuse + 0.45 * spec + 0.2 * rim);
      const onSphere = sphere(px, py, pz) < 0.02;
      c.hsl(onSphere ? 24 + 14 * diffuse : 205 - 20 * rim, onSphere ? 0.9 : 0.55, 0.55 + 0.35 * spec, rgb);
      r[i] = rgb[0]; g[i] = rgb[1]; b[i] = rgb[2];
    }
  }
}
