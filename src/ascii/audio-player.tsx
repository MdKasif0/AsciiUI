"use client";
// AsciiUI · Audio player · https://asciiui.site/components/audio-player
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";

export type AudioPlayerProps = {
  /** The sound file. Nothing plays until someone presses play. */
  src?: string;
  title?: string;
  /** The line under the title: who made it, the episode, the date. */
  note?: string;
  /** How loud the sound is along its length, 0 to 1, any number of values. Leave it out and the shape is worked out from the file when it comes near the screen. */
  peaks?: number[];
  /** Seconds, if you know it before the file does. With this and peaks, nothing is fetched until someone presses play. */
  duration?: number;
  /** Where it starts, in seconds. */
  startAt?: number;
  /** For a player of your own: where it stands in seconds, whether it runs, and what was pressed. These take the place of src. */
  time?: number;
  playing?: boolean;
  onPlayChange?: (playing: boolean) => void;
  onSeek?: (time: number) => void;
  onEnded?: () => void;
  /** The speeds the speed button goes through. */
  rates?: number[];
  /** Width in characters, or "auto" to fill the container, up to 96. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 is the part already played. */
  palette?: string[];
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const BUTTON: CSSProperties = { fontFamily: "inherit", fontSize: "inherit", fontWeight: "inherit", lineHeight: 1, letterSpacing: 0, color: "inherit", textAlign: "left", whiteSpace: "pre", background: "none", border: 0, padding: 0, margin: 0, cursor: "pointer", position: "relative" };
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
// Frames: half strength as one layer, and clipped to the row, so strokes that overlap where they join never show as darker dots.
const LINE: CSSProperties = { color: "var(--ascii-line, currentColor)", opacity: "var(--ascii-line, 0.5)" as unknown as number, display: "inline-block", height: "1em", overflowX: "visible", overflowY: "clip", verticalAlign: "top" };
const HOT: CSSProperties = { color: "var(--ascii-1, #2F81F7)" };
const BAD: CSSProperties = { color: "var(--ascii-4, #CF222E)" };
const BARS = " ▁▂▃▄▅▆▇█", UP = 4, DOWN = 2;
const PLAY = ["█▄▖   ", "████  ", "█▀▘   "], PAUSE = ["██  ██", "██  ██", "██  ██"];
const clock = (s: number) => { const t = Math.max(0, Math.floor(s)), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60; return `${h ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(t % 60).padStart(2, "0")}`; };
const spoken = (s: number) => { const t = Math.max(0, Math.floor(s)), m = Math.floor(t / 60); return `${m ? `${m} minute${m === 1 ? "" : "s"} ` : ""}${t % 60} seconds`; };
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);

/** The loudness of a file in 160 steps, worked out in the browser. Fails quietly, leaving a plain line, where the file's server doesn't allow it. */
async function listen(src: string, signal: AbortSignal) {
  const data = await (await fetch(src, { signal })).arrayBuffer(), ctx = new OfflineAudioContext(1, 1, 22050), wave = (await ctx.decodeAudioData(data)).getChannelData(0), step = wave.length / 160;
  const all = Array.from({ length: 160 }, (_, i) => { let sum = 0, k = 0; for (let j = Math.floor(i * step); j < (i + 1) * step && j < wave.length; j += 8) { sum += wave[j] ** 2; k++; } return Math.sqrt(sum / Math.max(1, k)); }), most = Math.max(...all, 1e-6);
  return all.map((v) => v / most);
}

