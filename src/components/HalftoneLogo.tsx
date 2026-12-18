"use client";

import { useEffect, useRef } from "react";
import { Logo } from "./Logo";

/**
 * The footer's wordmark: the AsciiUI logo set across the full width and cropped by the bottom edge, printed as a
 * field of dots. Each dot is sized by how much of the logo covers its cell (area-true, so the tone stays even), and
 * takes the logo's colour there, ink or the yellow of the prompt and the i's. The pointer pushes the dots aside on
 * springs and they warm to yellow while they are off their place; a click sends a ring through them. It draws only
 * while something moves, stops off screen, and under reduced motion it is a still print.
 */

const VIEW = { w: 1652, h: 360 };
/** Share of the logo's height that hangs below the bottom edge. */
const CROP = 0.16;
const RADIUS = 84;
const RING_MS = 900;

type Rgb = [number, number, number];

const rgb = (css: string): Rgb => {
  const m = /^#?([0-9a-f]{6})$/i.exec(css.trim());
  const n = m ? parseInt(m[1], 16) : 0xe8e5de;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a: Rgb, b: Rgb, t: number) =>
  `rgb(${Math.round(a[0] + (b[0] - a[0]) * t)},${Math.round(a[1] + (b[1] - a[1]) * t)},${Math.round(a[2] + (b[2] - a[2]) * t)})`;

/** The logo's markup with its colours written in, ready to load as an image. */
function logoImage(svg: SVGSVGElement, ink: string, accent: string) {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", String(VIEW.w));
  copy.setAttribute("height", String(VIEW.h));
  copy.style.color = ink;
  copy.querySelectorAll(".text-accent").forEach((g) => ((g as SVGElement).style.color = accent));
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  return img.decode().then(() => img);
}

