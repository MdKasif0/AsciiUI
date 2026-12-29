"use client";
// AsciiUI · Toggle switch · https://asciiui.site/components/toggle-switch
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";

export type ToggleSwitchProps = {
  /** What it turns on and off. */
  label?: string;
  /** A line or two on what that means. */
  note?: string;
  /** On or off, if you keep it yourself. */
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  /** "l" is five rows tall, "s" is three, for a list of settings. */
  size?: "s" | "l";
  /** Which side of the words the switch is on. */
  side?: "left" | "right";
  /** Still being saved: the ball turns, and presses wait. */
  busy?: boolean;
  disabled?: boolean;
  /** The words in the track. */
  onText?: string;
  offText?: string;
  /** The name it is sent under in a form, as "on". */
  name?: string;
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: --ascii-2 is the colour of on. */
  palette?: string[];
  /** Speed of the ball and the ripple: 2 is twice as fast. */
  speed?: number;
  /** Stop the ripple and move the ball at once. */
  paused?: boolean;
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const BUTTON: CSSProperties = { fontFamily: "inherit", fontSize: "inherit", fontWeight: "inherit", lineHeight: 1, letterSpacing: 0, color: "inherit", textAlign: "left", whiteSpace: "pre", background: "none", border: 0, padding: 0, margin: 0, cursor: "pointer", position: "relative" };
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
// Frames: half strength as one layer, and clipped to the row, so strokes that overlap where they join never show as darker dots.
const LINE: CSSProperties = { color: "var(--ascii-line, currentColor)", opacity: "var(--ascii-line, 0.5)" as unknown as number, display: "inline-block", height: "1em", overflowX: "visible", overflowY: "clip", verticalAlign: "top" };
const FAINT: CSSProperties = { color: "color-mix(in srgb, currentColor 26%, transparent)" };
const GOOD: CSSProperties = { color: "var(--ascii-2, #2DA44E)" };
// Shade, cut to exactly one row so the rows don't thicken where they meet.
const SHADE: CSSProperties = { ...GOOD, display: "inline-block", height: "1em", overflowX: "visible", overflowY: "clip", verticalAlign: "top" };
const BALL = { l: ["▄███▄", "█████", "▀███▀"], s: ["▐██▌"] }, TRACK = { l: 15, s: 10 };

type Cell = [string, CSSProperties | undefined];
/** A row of characters as few spans as it takes, each keyed by where it starts: a span that slid along the row would count as layout shift. */
const runs = (cells: Cell[]) => cells.reduce<[...Cell, number][]>((out, [c, s], x) => { const p = out[out.length - 1]; if (p && p[1] === s) p[0] += c; else out.push([c, s, x]); return out; }, []).map(([c, s, x]) => <span key={x} style={s}>{c}</span>);

/** Words onto lines of at most n characters. */
function wrap(text: string, n: number) {
  const out: string[] = [];
  let line = "";
  for (const w of text.split(/\s+/).filter(Boolean)) { if (line && line.length + 1 + w.length > n) { out.push(line); line = w.slice(0, n); } else line = line ? `${line} ${w}` : w.slice(0, n); }
  return line ? [...out, line] : out;
}

/** A switch you can feel: a solid ball that squashes as you press, and a track that fills behind it with slow, rippling shade. */
export default function ToggleSwitch({ label = "Setting", note = "", checked, defaultChecked = false, onChange, size = "l", side = "left", busy = false, disabled = false, onText = "on", offText = "off", name, width = "auto", palette, speed = 1, paused = false, color, className }: ToggleSwitchProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null);
  const id = useId();
  const [autoCols, setAutoCols] = useState(44);
  const [own, setOwn] = useState(defaultChecked), [down, setDown] = useState(false);
  const on = checked ?? own, [s, setS] = useState({ p: on ? 1 : 0, t: 0 });
  const T = TRACK[size], ball = BALL[size], H = ball.length, B = ball[0].length, room = T - 2 - B, W = width === "auto" ? autoCols : Math.max(24, Math.round(width));

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(24, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  useEffect(() => {
    const el = box.current, to = on ? 1 : 0;
    if (!el) return;
    const still = paused || matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, last = 0, seen = true;
    const tick = (now: number) => {
      if (still) { setS((v) => ({ ...v, p: to })); return; }
      raf = requestAnimationFrame(tick);
      if (!seen) { last = 0; return; }
      if (last && now - last < 30) return;
      const dt = last ? Math.min(now - last, 100) * speed : 0;
      last = now;
      // The ball sets off fast and lands softly; the ripple keeps time only while there is something to show.
      setS((v) => (v.p === to && !to && !busy ? v : { p: Math.abs(to - v.p) < 0.03 ? to : v.p + (to - v.p) * Math.min(1, dt / 55), t: v.t + dt }));
    };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; });
    io.observe(el);
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [on, busy, paused, speed]);

  const x0 = Math.round(s.p * room), squash = down && !disabled && !busy ? 1 : 0, left = on ? x0 - squash : x0, w = B + squash, turn = Math.floor(s.t / 110) % 4;
  const track: Cell[][] = Array.from({ length: H }, (_, y) => Array.from({ length: T - 2 }, (_, x): Cell => {
    if (x >= left && x < left + w) {
      const k = x - left, c = squash && k === Math.floor(w / 2) ? ball[y][Math.floor(B / 2)] : ball[y][k > w / 2 ? k - squash : k];
      if (busy && y === Math.floor(H / 2) && k === Math.floor(B / 2)) return ["◐◓◑◒"[turn], undefined];
      return [busy && y === Math.floor(H / 2) && Math.abs(k - Math.floor(B / 2)) < 2 && size === "l" ? " " : c, undefined];
    }
    if (x < left) {
      // Behind the ball: bands of shade that drift toward it, thickest where it has just been.
      const v = (x + 1) / Math.max(1, left) + 0.55 * Math.sin(x * 0.8 - s.t / 240);
      return [v > 0.95 ? "▓" : v > 0.3 ? "▒" : "░", SHADE];
    }
    return [(x + y) % 2 ? "·" : " ", FAINT];
  }));
  // The word sits in the open part of the track, on the middle row.
  const word = on ? ` ${onText} ` : ` ${offText} `, at = on ? Math.floor((room - word.length) / 2) : B + Math.ceil((room - word.length) / 2), settled = on ? s.p > 0.9 : s.p < 0.1;
  if (settled && word.length <= room) [...word].forEach((c, i) => { track[Math.floor(H / 2)][at + i] = [c, on ? { ...GOOD, fontWeight: 700, textShadow: "none" } : { ...DIM, textShadow: "none" }]; });

  const tw = W - T - 2, words: Cell[] = [...wrap(label, tw).map((l): Cell => [l, { fontWeight: 700 }]), ...wrap(note, tw).map((l): Cell => [l, DIM])], R = Math.max(H + 2, words.length), top = Math.floor((R - words.length) / 2), gap = Math.floor((R - H - 2) / 2);
  const art = (y: number) => {
    const r = y - gap;
    if (r < 0 || r > H + 1) return <>{" ".repeat(T)}</>;
    if (r === 0 || r === H + 1) return <span style={on ? GOOD : LINE}>{(r ? "╰" : "╭") + "─".repeat(T - 2) + (r ? "╯" : "╮")}</span>;
    return <><span style={on ? GOOD : LINE}>│</span><span style={{ textShadow: "0.4px 0 currentColor, -0.4px 0 currentColor" }}>{runs(track[r - 1])}</span><span style={on ? GOOD : LINE}>│</span></>;
  };
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} className={className} style={{ position: "relative", minWidth: 0, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", opacity: disabled ? 0.45 : undefined, ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      {name && on ? <input type="hidden" name={name} value="on" disabled={disabled} /> : null}
      <button
        type="button" role="switch" aria-checked={on} aria-label={label} aria-describedby={note ? `${id}-note` : undefined} aria-busy={busy || undefined} disabled={disabled}
        onClick={() => { if (busy) return; if (checked === undefined) setOwn(!on); onChange?.(!on); }} onPointerDown={() => setDown(true)} onPointerUp={() => setDown(false)} onPointerLeave={() => setDown(false)} onPointerCancel={() => setDown(false)}
        style={{ ...BUTTON, display: "block", fontFamily: FONT, fontVariantLigatures: "none", paddingBlock: 4, cursor: disabled ? "not-allowed" : busy ? "progress" : "pointer", touchAction: "manipulation" }}
      >
        <span aria-hidden="true">
          {Array.from({ length: R }, (_, y) => {
            const [text, st] = words[y - top] ?? ["", undefined], said = <span style={st}>{text}</span>;
            return <span key={y}>{side === "left" ? <>{art(y)}{"  "}{said}</> : <>{said}{" ".repeat(Math.max(0, tw - text.length) + 2)}{art(y)}</>}{y < R - 1 ? "\n" : ""}</span>;
          })}
        </span>
      </button>
      {note ? <span id={`${id}-note`} hidden>{note}</span> : null}
    </div>
  );
}