/** A player for one sound, with its own wave to press on, a reflection under it, and the keys people expect. */
export default function AudioPlayer({ src, title = "Untitled", note = "", peaks, duration, startAt = 0, time, playing, onPlayChange, onSeek, onEnded, rates = [1, 1.25, 1.5, 2], width = "auto", palette, color, className }: AudioPlayerProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), audio = useRef<HTMLAudioElement>(null), wave = useRef<HTMLDivElement>(null);
  const [autoCols, setAutoCols] = useState(54);
  const [heard, setHeard] = useState<{ src: string; peaks: number[] } | null>(null), [state, setState] = useState({ time: startAt, length: 0, on: false, bad: false, beat: 0 });
  const [rate, setRate] = useState(0), [mute, setMute] = useState(false), [over, setOver] = useState<number | null>(null), [drag, setDrag] = useState(false);
  const W = Math.min(96, width === "auto" ? autoCols : Math.max(26, Math.round(width))), n = W - 2, N = Math.floor((n - 4) / 2);
  const outside = time !== undefined, on = playing ?? state.on, total = duration ?? state.length, at = outside ? time : state.time, shape = peaks ?? (heard?.src === src ? heard?.peaks : undefined) ?? [];

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(26, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  useEffect(() => {
    const el = box.current;
    if (!src || peaks || !el) return;
    const stop = new AbortController();
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); listen(src, stop.signal).then((p) => setHeard({ src, peaks: p })).catch(() => {}); } }, { rootMargin: "300px" });
    io.observe(el);
    return () => { io.disconnect(); stop.abort(); };
  }, [src, peaks]);

  const pace = rates[rate] ?? 1;
  useEffect(() => { const a = audio.current; if (a) { a.playbackRate = pace; a.muted = mute; } }, [pace, mute]);

  // A quick file can be ready, or fail, before this code is running: look once for what was missed.
  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    const t = setTimeout(() => { if (a.error) setState((s) => ({ ...s, bad: true })); else if (a.readyState > 0 && Number.isFinite(a.duration)) { if (startAt && a.currentTime === 0) a.currentTime = startAt; setState((s) => ({ ...s, length: a.duration })); } });
    return () => clearTimeout(t);
  }, [src, outside, startAt]);

  // While it plays, the clock is read from the sound itself.
  const running = state.on && !outside;
  useEffect(() => {
    if (!running) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, last = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < (still ? 250 : 40)) return;
      last = now;
      const a = audio.current;
      if (a?.readyState) setState((s) => ({ ...s, time: a.currentTime, beat: still ? 0 : now })); // until the file is here, the clock stays where it was put
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  const toggle = () => {
    const a = audio.current;
    onPlayChange?.(!on);
    if (outside || !a) return;
    if (a.paused) a.play().catch(() => setState((s) => ({ ...s, on: false, bad: true }))); else a.pause();
  };
  const seek = (to: number) => {
    const t = Math.max(0, Math.min(total || 0, to));
    onSeek?.(t);
    if (!outside && audio.current) { audio.current.currentTime = t; setState((s) => ({ ...s, time: t })); }
  };
  const where = (e: PointerEvent) => { const r = wave.current!.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); };
  const key = (e: KeyboardEvent) => {
    const to = { ArrowLeft: at - 5, ArrowRight: at + 5, ArrowDown: at - 5, ArrowUp: at + 5, PageDown: at - 30, PageUp: at + 30, Home: 0, End: total }[e.key];
    if (to !== undefined) { e.preventDefault(); seek(to); } else if (e.key === " ") { e.preventDefault(); toggle(); }
  };

  const p = total > 0 ? Math.min(1, at / total) : 0, head = p * N, hover = over === null ? null : over * N, beat = outside ? at * 1000 : state.beat;
  // Each bar is the loudest of its stretch; the few under the playhead breathe while it plays.
  const level = Array.from({ length: N }, (_, i) => {
    if (!shape.length) return 0;
    const a = Math.floor((i * shape.length) / N), b = Math.max(a + 1, Math.floor(((i + 1) * shape.length) / N)), v = Math.max(...shape.slice(a, b)), near = Math.max(0, 1 - Math.abs(i + 0.5 - head) / 3);
    return Math.max(0.03, Math.min(1, v + (on && beat ? near * 0.14 * Math.sin(beat / 90 + i * 1.7) : 0)));
  });
  // Three layers, each one tone: played, to play, and under the pointer. See-through blocks in one layer never overlap into bands.
  const tone = (i: number) => (i + 0.5 <= head ? 0 : hover !== null && i + 0.5 <= hover ? 2 : 1);
  const row = (r: number, tall: number, share: number, dim: boolean, layer: number) => level.map((v, i) => {
    const e = Math.round(v * share * tall * 8);
    return `${tone(i) !== layer ? " " : shape.length ? BARS[Math.max(0, Math.min(8, (r === 0 ? Math.max(1, e) : e) - r * 8))] : r === 0 && !dim ? "▁" : " "} `;
  }).join("");
  const LOOKS: [CSSProperties, number, number][] = [[HOT, 1, 0.42], [{}, 0.6, 0.24], [{}, 1, 0.4]];
  const side = <span aria-hidden="true" style={LINE}>│</span>, blank = <span aria-hidden="true">{side}{" ".repeat(n)}{side}{"\n"}</span>;
  const face = on ? PAUSE : PLAY, len = total ? clock(total) : "-:--", shownAt = clock(over !== null && total ? over * total : at), tw = n - 13 - len.length, speedWord = `${pace}×`.padStart(5), muteWord = mute ? "muted" : " mute";
  const foot = n - 4 - shownAt.length - (outside ? 0 : speedWord.length + muteWord.length + 4);
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));
  const small = (word: string, name: string, press: () => void, pressed?: boolean) => <button type="button" aria-label={name} aria-pressed={pressed} onClick={press} style={{ ...BUTTON, ...(pressed ? HOT : DIM) }}><span aria-hidden="true" style={{ position: "absolute", inset: "-0.8em -1ch" }} />{word}</button>;

  return (
    <div ref={box} data-copy="grid" role="group" aria-label={`Audio: ${title}`} className={className} style={{ position: "relative", minWidth: 0, width: width === "auto" ? "100%" : undefined, fontFamily: FONT, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      {src && !outside ? (
        <audio ref={audio} src={src} preload={duration ? "none" : "metadata"} onLoadedMetadata={(e) => { const a = e.currentTarget, length = a.duration; if (state.time && a.currentTime === 0) a.currentTime = state.time; setState((s) => ({ ...s, length: Number.isFinite(length) ? length : 0, bad: false })); }} onPlay={() => setState((s) => ({ ...s, on: true }))} onPause={(e) => { const a = e.currentTarget, t = a.readyState ? a.currentTime : null; setState((s) => ({ ...s, on: false, time: t ?? s.time })); }}
          onEnded={() => { setState((s) => ({ ...s, on: false })); onEnded?.(); }} onError={() => setState((s) => ({ ...s, bad: true, on: false }))} />
      ) : null}
      <pre style={{ ...PRE, paddingBlock: 4 }}>
        <span aria-hidden="true"><span style={LINE}>{`╭${"─".repeat(n)}╮`}</span>{"\n"}{blank}</span>
        <span style={{ position: "relative", display: "block" }}>
          {[0, 1, 2].map((r) => {
            const words = r === 0 ? cut(title, tw) : r === 1 ? cut(state.bad ? "This sound won't play here" : note, tw + len.length) : "", right = r === 0 ? len : "";
            return <span key={r}>{side}{"  "}<span aria-hidden="true" style={{ ...(on ? HOT : null), textShadow: "0.4px 0 currentColor, -0.4px 0 currentColor" }}>{face[r]}</span>{"   "}<span style={r === 0 ? { fontWeight: 700 } : state.bad ? BAD : DIM}>{words}</span>{" ".repeat(Math.max(0, n - 13 - words.length - right.length))}<span aria-hidden="true" style={DIM}>{right}</span>{"  "}{side}{"\n"}</span>;
          })}
          <button type="button" aria-label={`${on ? "Pause" : "Play"} ${title}`} onClick={toggle} style={{ ...BUTTON, position: "absolute", left: "2ch", top: "-0.5em", width: "8ch", height: "4em" }} />
        </span>
        {blank}
        <span style={{ position: "relative", display: "block" }}>
          <span aria-hidden="true">{Array.from({ length: UP + DOWN }, (_, r) => <span key={r}>{side}{" ".repeat(n)}{side}{"\n"}</span>)}</span>
          {LOOKS.map(([st, up, under], layer) => (
            <span key={layer} aria-hidden="true" style={st}>
              <span style={{ position: "absolute", left: "3ch", top: 0, opacity: up, clipPath: "inset(-1em -1ch 0)" }}>{Array.from({ length: UP }, (_, r) => row(UP - 1 - r, UP, 1, false, layer)).join("\n")}</span>
              {/* The reflection: the same bars, shorter, upside down. */}
              <span data-copy="skip" style={{ position: "absolute", left: "3ch", top: `${UP}em`, opacity: under, transform: "scaleY(-1)", clipPath: "inset(-1em -1ch 0)" }}>{Array.from({ length: DOWN }, (_, r) => row(DOWN - 1 - r, DOWN, 0.8, true, layer)).join("\n")}</span>
            </span>
          ))}
          <span
            ref={(el) => { wave.current = el as unknown as HTMLDivElement; }} role="slider" tabIndex={0} aria-label="Position" aria-valuemin={0} aria-valuemax={Math.round(total)} aria-valuenow={Math.round(at)} aria-valuetext={total ? `${spoken(at)} of ${spoken(total)}` : "Not loaded yet"} onKeyDown={key}
            onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); setDrag(true); seek(where(e) * total); }} onPointerMove={(e) => { setOver(where(e)); if (drag) seek(where(e) * total); }} onPointerUp={() => setDrag(false)} onPointerCancel={() => setDrag(false)} onPointerLeave={() => setOver(null)}
            style={{ position: "absolute", left: "3ch", top: 0, width: `${N * 2}ch`, height: `${UP + DOWN}em`, cursor: "pointer", touchAction: "pan-y" }}
          />
        </span>
        {side}{"  "}<span aria-hidden="true" style={over !== null ? undefined : HOT}>{shownAt}</span>{" ".repeat(Math.max(1, foot))}
        {outside ? null : <>{small(speedWord, `Speed ${pace} times`, () => setRate((rate + 1) % Math.max(1, rates.length)))}{"    "}{small(muteWord, "Mute", () => setMute(!mute), mute)}</>}
        {"  "}{side}{"\n"}
        <span aria-hidden="true">{blank}<span style={LINE}>{`╰${"─".repeat(n)}╯`}</span></span>
      </pre>
    </div>
  );
}