export function HalftoneLogo({ className }: { className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const source = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current, cv = canvas.current, svg = source.current?.querySelector("svg");
    const ctx = cv?.getContext("2d");
    if (!el || !cv || !svg || !ctx) return;

    const css = getComputedStyle(document.documentElement);
    const inkCss = css.getPropertyValue("--ink").trim() || "#E8E5DE";
    const accentCss = css.getPropertyValue("--accent").trim() || "#F6C21C";
    const ink = rgb(inkCss), accent = rgb(accentCss);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0, h = 0, dpr = 1, raf = 0, visible = true, alive = true;
    let px = -1e5, py = -1e5, ring = { x: 0, y: 0, t: -1 };
    // Per dot: x, y, vx, vy, home x, home y, radius, tint (0 ink … 1 yellow).
    let dots = new Float32Array(0), count = 0;
    let img: HTMLImageElement | null = null;

    const layout = () => {
      if (!img) return;
      const r = el.getBoundingClientRect();
      w = Math.max(1, Math.round(r.width));
      h = Math.max(1, Math.round(r.height));
      dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);

      // Set the logo across the width, its foot cut by the bottom edge, on a 1x sheet to sample.
      const s = w / VIEW.w, lh = VIEW.h * s, top = h - lh * (1 - CROP);
      const sheet = document.createElement("canvas");
      sheet.width = w;
      sheet.height = h;
      const sc = sheet.getContext("2d", { willReadFrequently: true });
      if (!sc) return;
      sc.drawImage(img, 0, top, w, lh);
      const data = sc.getImageData(0, 0, w, h).data;

      // Finer dots on small screens, so the cut-outs and the dashed box in the U still read.
      const gap = Math.max(3.5, Math.min(7, w / 190));
      const cols = Math.ceil(w / gap), rows = Math.ceil(h / gap), out: number[] = [];
      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          let a = 0, b = 0;
          for (let sy = 0; sy < 3; sy++) {
            for (let sx = 0; sx < 3; sx++) {
              const x = Math.min(w - 1, Math.floor(gx * gap + ((sx + 0.5) * gap) / 3));
              const y = Math.min(h - 1, Math.floor(gy * gap + ((sy + 0.5) * gap) / 3));
              const i = (y * w + x) * 4, al = data[i + 3] / 255;
              a += al;
              b += data[i + 2] * al;
            }
          }
          const cover = a / 9;
          if (cover < 0.06) continue;
          // Ink is blue-heavy and the yellow is not: the blue channel tells them apart.
          const blue = b / a, tint = Math.min(1, Math.max(0, (ink[2] - blue) / (ink[2] - accent[2])));
          const hx = gx * gap + gap / 2, hy = gy * gap + gap / 2;
          out.push(hx, hy, 0, 0, hx, hy, Math.sqrt(cover) * gap * 0.56, tint);
        }
      }
      dots = new Float32Array(out);
      count = out.length / 8;
    };

    const draw = (now: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const age = ring.t < 0 ? Infinity : now - ring.t, ringR = age * 0.9;
      let moving = false;
      for (let i = 0; i < count; i++) {
        const j = i * 8, hx = dots[j + 4], hy = dots[j + 5];
        let x = dots[j], y = dots[j + 1], vx = dots[j + 2], vy = dots[j + 3];
        if (!reduced) {
          if (age < RING_MS) {
            const dx = hx - ring.x, dy = hy - ring.y, d = Math.hypot(dx, dy) + 0.001;
            const band = 1 - Math.min(1, Math.abs(d - ringR) / 26);
            if (band > 0) {
              const f = band * 3.2 * (1 - age / RING_MS);
              vx += (dx / d) * f;
              vy += (dy / d) * f;
            }
          }
          const dx = x - px, dy = y - py, d2 = dx * dx + dy * dy;
          if (d2 < RADIUS * RADIUS) {
            const d = Math.sqrt(d2) + 0.001, f = (1 - d / RADIUS) * 2.6;
            vx += (dx / d) * f;
            vy += (dy / d) * f;
          }
          vx = (vx + (hx - x) * 0.05) * 0.84;
          vy = (vy + (hy - y) * 0.05) * 0.84;
          x += vx;
          y += vy;
          if (Math.abs(vx) + Math.abs(vy) > 0.02 || Math.abs(x - hx) + Math.abs(y - hy) > 0.05) moving = true;
          else {
            x = hx;
            y = hy;
            vx = vy = 0;
          }
          dots[j] = x;
          dots[j + 1] = y;
          dots[j + 2] = vx;
          dots[j + 3] = vy;
        }
        const tint = dots[j + 7], warm = Math.min(1, Math.hypot(x - hx, y - hy) / 28);
        ctx.fillStyle = mix(ink, accent, Math.max(tint, warm));
        ctx.beginPath();
        ctx.arc(x, y, dots[j + 6], 0, Math.PI * 2);
        ctx.fill();
      }
      return moving || age < RING_MS || px > -1e4;
    };

    const loop = (now: number) => {
      raf = 0;
      if (visible && draw(now)) raf = requestAnimationFrame(loop);
    };
    const wake = () => {
      if (!raf && visible && !reduced) raf = requestAnimationFrame(loop);
    };

    // The pointer is read across the whole footer, so it can push the top of the word from the links above it.
    const host = el.closest("footer") ?? el;
    const local = (e: PointerEvent) => {
      const b = cv.getBoundingClientRect();
      return [e.clientX - b.left, e.clientY - b.top];
    };
    const onMove = (e: PointerEvent) => {
      [px, py] = local(e);
      wake();
    };
    const onLeave = () => {
      px = py = -1e5;
      wake();
    };
    const onDown = (e: PointerEvent) => {
      if ((e.target as Element).closest("a,button,input")) return;
      const [x, y] = local(e);
      ring = { x, y, t: performance.now() };
      wake();
    };

    const ro = new ResizeObserver(() => {
      layout();
      draw(performance.now());
    });
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) wake();
    });

    logoImage(svg, inkCss, accentCss).then((loaded) => {
      if (!alive) return;
      img = loaded;
      ro.observe(el);
      io.observe(el);
      if (!reduced) {
        host.addEventListener("pointermove", onMove as EventListener);
        host.addEventListener("pointerleave", onLeave);
        host.addEventListener("pointerdown", onDown as EventListener);
      }
    }, () => {});

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      host.removeEventListener("pointermove", onMove as EventListener);
      host.removeEventListener("pointerleave", onLeave);
      host.removeEventListener("pointerdown", onDown as EventListener);
    };
  }, []);

  return (
    <div ref={box} role="img" aria-label="AsciiUI" className={className}>
      <canvas ref={canvas} aria-hidden="true" className="block h-full w-full" />
      {/* The logo the dots are sampled from; never shown. */}
      <div ref={source} hidden>
        <Logo blink={false} />
      </div>
    </div>
  );
}

/** Back to the top of the page: a smooth scroll, or a jump under reduced motion. */
export function BackToTop({ className }: { className?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
    >
      Back to top <span aria-hidden="true">↑</span>
    </button>
  );
}
