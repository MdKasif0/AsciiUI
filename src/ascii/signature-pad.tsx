"use client";
// AsciiUI · Signature pad · https://asciiui.site/components/signature-pad
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";

/** One stroke of the pen. Each point is x, y and weight (0 to 1), with x and y in font sizes from the top left of the paper. */
export type Stroke = [x: number, y: number, weight: number][];
export type Signature = {
  /** The signature as a drawing that scales to any size, ready to save or print. */
  svg: string;
  strokes: Stroke[];
  /** The name, when it was typed instead of drawn. */
  text?: string;
};

export type SignaturePadProps = {
  /** What is being signed, set into the border. */
  label?: string;
  /** Under the line: a name, a date. */
  note?: string;
  /** Strokes that are there at first. They are written out as you watch. */
  defaultValue?: Stroke[];
  /** After every stroke, and null when it is cleared. */
  onChange?: (signature: Signature | null) => void;
  /** Sends the drawing in a form, as SVG, under this name. */
  name?: string;
  /** Let people type their name instead, for those who can't draw with a pointer. */
  typing?: boolean;
  /** Rows of paper. */
  height?: number;
  disabled?: boolean;
  /** Width in characters, or "auto" to fill the container, up to 72. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 lights the frame while you write, --ascii-2 marks it signed. */
  palette?: string[];
  /** How fast strokes given at first are written out: 2 is twice as fast. */
  speed?: number;
  /** Show them at once. */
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
// Frames: half strength as one layer, and clipped to the row, so strokes that overlap where they join never show as darker dots.
const LINE: CSSProperties = { color: "var(--ascii-line, currentColor)", opacity: "var(--ascii-line, 0.5)" as unknown as number, display: "inline-block", height: "1em", overflowX: "visible", overflowY: "clip", verticalAlign: "top" };
const HOT: CSSProperties = { color: "var(--ascii-1, #2F81F7)" };
const GOOD: CSSProperties = { color: "var(--ascii-2, #2DA44E)" };
/** A frame behind what it holds. Each cut leaves a gap in the border, for words set into it: row, first column, length. */
const frame = (w: number, h: number, tone?: CSSProperties, cuts: [number, number, number][] = [], art = "╭─╮│╰╯") => (
  <pre aria-hidden="true" style={{ ...PRE, ...at(0, 0), pointerEvents: "none" }}>
    {Array.from({ length: h }, (_, y) => {
      const row = [...(y === 0 ? art[0] + art[1].repeat(w - 2) + art[2] : y === h - 1 ? art[4] + art[1].repeat(w - 2) + art[5] : art[3] + " ".repeat(w - 2) + art[3])];
      cuts.forEach(([r, x, n]) => { if (r === y) row.fill(" ", x, x + n); });
      return <span key={y}><span style={{ ...LINE, ...(tone ? { opacity: 1, ...tone } : null) }}>{row.join("")}</span>{"\n"}</span>;
    })}
  </pre>
);
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);

// Ink is drawn in quarter blocks at half size: four pixels to a character each way.
const QUARTERS = " ▘▝▀▖▌▞▛▗▚▐▜▄▙▟█", PX = 0.15, PY = 0.25;
const SCRIPT = '"Snell Roundhand", "Segoe Script", "Bradley Hand", "Brush Script MT", cursive';
const thick = (w: number) => 0.1 + 0.13 * w;

type Curve = { a: [number, number]; p: [number, number]; b: [number, number]; w: number };
/** A stroke as smooth curves from middle to middle of its points. */
function curves(s: Stroke): Curve[] {
  if (s.length === 1) return [{ a: [s[0][0], s[0][1]], p: [s[0][0], s[0][1]], b: [s[0][0] + 0.01, s[0][1]], w: Math.max(0.7, s[0][2]) }];
  const mid = (i: number): [number, number] => [(s[i][0] + s[i + 1][0]) / 2, (s[i][1] + s[i + 1][1]) / 2];
  return s.slice(0, -1).map((p, i) => ({ a: i ? mid(i - 1) : [p[0], p[1]], p: [p[0], p[1]] as [number, number], b: i === s.length - 2 ? [s[i + 1][0], s[i + 1][1]] : mid(i), w: p[2] }));
}

