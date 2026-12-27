"use client";
// AsciiUI · Avatar group · https://asciiui.site/components/avatar-group
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties } from "react";

export type AvatarPerson = {
  /** Their creature is drawn from this, so the same name always gets the same one. */
  name: string;
  /** What they do, or are doing. */
  note?: string;
  status?: "here" | "away" | "off";
  /** A picture to show in place of the creature. */
  src?: string;
  /** Where pressing them goes. */
  href?: string;
};
export type AvatarGroupProps = {
  people?: AvatarPerson[];
  /** How many to show before the rest are gathered into "+3". */
  max?: number;
  /** Write a name under each. */
  names?: boolean;
  /** What the group is: "In this file". */
  label?: string;
  /** Someone was pressed. */
  onOpen?: (person: AvatarPerson) => void;
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: accent, good, warning, danger. */
  palette?: string[];
  /** How often they blink: 2 is twice as often. */
  speed?: number;
  /** Eyes stay still. */
  paused?: boolean;
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const SHEET: CSSProperties = { position: "relative", minWidth: 0, fontFamily: FONT, lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none" };
/** A place on the grid, in characters and rows. */
const at = (x: number, y: number, more?: CSSProperties): CSSProperties => ({ position: "absolute", left: `${x}ch`, top: `${y}em`, whiteSpace: "pre", ...more });
const BUTTON: CSSProperties = { fontFamily: "inherit", fontSize: "inherit", fontWeight: "inherit", lineHeight: 1, letterSpacing: 0, color: "inherit", textAlign: "left", whiteSpace: "pre", background: "none", border: 0, padding: 0, margin: 0, cursor: "pointer", position: "relative" };
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
const HIDE: CSSProperties = { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" };
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);
const HUES = ["#4C8DFF", "#2DA44E", "#D29922", "#E5534B", "#A371F7", "#DB61A2", "#1BA8A8", "#E0823D"];
// A tile is 7 characters by 4 rows, drawn in quarter blocks at half size: 28 points by 16.
const QUARTERS = " ▘▝▀▖▌▞▛▗▚▐▜▄▙▟█", PW = 28, PH = 16, TILE = 7, NONE: AvatarPerson[] = [];
const hash = (s: string, k: number) => { let h = 2166136261 ^ Math.imul(k, 16777619); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
const pack = (on: (x: number, y: number) => boolean) => Array.from({ length: PH / 2 }, (_, y) => Array.from({ length: PW / 2 }, (_, x) => QUARTERS[[0, 1, 2, 3].reduce((b, k) => b | (on(x * 2 + (k % 2), y * 2 + (k >> 1)) ? 1 << k : 0), 0)]).join(""));

/** The creature a name makes: its body, its markings, the whites of its eyes and where the pupils rest. Points are half a character wide, so everything is measured in rows. */
function creature(name: string) {
  const key = name.trim().toLowerCase(), r = (k: number) => hash(key, k), pick = (k: number, n: number) => Math.floor(r(k) * n);
  const w = 1.15 + r(1) * 0.4, h = 1.1 + r(2) * 0.3, cy = 2.35, ears = pick(3, 7), eyes = [2, 2, 2, 1, 3][pick(4, 5)], mouth = pick(5, 4), coat = pick(6, 5), gap = 0.5 + r(7) * 0.14, size = eyes === 1 ? 0.46 : eyes === 3 ? 0.27 : 0.3 + r(8) * 0.07, ey = cy - (eyes === 1 ? 0.42 : 0.25);
  const X = (i: number) => (i + 0.5) * 0.15 - 2.1, Y = (j: number) => (j + 0.5) * 0.25, head = (x: number, y: number) => (x / w) ** 2 + ((y - cy) / h) ** 2 < 1, body = (x: number, y: number) => y > cy + 0.75 && Math.abs(x) < 0.95 + (y - cy - 0.75) * 0.7, m = (x: number) => Math.abs(x), top = cy - h;
  const ear = (x: number, y: number) => {
    const a = m(x);
    switch (ears) {
      case 0: return Math.hypot(a - w * 0.72, y - top - 0.25) < 0.46; // round
      case 1: return y > top - 0.55 && a > w * 0.3 && a < w * 0.98 && y - top + 0.55 > Math.abs(a - w * 0.72) * 2.6; // pointed
      case 2: return a > 0.28 && a < 0.72 && y > 0.12 && y < cy; // long
      case 3: return Math.hypot(a - 0.62, y - 0.42) < 0.24 || (Math.abs(a - 0.42 - (top + 0.2 - y) * 0.2) < 0.08 && y > 0.4 && y < top + 0.3); // feelers
      case 4: return y > top - 0.5 && y < top + 0.5 && a < (y - top + 0.5) * 0.28 + 0.06; // one horn
      case 5: return y > top - 0.42 && y < top + 0.4 && Math.abs(((x + 3) % 0.42) - 0.21) < 0.13 && a < 0.66; // tuft
      default: return a > w * 0.86 && a < w + 0.42 && Math.abs(y - cy + 0.1) < 0.52 - (a - w * 0.86) * 0.35; // wide
    }
  };
  const at = eyes === 1 ? [0] : eyes === 3 ? [-gap * 1.3, 0, gap * 1.3] : [-gap, gap], lift = (i: number) => (eyes === 3 && i === 1 ? -0.3 : 0), white = (x: number, y: number) => at.some((ex, i) => Math.hypot(x - ex, y - ey - lift(i)) < size);
  const say = (x: number, y: number) => { const my = y - cy - 0.52, a = m(x); return mouth === 0 ? a < 0.4 && Math.abs(my - (0.2 - a * a * 1.4)) < 0.13 : mouth === 1 ? a < 0.3 && Math.abs(my - 0.1) < 0.12 : mouth === 2 ? a < 0.36 && my > -0.02 && my < 0.36 - a * 0.5 : a < 0.12 && Math.abs(my - 0.1) < 0.18; };
  const solid = (x: number, y: number) => head(x, y) || body(x, y) || ear(x, y);
  const mark = (x: number, y: number) => solid(x, y) && (coat === 0 ? y > cy + 1 && m(x) < 0.55 : coat === 1 ? head(x, y) && y < top + 0.62 && Math.abs(((x + 3) % 0.6) - 0.3) < 0.09 : coat === 2 ? head(x, y) && x > 0 && Math.hypot(x - gap, y - ey) < size + 0.24 : coat === 3 ? Math.hypot(m(x) - w * 0.66, y - cy - 0.35) < 0.17 : false);
  return {
    hue: HUES[pick(9, HUES.length)], eyes: at.length,
    body: pack((i, j) => solid(X(i), Y(j))), marks: pack((i, j) => mark(X(i), Y(j))), mouth: pack((i, j) => say(X(i), Y(j)) && !white(X(i), Y(j))), white: pack((i, j) => white(X(i), Y(j))),
    /** The pupils, looking somewhere: -1 to 1 each way. Shut, they are a line. */
    pupils: (gx: number, gy: number, shut: boolean) => pack((i, j) => { const x = X(i), y = Y(j); return at.some((ex, k) => (shut ? Math.hypot(x - ex, y - ey - lift(k)) < size + 0.05 && Math.abs(y - ey - lift(k) - 0.1) > 0.13 : Math.hypot(x - ex - gx * size * 0.45, y - ey - lift(k) - gy * size * 0.45) < size * 0.62)); }),
  };
}

/** One name's creature by itself, for a comment or a menu. It is 3.5em tall at size 1, and scales with the text around it. */
export function Creature({ name, look = [0, 0], shut = false }: { name: string; look?: [x: number, y: number]; shut?: boolean }) {
  const c = creature(name), layer = (rows: string[], ink: string) => <span style={{ position: "absolute", inset: 0, color: ink }}>{rows.map((r, y) => <span key={y} style={{ display: "block", height: "1em", clipPath: "inset(-0.4px 0)", textShadow: "0.3px 0 currentColor, -0.3px 0 currentColor" }}>{r}</span>)}</span>;
  return <span aria-hidden="true" style={{ ...PRE, position: "relative", display: "block", width: `${PW / 2}ch`, height: `${PH / 2}em`, fontSize: "0.5em", overflow: "hidden", borderRadius: "0.9em", background: `color-mix(in srgb, ${c.hue} 26%, transparent)` }}>{layer(c.body, c.hue)}{layer(c.marks, `color-mix(in srgb, ${c.hue} 68%, #000)`)}{layer(c.mouth, "#14181F")}{layer(c.white, "#fff")}{layer(c.pupils(look[0], look[1], shut), shut ? c.hue : "#14181F")}</span>;
}

/** The people in a room, a file or a thread. Everyone without a picture gets a small creature of their own, made from their name, and its eyes go where the pointer goes. */
export default function AvatarGroup({ people = NONE, max = 6, names = true, label = "People", onOpen, width = "auto", palette, speed = 1, paused = false, color, className }: AvatarGroupProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), row = useRef<HTMLDivElement>(null);
  const [autoCols, setAutoCols] = useState(60), [all, setAll] = useState(false), [over, setOver] = useState<number | null>(null), [gaze, setGaze] = useState<{ x: number; y: number } | null>(null), [beat, setBeat] = useState(-1);
  const W = width === "auto" ? autoCols : Math.max(16, Math.round(width)), GAP = 2, fit = Math.max(1, Math.floor((W + GAP) / (TILE + GAP))), room = Math.min(fit, Math.max(2, max)), rest = all || people.length <= room ? 0 : people.length - room + 1, seen = people.slice(0, people.length - rest), n = seen.length + (rest || all ? 1 : 0), live = !paused;

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(16, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  // The pointer's place, in characters from the group's corner. Far away, they lose interest.
  useEffect(() => {
    if (!live || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const see = (e: globalThis.PointerEvent) => {
      if (raf || e.pointerType === "touch") return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = row.current?.getBoundingClientRect(), p = probe.current?.getBoundingClientRect();
        if (!r || !p?.width) return;
        const ch = p.width / 10, x = (e.clientX - r.left) / ch, y = (e.clientY - r.top) / ch, far = x < -40 || y < -40 || x > r.width / ch + 40 || y > r.height / ch + 40;
        setGaze((g) => (far ? null : g && Math.abs(g.x - x) < 1 && Math.abs(g.y - y) < 1 ? g : { x: Math.round(x), y: Math.round(y) }));
      });
    };
    addEventListener("pointermove", see, { passive: true });
    return () => { cancelAnimationFrame(raf); removeEventListener("pointermove", see); };
  }, [live]);
  // One of them blinks, then another.
  useEffect(() => {
    if (!live || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let t = 0, k = 0;
    const next = () => { t = window.setTimeout(() => { setBeat(k); t = window.setTimeout(() => { setBeat(-1); k++; next(); }, 130); }, (900 + hash("blink", k) * 1500) / Math.max(0.1, speed)); };
    next();
    return () => clearTimeout(t);
  }, [live, speed]);

  const TALL = names ? 6.25 : 4.75, person = over === null ? null : seen[over], here = people.filter((p) => p.status === "here").length, counted = `${people.length}${people.some((p) => p.status) ? `, ${here} here` : ""}`, long = person ? person.name.length : 0;
  const MARKS = { here: ["●", "var(--ascii-2, #2DA44E)"], away: ["◐", "var(--ascii-3, #BF8700)"], off: ["○", "color-mix(in srgb, currentColor 55%, transparent)"] } as const, SAY = { here: "here", away: "away", off: "not here" };
  const toward = (i: number): [number, number] => { if (!gaze) return [0, 0]; const dx = gaze.x - ((i % fit) * (TILE + GAP) + TILE / 2), dy = gaze.y - (Math.floor(i / fit) * TALL + 2) / 0.6, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 5) / d; return [Math.round(dx * k * 2) / 2, Math.round(dy * k * 2) / 2]; };
  const winks = beat < 0 || !seen.length ? -1 : Math.floor(hash("who", beat) * seen.length);
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} role="group" aria-label={label} data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div aria-hidden="true" style={{ position: "relative", width: `${W}ch`, height: "2em", marginTop: 4 }}><span style={at(0, 0)}><b>{cut(label, W - counted.length - 2)}</b><span style={DIM}>{`  ${counted}`}</span></span></div>
      <div ref={row} role="list" onPointerLeave={() => setOver(null)} style={{ position: "relative", width: `${W}ch`, height: `${Math.ceil(n / fit) * TALL}em` }}>
        {people.length ? null : <span style={DIM}>Nobody yet.</span>}
        {seen.map((p, i) => {
          const s = p.status ? MARKS[p.status] : null, first = p.name.trim().split(/\s+/)[0], press = { onPointerEnter: () => setOver(i), onFocus: () => setOver(i), onBlur: () => setOver(null) }, up = over === i, said = `${p.name}${p.status ? `, ${SAY[p.status]}` : ""}${p.note ? `, ${p.note}` : ""}`;
          const inner = (
            <>
              <span style={{ position: "absolute", left: 0, top: up ? "0.1em" : "0.4em", width: `${TILE}ch`, height: "4em", transition: paused ? undefined : "top 120ms cubic-bezier(.2,.7,.2,1)", opacity: p.status === "off" && !up ? 0.5 : 1 }}>
                {p.src ? <img src={p.src} alt="" style={{ display: "block", width: "100%", height: "100%", objectFit: "cover", borderRadius: "0.45em" }} /> : <Creature name={p.name} look={toward(i)} shut={winks === i} />}
              </span>
              {names ? <span style={{ position: "absolute", left: 0, top: "4.9em", width: `${TILE}ch`, textAlign: "center", ...(up ? { fontWeight: 700 } : DIM) }}>{s ? <span style={{ color: s[1] }}>{s[0]}</span> : null}{cut(first, s ? TILE - 1 : TILE)}</span> : s ? <span style={{ position: "absolute", right: "-0.5ch", top: "3.6em", color: s[1] }}>{s[0]}</span> : null}
            </>
          );
          const style: CSSProperties = { ...BUTTON, ...at((i % fit) * (TILE + GAP), Math.floor(i / fit) * TALL), width: `${TILE}ch`, height: `${TALL - 0.5}em`, textDecoration: "none", outlineOffset: 2 };
          return <div key={`${p.name}${i}`} role="listitem">{p.href ? <a href={p.href} aria-label={said} {...press} style={style}>{inner}</a> : <button type="button" aria-label={said} {...press} onClick={() => { setOver(i); onOpen?.(p); }} style={style}>{inner}</button>}</div>;
        })}
        {rest || (all && people.length > room) ? <div role="listitem"><button type="button" aria-expanded={all} aria-label={all ? "Show fewer" : `Show ${rest} more`} onClick={() => setAll(!all)} style={{ ...BUTTON, ...at((seen.length % fit) * (TILE + GAP), Math.floor(seen.length / fit) * TALL + 0.4), width: `${TILE}ch`, height: "4em", borderRadius: "0.45em", background: "color-mix(in srgb, currentColor 13%, transparent)" }}><span style={{ position: "absolute", left: 0, right: 0, top: "1.5em", textAlign: "center", fontWeight: 700 }}>{all ? "less" : `+${rest}`}</span></button></div> : null}
      </div>
      <div aria-hidden="true" style={{ position: "relative", width: `${W}ch`, height: "1.5em", marginBottom: 4 }}>{person ? <span style={at(0, 0.25)}><b>{cut(person.name, W)}</b><span style={DIM}>{person.note && W - long > 6 ? `  ${cut(person.note, W - long - 2)}` : ""}</span></span> : null}</div>
      <span role="status" style={HIDE}>{all ? "Everyone is shown" : ""}</span>
    </div>
  );
}
