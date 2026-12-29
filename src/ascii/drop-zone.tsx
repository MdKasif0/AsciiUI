"use client";
// AsciiUI · Drop zone · https://asciiui.site/components/drop-zone
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useId, useRef, useState, type CSSProperties, type DragEvent } from "react";

export type DropFile = { name: string; size: number; /** 0 to 1. */ progress?: number; status?: "ready" | "uploading" | "done" | "error"; error?: string };

export type DropZoneProps = {
  /** Called with the files that passed the checks, from a drop or the file picker. Send them from here. */
  onFiles?: (files: File[]) => void;
  /** The list under the box, if you keep it yourself: give each file its progress as it uploads. Left out, it lists what was picked. */
  files?: DropFile[];
  /** Called when a visitor removes a file from the list. */
  onRemove?: (file: DropFile, index: number) => void;
  /** What may be dropped, as in an <input>: "image/*,.pdf". */
  accept?: string;
  /** The largest file allowed, in bytes. */
  maxSize?: number;
  /** Take more than one file. */
  multiple?: boolean;
  disabled?: boolean;
  /** The words in the box, and the button's name for screen readers. */
  label?: string;
  /** The quieter line under them. Default: what is allowed. */
  hint?: string;
  /** Draw the box as if files were held over it, for a demo. */
  over?: boolean;
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: the box while files are over it and the bars, done, (unused), error. */
  palette?: string[];
  /** Speed of the dashes and the arrow: 2 is twice as fast. */
  speed?: number;
  /** Hold still. */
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
const HOT: CSSProperties = { color: "var(--ascii-1, #2F81F7)" };
const GOOD: CSSProperties = { color: "var(--ascii-2, #2DA44E)" };
const BAD: CSSProperties = { color: "var(--ascii-4, #CF222E)" };
// The arrow, in pixels, two to a character: it falls one pixel at a time into the tray.
const ARROW = ["...###...", "...###...", "...###...", "#########", ".#######.", "..#####..", "...###...", "....#...."];
const ART_W = 17, ART_H = 7, EIGHTHS = " ▏▎▍▌▋▊▉";

const size = (b: number) => (b >= 1e9 ? `${+(b / 1e9).toFixed(1)} GB` : b >= 1e6 ? `${+(b / 1e6).toFixed(1)} MB` : b >= 1e3 ? `${Math.round(b / 1e3)} kB` : `${b} B`);
/** Shortens a name in the middle, so its ending still shows. */
const fit = (s: string, n: number) => (s.length <= n ? s : n < 8 ? s.slice(0, n - 1) + "…" : `${s.slice(0, n - 7)}…${s.slice(-6)}`);
function allowed(f: File, accept?: string) {
  if (!accept) return true;
  return accept.split(",").map((a) => a.trim().toLowerCase()).some((a) => (a.startsWith(".") ? f.name.toLowerCase().endsWith(a) : a.endsWith("/*") ? f.type.startsWith(a.slice(0, -1)) : f.type === a));
}

/** A place to drop files, or press to choose them: dashes march round it, an arrow falls into a tray, and each file gets its own bar. */
export default function DropZone({ onFiles, files, onRemove, accept, maxSize, multiple = true, disabled = false, label = "Drop files here, or choose", hint, over, width = "auto", palette, speed = 1, paused = false, color, className }: DropZoneProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), input = useRef<HTMLInputElement>(null), depth = useRef(0);
  const id = useId();
  const [autoCols, setAutoCols] = useState(48);
  const [drag, setDrag] = useState(false);
  const [own, setOwn] = useState<DropFile[]>([]), [refused, setRefused] = useState<DropFile[]>([]);
  const [t, setT] = useState(0);
  const W = width === "auto" ? autoCols : Math.max(28, Math.round(width)), n = W - 2, hot = (drag || !!over) && !disabled;

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(28, Math.floor(el.clientWidth / ch))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  useEffect(() => {
    const el = box.current;
    if (!el || paused || disabled || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, last = 0, on = false;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!on) { last = 0; return; }
      if (last && now - last < 48) return;
      const dt = last ? Math.min(now - last, 100) * speed : 0;
      last = now;
      setT((v) => v + dt);
    };
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; });
    io.observe(el);
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [paused, disabled, speed]);

  const take = (picked: FileList | null) => {
    const good: File[] = [], bad: DropFile[] = [];
    [...(picked ?? [])].forEach((f, i) => {
      const error = !allowed(f, accept) ? "type not allowed" : maxSize !== undefined && f.size > maxSize ? `over ${size(maxSize)}` : !multiple && i > 0 ? "one file only" : "";
      if (error) bad.push({ name: f.name, size: f.size, status: "error", error }); else good.push(f);
    });
    setRefused(bad);
    if (!good.length) return;
    const added = good.map((f): DropFile => ({ name: f.name, size: f.size, status: "ready" }));
    setOwn((o) => (multiple ? [...o, ...added] : added));
    onFiles?.(good);
  };
  const on = (e: DragEvent, k: 1 | -1 | 0) => {
    if (disabled || !e.dataTransfer.types.includes("Files")) return;
    e.preventDefault();
    depth.current = Math.max(0, depth.current + k);
    setDrag(depth.current > 0);
  };

  // The frame: dashes four long, three drawn, moving clockwise. Solid and heavy while files are over it.
  // Its height follows the width, so the loop is always a whole number of dashes.
  const h = 14 + (W % 2), loop = 2 * (W + h) - 4, beat = Math.floor(t / (hot ? 55 : 130));
  const frame = (x: number, y: number) => {
    const i = y === 0 ? x : x === W - 1 ? W - 1 + y : y === h - 1 ? W - 1 + h - 1 + (W - 1 - x) : loop - y, across = (y === 0 || y === h - 1) && x > 0 && x < W - 1;
    const corner = x === 0 ? (y === 0 ? "┏" : y === h - 1 ? "┗" : "") : x === W - 1 ? (y === 0 ? "┓" : y === h - 1 ? "┛" : "") : "";
    if (corner) return corner;
    return hot || (((i - beat) % 4) + 4) % 4 < 3 ? (across ? "━" : "┃") : " ";
  };
  const drop = t === 0 ? 5 : Math.floor(t / (hot ? 40 : 85)) % 16, arrowTop = Math.min(5, Math.max(-3, drop - 4));
  const art = Array.from({ length: ART_H }, (_, r) => {
    const px = (y: number, x: number) => ARROW[y - arrowTop]?.[x - 4] === "#" && y < 12;
    const cells: [string, CSSProperties | undefined][] = [];
    for (let x = 0; x < ART_W; x++) {
      const a = px(2 * r, x), b = px(2 * r + 1, x), c = a && b ? "█" : a ? "▀" : b ? "▄" : "";
      const tray = r === ART_H - 1 ? (x === 0 ? "┗" : x === ART_W - 1 ? "┛" : "━") : r >= ART_H - 3 && (x === 0 || x === ART_W - 1) ? "┃" : "";
      // The trail the arrow leaves, thinning upward.
      const above = arrowTop - 2 * r, trail = !c && !tray && x > 6 && x < 10 && above > 0 && above < 7 ? (above < 3 ? "▒" : above < 5 ? "░" : "·") : "";
      cells.push(tray ? [tray, hot ? HOT : undefined] : c ? [c, hot ? HOT : undefined] : trail ? [trail, hot ? HOT : DIM] : [" ", undefined]);
    }
    return cells;
  });
  const rules = [accept?.split(",").map((a) => a.trim().replace(/^\./, "").replace(/\/\*$/, "s").replace(/^.*\//, "").toUpperCase().replace(/^(IMAGE|VIDEO|AUDIO)S$/, (m) => m.toLowerCase().replace(/^audios$/, "audio"))).join(", "), maxSize !== undefined ? `up to ${size(maxSize)}` : "", multiple ? "" : "one file"].filter(Boolean).join(", ");
  const words = fit(hot ? "Let go to add them" : label, n - 2), small = fit(hint ?? (rules || "Any file"), n - 2);
  const centre = (s: string, st?: CSSProperties): [string, CSSProperties | undefined][] => { const l = Math.floor((n - s.length) / 2); return [[" ".repeat(l), undefined], [s, st], [" ".repeat(n - l - s.length), undefined]]; };
  const l = Math.floor((n - ART_W) / 2), pad = (cells: [string, CSSProperties | undefined][]): [string, CSSProperties | undefined][] => [[" ".repeat(l), undefined], ...cells, [" ".repeat(n - l - ART_W), undefined]];
  const inside = [...(h === 15 ? [centre("")] : []), centre(""), ...art.map(pad), centre(""), centre(words, { fontWeight: 700 }), centre(small, DIM), centre("")];
  // Each run is keyed by where it starts: a span that slid along its row would count as layout shift.
  const merged = (cells: [string, CSSProperties | undefined][]) => cells.reduce<[string, CSSProperties | undefined, number][]>((out, [c, s], x) => { const p = out[out.length - 1]; if (p && p[1] === s) p[0] += c; else out.push([c, s, x]); return out; }, []);
  const rim = hot ? HOT : LINE;

  const list = [...(files ?? own).map((f, i) => ({ f, i })), ...refused.map((f) => ({ f, i: -1 }))];
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));
  const lastSaid = list.filter((x) => x.f.status === "done").length, errors = list.filter((x) => x.f.status === "error");

  return (
    <div ref={box} className={className} onDragEnter={(e) => on(e, 1)} onDragOver={(e) => on(e, 0)} onDragLeave={(e) => on(e, -1)} onDrop={(e) => { if (disabled) return; e.preventDefault(); depth.current = 0; setDrag(false); take(e.dataTransfer.files); }}
      style={{ position: "relative", minWidth: 0, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", opacity: disabled ? 0.45 : undefined, ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <input ref={input} type="file" hidden accept={accept} multiple={multiple} onChange={(e) => { take(e.target.files); e.target.value = ""; }} />
      <button type="button" disabled={disabled} aria-label={label} aria-describedby={`${id}-hint`} onClick={() => input.current?.click()} style={{ ...BUTTON, display: "block", fontFamily: FONT, fontVariantLigatures: "none", paddingBlock: 4, cursor: disabled ? "not-allowed" : "pointer" }}>
        <span aria-hidden="true">
          <span style={rim}>{Array.from({ length: W }, (_, x) => frame(x, 0)).join("")}</span>{"\n"}
          {inside.map((cells, y) => <span key={y}><span style={rim}>{frame(0, y + 1)}</span>{merged(cells).map(([s, st, x]) => <span key={x} style={st}>{s}</span>)}<span style={rim}>{frame(W - 1, y + 1)}</span>{"\n"}</span>)}
          <span style={rim}>{Array.from({ length: W }, (_, x) => frame(x, h - 1)).join("")}</span>
        </span>
      </button>
      <span id={`${id}-hint`} hidden>{small}</span>
      <span role="status" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>{errors.length ? errors.map((x) => `${x.f.name}: ${x.f.error ?? "failed"}`).join(". ") : list.length ? `${list.length} ${list.length === 1 ? "file" : "files"}${lastSaid ? `, ${lastSaid} done` : ""}` : ""}</span>
      {list.length ? (
        <ul aria-label="Files" style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {list.map(({ f, i }, k) => {
            const st = f.status ?? (f.progress === undefined ? "ready" : f.progress >= 1 ? "done" : "uploading"), p = Math.max(0, Math.min(1, f.progress ?? (st === "done" ? 1 : 0)));
            const right = st === "error" ? f.error ?? "failed" : st === "uploading" ? `${Math.round(p * 100)}%`.padStart(4) : size(f.size), removable = !!onRemove || files === undefined;
            const name = fit(f.name, W - right.length - 9), bw = W - 7, fill = p * bw, whole = Math.floor(fill), tip = whole < bw ? EIGHTHS[Math.floor((fill - whole) * 8)].trim() : "";
            const remove = () => { if (i < 0) setRefused((r) => r.filter((x) => x !== f)); else { setOwn((o) => o.filter((_, j) => j !== i)); onRemove?.(f, i); } };
            return (
              <li key={k}>
                <pre style={{ ...PRE, paddingTop: "0.5em", paddingBottom: k === list.length - 1 ? 4 : 0 }}>
                  <span aria-hidden="true" style={st === "done" ? GOOD : st === "error" ? BAD : HOT}>{st === "done" ? " ✓ " : st === "error" ? " × " : st === "uploading" ? " ↑ " : " ▪ "}</span>{name}
                  {" ".repeat(Math.max(1, W - 8 - name.length - right.length))}<span style={DIM}>{right}</span>{"  "}
                  {removable ? <button type="button" aria-label={`Remove ${f.name}`} onClick={remove} style={BUTTON}><span aria-hidden="true" style={{ position: "absolute", inset: "-0.5em -1ch" }} />× </button> : "  "}
                  {"\n"}
                  {st === "uploading" || st === "done" ? <span role={st === "uploading" ? "progressbar" : undefined} aria-label={st === "uploading" ? f.name : undefined} aria-valuenow={st === "uploading" ? Math.round(p * 100) : undefined}><span aria-hidden="true">{"   "}<span style={st === "done" ? GOOD : HOT}>{"━".repeat(whole)}{tip ? "╸" : ""}</span><span style={FAINT}>{"─".repeat(Math.max(0, bw - whole - (tip ? 1 : 0)))}</span></span></span> : null}
                </pre>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