/** A box to sign in. The pen thins as it speeds up, the ink is drawn in characters, and you get the strokes and an SVG. */
export default function SignaturePad({ label = "Signature", note = "", defaultValue = [], onChange, name, typing = true, height = 9, disabled = false, width = "auto", palette, speed = 1, paused = false, color, className }: SignaturePadProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), paper = useRef<HTMLDivElement>(null), field = useRef<HTMLInputElement>(null), pen = useRef<{ stroke: Stroke; t: number } | null>(null);
  const [autoCols, setAutoCols] = useState(48), [strokes, setStrokes] = useState<Stroke[]>(defaultValue), [live, setLive] = useState<Stroke | null>(null), [typed, setTyped] = useState(false), [text, setText] = useState("");
  // Points written so far while the first strokes are played; null once they are all there.
  const [upTo, setUpTo] = useState<number | null>(null);
  const W = Math.min(72, width === "auto" ? autoCols : Math.max(28, Math.round(width))), H = Math.max(6, Math.round(height)), inner = W - 2, gw = inner * 4, gh = H * 4, line = H - 2;

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(28, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  const given = defaultValue.reduce((a, s) => a + s.length, 0);
  useEffect(() => {
    const el = box.current;
    if (!el || !given || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, last = 0, n = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const tick = (now: number) => {
        n += last ? Math.min(now - last, 60) * speed * (given / 1900) : 0;
        last = now;
        setUpTo(n < given ? n : null);
        if (n < given) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { cancelAnimationFrame(raf); io.disconnect(); setUpTo(null); };
  }, [given, paused, speed]);

  const all = live ? [...strokes, live] : strokes;
  const starts = all.map((_, i) => all.slice(0, i).reduce((a, s) => a + s.length, 0)), shown = upTo === null ? all : all.map((s, i) => s.slice(0, Math.max(0, Math.ceil(upTo - starts[i])))).filter((s) => s.length);
  /** The lit pixels, from the strokes or from the typed name in the visitor's own script typeface. */
  const ink = useMemo(() => {
    const g = new Uint8Array(gw * gh);
    if (typed) {
      const c = text.trim() ? document.createElement("canvas").getContext("2d", { willReadFrequently: true }) : null;
      if (!c) return g;
      c.canvas.width = gw; c.canvas.height = gh;
      const room = inner * 0.6 - 4;
      let size = H * 0.52;
      c.font = `${size * 20}px ${SCRIPT}`;
      size *= Math.min(1, room / (c.measureText(text).width / 20));
      c.scale(1 / PX / 20, 1 / PY / 20);
      c.font = `${size * 20}px ${SCRIPT}`;
      c.fillText(text, 2.6 * 20, (line - 0.1) * 20);
      const d = c.getImageData(0, 0, gw, gh).data;
      for (let i = 0; i < g.length; i++) g[i] = d[i * 4 + 3] > 90 ? 1 : 0;
      return g;
    }
    for (const s of shown) for (const { a, p, b, w } of curves(s)) {
      const r = thick(w), steps = Math.max(1, Math.ceil((Math.hypot(p[0] - a[0], p[1] - a[1]) + Math.hypot(b[0] - p[0], b[1] - p[1])) / 0.07));
      for (let k = 0; k <= steps; k++) {
        const t = k / steps, u = 1 - t, x = u * u * a[0] + 2 * u * t * p[0] + t * t * b[0], y = u * u * a[1] + 2 * u * t * p[1] + t * t * b[1];
        // The pixel under the pen is always lit, so a thin line never breaks.
        const cx = Math.floor(x / PX), cy = Math.floor(y / PY);
        for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 2; i <= cx + 2; i++) if (i >= 0 && j >= 0 && i < gw && j < gh && ((i === cx && j === cy) || Math.hypot((i + 0.5) * PX - x, (j + 0.5) * PY - y) < r)) g[j * gw + i] = 1;
      }
    }
    return g;
  }, [typed, text, shown, gw, gh, inner, H, line]);
  const rows = Array.from({ length: gh / 2 }, (_, y) => Array.from({ length: gw / 2 }, (_, x) => { const i = y * 2 * gw + x * 2; return QUARTERS[ink[i] | (ink[i + 1] << 1) | (ink[i + gw] << 2) | (ink[i + gw + 1] << 3)]; }).join("").trimEnd());
  const empty = typed ? !text.trim() : all.length === 0;

  /** The same signature as a drawing: curves for strokes, outlined pixels for a typed name. */
  const draw = (list: Stroke[], word?: string, px?: Uint8Array) => {
    const f = (v: number) => +(v * 20).toFixed(1), head = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(inner * 0.6)} ${f(H)}">`;
    if (word && px) {
      let d = "";
      for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) if (px[y * gw + x]) { let n = 1; while (x + n < gw && px[y * gw + x + n]) n++; d += `M${f(x * PX)} ${f(y * PY)}h${f(n * PX)}v${f(PY)}h-${f(n * PX)}z`; x += n; }
      return `${head}<path fill="currentColor" d="${d}"/></svg>`;
    }
    return `${head}<g fill="none" stroke="currentColor" stroke-linecap="round">${list.flatMap(curves).map(({ a, p, b, w }) => `<path stroke-width="${f(thick(w) * 2)}" d="M${f(a[0])} ${f(a[1])}Q${f(p[0])} ${f(p[1])} ${f(b[0])} ${f(b[1])}"/>`).join("")}</g></svg>`;
  };
  const tell = (list: Stroke[]) => { setStrokes(list); onChange?.(list.length ? { svg: draw(list), strokes: list } : null); };
  // A typed name is told once its pixels are known.
  const told = useRef("");
  useEffect(() => {
    if (!typed) told.current = "";
    if (!typed || told.current === text) return;
    told.current = text;
    onChange?.(text.trim() ? { svg: draw([], text, ink), strokes: [], text: text.trim() } : null);
  });

  const spot = (e: { clientX: number; clientY: number }) => { const r = paper.current!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * inner * 0.6, ((e.clientY - r.top) / r.height) * H] as const; };
  const start = (e: PointerEvent) => {
    if (disabled || typed || e.button) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const [x, y] = spot(e);
    pen.current = { stroke: [[x, y, e.pointerType === "pen" ? e.pressure : 0.6]], t: e.timeStamp };
    setUpTo(null);
    setLive(pen.current.stroke);
  };
  const move = (e: PointerEvent) => {
    const p = pen.current;
    if (!p) return;
    const steps = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const m of steps.length ? steps : [e.nativeEvent]) {
      const [x, y] = spot(m), [lx, ly, lw] = p.stroke[p.stroke.length - 1], far = Math.hypot(x - lx, y - ly);
      if (far < 0.12) continue;
      // A slow hand leaves a heavy line and a quick one a light line; a real pen says how hard it is pressed.
      const want = m.pointerType === "pen" ? m.pressure : 1 - Math.min(1, far / Math.max(1, m.timeStamp - p.t) / 0.055);
      p.stroke = [...p.stroke, [+x.toFixed(2), +y.toFixed(2), +(lw * 0.7 + want * 0.3).toFixed(2)]];
      p.t = m.timeStamp;
    }
    setLive(p.stroke);
  };
  const lift = () => { const p = pen.current; pen.current = null; setLive(null); if (p) tell([...strokes, p.stroke]); };
  const clear = () => { if (typed) { setText(""); field.current?.focus(); } else tell([]); };
  const mode = (t: boolean) => { if (t === typed) return; setTyped(t); setText(""); tell([]); };

  const title = cut(label, W - (typing ? 20 : 8)), said = empty ? "" : " ✓ signed ", tools = empty ? [] : typed ? ["clear"] : ["undo", "clear"];
  const toolX = tools.map((_, i) => 3 + tools.slice(0, i).reduce((a, t) => a + t.length + 3, 0)), link = (x: number, y: number): CSSProperties => ({ ...BUTTON, ...at(x, y), cursor: disabled ? "not-allowed" : "pointer" }), hit = <span aria-hidden="true" style={{ position: "absolute", inset: "-0.7em -1ch" }} />;
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} role="group" aria-label={label} data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", opacity: disabled ? 0.45 : undefined, ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      {name ? <input type="hidden" name={name} disabled={disabled} value={empty ? "" : typed ? draw([], text, ink) : draw(strokes)} /> : null}
      <div style={{ position: "relative", width: `${W}ch`, height: `${H + 2}em`, marginBlock: 4 }}>
        {frame(W, H + 2, live ? HOT : undefined, [[0, 2, title.length + 2], ...(typing ? [[0, W - 15, 13] as [number, number, number]] : []), ...tools.map((t, i): [number, number, number] => [H + 1, toolX[i] - 1, t.length + 2]), ...(said ? [[H + 1, W - 2 - said.length, said.length] as [number, number, number]] : [])])}
        <span aria-hidden="true" style={at(3, 0, live ? { fontWeight: 700 } : DIM)}>{title}</span>
        {typing ? [false, true].map((t) => <button key={String(t)} type="button" aria-pressed={typed === t} disabled={disabled} onClick={() => mode(t)} style={{ ...link(t ? W - 7 : W - 14, 0), ...(typed === t ? { fontWeight: 700 } : DIM) }}>{hit}{t ? "type" : "draw"}</button>) : null}
        {typing ? <span aria-hidden="true" style={at(W - 9, 0, LINE)}>│</span> : null}

        <div aria-hidden="true" style={at(1, line + 0.55, LINE)}>{`  ${"┈".repeat(inner - 4)}`}</div>
        <span aria-hidden="true" style={at(3, line - 0.55, empty ? HOT : DIM)}>×</span>
        {empty && !typed ? <span aria-hidden="true" style={at(6, line - 0.55, DIM)}>{disabled ? "Not yet" : "Sign here"}</span> : null}
        <pre aria-hidden="true" style={{ ...PRE, position: "absolute", left: "1ch", top: "1em", pointerEvents: "none" }}>
          <span style={{ display: "block", fontSize: "0.5em" }}>{rows.map((r, y) => <span key={y} style={{ display: "block", height: "1em", clipPath: "inset(-0.4px -1px)", textShadow: "0.3px 0 currentColor, -0.3px 0 currentColor" }}>{r}</span>)}</span>
        </pre>
        <div ref={paper} role="img" aria-label={empty ? "Empty: draw your signature here, or type your name" : typed ? `Signed ${text.trim()}` : "Signed"} onPointerDown={start} onPointerMove={move} onPointerUp={lift} onPointerCancel={lift} style={{ position: "absolute", left: "1ch", top: "1em", width: `${inner}ch`, height: `${H}em`, touchAction: typed ? undefined : "none", cursor: disabled ? "not-allowed" : typed ? "text" : "crosshair" }} onClick={() => { if (typed) field.current?.focus(); }} />
        {typed ? <input ref={field} autoFocus type="text" aria-label="Your name" placeholder="Your name" autoComplete="name" maxLength={40} disabled={disabled} value={text} onChange={(e) => setText(e.target.value)} style={{ all: "unset", ...at(3, H - 0.6), boxSizing: "border-box", width: `${W - 6}ch`, height: "1.2em", font: "inherit", caretColor: "var(--ascii-1, #2F81F7)" }} />
          : note ? <span style={at(3, H - 0.4, { ...DIM, pointerEvents: "none" })}>{cut(note, W - 6)}</span> : null}

        {tools.map((t, i) => <button key={t} type="button" aria-label={t === "undo" ? "Undo the last stroke" : "Clear the signature"} disabled={disabled} onClick={() => { if (t === "undo") tell(strokes.slice(0, -1)); else clear(); }} style={{ ...link(toolX[i], H + 1), ...DIM }}>{hit}{t}</button>)}
        {said ? <span role="status" style={at(W - 2 - said.length, H + 1, GOOD)}>{said}</span> : null}
      </div>
    </div>
  );
}
