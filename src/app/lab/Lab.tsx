"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AsciiStage, createRenderer, PALETTES, STYLES, type AsciiStageProps, type Callout, type PaletteName, type StageStats, type StyleName, type StyleSpec } from "@/animations/runtime/ascii-stage";
import { mediaField, type MediaField, type MediaOptions } from "@/animations/runtime/media-field";
import { PRESETS, type PresetName, type PresetProps } from "@/animations/runtime/presets";
import { orbitCallouts, orbitField, posterT } from "./test-field";
import { runTintBench, type BenchRow } from "./tint-bench";

/* The lab follows the new design rules: its own colour tokens, Instrument Sans (or the system sans until it is added) for everything but glyphs. */
const THEME = {
  "--stage": "#000000", "--panel": "#141416", "--line": "#26262A", "--ink": "#E8E5DE", "--ink-2": "#8C8982",
  fontFamily: "var(--font-ui, 'Instrument Sans', ui-sans-serif, system-ui, sans-serif)",
} as CSSProperties;

const QUALITY = ["Full quality", "Glow off", "Glow off, 85% of columns", "Glow off, 72% of columns"];
const STYLE_NAMES = Object.keys(STYLES) as StyleName[];
const SAMPLES: Record<StyleName, string> = {
  classic: ".:-=+*#%@", detailed: "il1fjXQ0M#W@", blocks: "░▒▓█", braille: "⠁⠃⠇⡇⣇⣧⣷⣿", dots: "·•●",
  dither: "▪ ▪▪ ■", tiles: "■■■■", bricks: "▣▣▣", phosphor: "+*#%@", sparse: ".  :  *  @",
};
const SYSTEM_MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const PRESET_NAMES = Object.keys(PRESETS) as PresetName[];

const DEFAULTS = {
  style: "classic" as StyleName, chars: "", shape: "square" as "square" | "block", bgStyle: "" as StyleName | "",
  font: "jetbrains" as "jetbrains" | "system", cols: 140, letterSpacing: 0, autoAspect: true, cellAspect: 0.55,
  palette: "source" as PaletteName | "custom", stops: ["#3B6CFF", "#9EE7FF", "#FFFFFF"], stopCount: 2, by: "lum" as "lum" | "depth",
  useColour: false, colour: "#E8E5DE", background: "",
  outlines: 0, glow: 0.6, scanlines: 0, grain: 0, chroma: 0, vignette: 0.3, curve: 0, annotate: false, timer: false,
  fps: 60, speed: 1, paused: false, seed: 1, height: 560, controls: true, decorative: false,
};
type Settings = typeof DEFAULTS;
const MEDIA_DEFAULTS: Required<MediaOptions> = { contrast: 1, gamma: 1, invert: false, crop: "cover", removeBackground: 0 };

/** Lab settings to stage props. */
function stageProps(s: Settings): Omit<AsciiStageProps, "field"> {
  const spec = (name: StyleName, own: boolean): StyleSpec => ({ style: name, chars: own && s.chars ? s.chars : undefined, shape: s.shape });
  return {
    style: s.bgStyle ? [spec(s.style, true), spec(s.bgStyle, false)] : spec(s.style, true),
    palette: s.palette === "custom" ? { stops: s.stops.slice(0, s.stopCount), by: s.by } : s.palette,
    colour: s.useColour ? s.colour : undefined, background: s.background || undefined,
    font: s.font === "system" ? SYSTEM_MONO : undefined,
    cols: s.cols, letterSpacing: s.letterSpacing, cellAspect: s.autoAspect ? undefined : s.cellAspect,
    outlines: s.outlines, glow: s.glow, scanlines: s.scanlines, grain: s.grain, chroma: s.chroma, vignette: s.vignette, curve: s.curve,
    annotate: s.annotate, timer: s.timer, fps: s.fps, speed: s.speed, paused: s.paused, seed: s.seed, posterT,
  };
}

/** A preset's look, written into the lab's controls. */
function fromPreset(s: Settings, p: PresetProps): Settings {
  const st = typeof p.style === "object" && !Array.isArray(p.style) ? p.style : { style: p.style as StyleName };
  const pal = p.palette ?? "source";
  const custom = typeof pal === "string" ? null : Array.isArray(pal) ? { stops: pal, by: "lum" as const } : pal;
  const stops = custom ? [...custom.stops, ...DEFAULTS.stops].slice(0, 3) : s.stops;
  return {
    ...s, style: st.style, chars: st.chars ?? "", bgStyle: "",
    palette: custom ? "custom" : (pal as PaletteName), stops, stopCount: custom ? Math.min(3, custom.stops.length) : s.stopCount, by: custom?.by ?? "lum",
    useColour: !!p.colour, colour: p.colour ?? s.colour, background: p.background ?? "",
    outlines: p.outlines ?? 0, glow: p.glow ?? 0, scanlines: p.scanlines ?? 0, grain: p.grain ?? 0, chroma: p.chroma ?? 0, vignette: p.vignette ?? 0, curve: p.curve ?? 0,
    annotate: !!p.annotate, timer: !!p.timer,
  };
}

/* ── Small controls ─────────────────────────────────────────────────────── */

const tool = "h-4 border border-(--line) bg-(--stage) px-1 text-(--ink)";
const pill = (on: boolean) => `h-4 border px-1 text-[13px] transition-colors duration-150 ${on ? "border-(--ink) bg-(--ink) text-(--stage)" : "border-(--line) text-(--ink) hover:border-(--ink-2)"}`;

function Range({ label, value, min, max, step = 1, onChange }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void }) {
  return (
    <label className="flex flex-col gap-[4px] text-[13px]">
      <span className="flex justify-between text-(--ink-2)">
        {label} <span className="nums text-(--ink)">{value}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="accent-[#E8E5DE]" />
    </label>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-1 text-[13px]">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="accent-[#E8E5DE]" />
      {label}
    </label>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-[12px] border-t border-(--line) px-2 py-2">
      <h2 className="text-[13px] text-(--ink-2)">{title}</h2>
      {children}
    </section>
  );
}

function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex">
      {options.map(([v, text]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)} className={`${pill(value === v)} -ml-px flex-1 first:ml-0`}>
          {text}
        </button>
      ))}
    </div>
  );
}

/* ── The presets row: the current piece in every preset, one still per animation frame ── */

function PresetRow({ base, field, active, onPick }: { base: Omit<AsciiStageProps, "field">; field: AsciiStageProps["field"]; active: PresetName | null; onPick: (k: PresetName) => void }) {
  const canvases = useRef<(HTMLCanvasElement | null)[]>([]);
  const current = useRef({ base, field });
  useEffect(() => { current.current = { base, field }; });

  useEffect(() => {
    const row = PRESET_NAMES.map((k, i) => {
      const c = canvases.current[i]!;
      return createRenderer(c, c, () => ({ ...current.current.base, ...PRESETS[k].props, annotate: false, timer: false, field: current.current.field, cols: 56, cellAspect: undefined }));
    });
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, start = performance.now();
    let raf = 0, next = 0, inView = false;
    const size = () => row.forEach((r, i) => { const c = canvases.current[i]!, dpr = Math.min(2, devicePixelRatio || 1); r.resize(Math.round(c.clientWidth * dpr), Math.round(c.clientHeight * dpr), dpr, c.clientWidth); });
    const loop = () => {
      raf = requestAnimationFrame(loop);
      // One thumbnail a frame, so the row costs the main stage at most one small draw.
      const t = reduced ? posterT : ((performance.now() - start) / 1000) * (current.current.base.speed ?? 1);
      row[next].draw(t);
      next = (next + 1) % row.length;
    };
    // Runs only while the row is on screen and the tab is visible.
    const sync = () => {
      const go = inView && !document.hidden;
      if (go && !raf) raf = requestAnimationFrame(loop);
      if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
    };
    const ro = new ResizeObserver(size), io = new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync(); });
    ro.observe(canvases.current[0]!.parentElement!.parentElement!);
    io.observe(canvases.current[0]!.parentElement!.parentElement!);
    document.addEventListener("visibilitychange", sync);
    size();
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", sync); row.forEach((r) => r.dispose()); };
  }, []);

  return (
    <div className="grid grid-cols-2 gap-1 sm:grid-cols-5 xl:grid-cols-10">
      {PRESET_NAMES.map((k, i) => (
        <button key={k} type="button" data-preset={k} onClick={() => onPick(k)} aria-pressed={active === k} className={`flex flex-col gap-[6px] border p-[6px] text-left text-[13px] transition-colors duration-150 ${active === k ? "border-(--ink)" : "border-(--line) hover:border-(--ink-2)"}`}>
          <canvas ref={(el) => { canvases.current[i] = el; }} aria-hidden className="block aspect-[4/3] w-full" style={{ background: PRESETS[k].props.background ?? "#000" }} />
          {PRESETS[k].name}
        </button>
      ))}
    </div>
  );
}

/* ── The lab ────────────────────────────────────────────────────────────── */

export function Lab() {
  const [s, setS] = useState<Settings>(DEFAULTS);
  const [preset, setPreset] = useState<PresetName | null>(null);
  const [stats, setStats] = useState<StageStats | null>(null);
  const [mount, setMount] = useState(0);
  const [busy, setBusy] = useState("");
  const [bench, setBench] = useState<BenchRow[]>([]);
  const [benchSize, setBenchSize] = useState("");
  const [media, setMedia] = useState<{ api: MediaField; name: string } | null>(null);
  const [mediaOpts, setMediaOpts] = useState(MEDIA_DEFAULTS);
  const [mediaError, setMediaError] = useState("");
  const [useMedia, setUseMedia] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [previews, setPreviews] = useState(true);
  const stageBox = useRef<HTMLDivElement>(null);
  const benchHost = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const set = <K extends keyof Settings>(k: K) => (v: Settings[K]) => { setPreset(null); setS((p) => ({ ...p, [k]: v })); };

  const pickStyle = (name: StyleName) => {
    setPreset(null);
    // Phosphor brings its own green, scanlines, glow and curve; the lab shows them in the controls and leaves the rest alone.
    const d = STYLES[name].defaults;
    setS((p) => ({ ...p, style: name, chars: "", ...(d && { palette: (d.palette as PaletteName) ?? p.palette, scanlines: d.scanlines ?? p.scanlines, glow: d.glow ?? p.glow, curve: d.curve ?? p.curve }) }));
  };
  const pickPreset = (k: PresetName) => { setPreset(k); setS((p) => fromPreset(p, PRESETS[k].props)); };

  const loadFile = (file: File | undefined) => {
    if (!file) return;
    if (!/^(image|video)\//.test(file.type)) { setMediaError(`${file.name} isn't an image or a video.`); return; }
    media?.api.dispose();
    setMediaError("");
    setMedia({ api: mediaField(file, { ...mediaOpts, onError: setMediaError }), name: file.name });
    setUseMedia(true);
  };
  useEffect(() => { media?.api.set(mediaOpts); }, [media, mediaOpts]);
  useEffect(() => () => media?.api.dispose(), [media]);

  /** The acceptance test from the engine brief: 160×90 cells, glow on, 60 fps. */
  const test16090 = () => {
    const w = stageBox.current?.clientWidth ?? 1440;
    setPreset(null);
    setS((p) => ({ ...p, cols: 160, glow: 0.8, fps: 60, autoAspect: false, cellAspect: 0.55, letterSpacing: 0, height: Math.round(((w / 160) * 90) / 0.55) }));
  };
  const remount = async () => {
    setBusy("Remounting");
    for (let i = 0; i < 50; i++) { setMount((m) => m + 1); await new Promise((r) => setTimeout(r, 40)); }
    setBusy("");
  };
  const runBench = async () => {
    if (!benchHost.current) return;
    setBusy("Benchmarking"); setBench([]);
    const size = await runTintBench(benchHost.current, (row) => setBench((b) => [...b, row]));
    setBenchSize(`${size.width} × ${size.height} device pixels`);
    setBusy("");
  };

  const base = useMemo(() => stageProps(s), [s]);
  const onMedia = useMedia && media;
  const field = onMedia ? media.api.field : orbitField;
  const callouts: Callout[] = useMemo(
    () => (onMedia ? [{ anchor: (c) => ({ x: c.cols * 0.62, y: c.rows * 0.38 }), label: () => `${media.name}\nRead in this tab, never uploaded` }] : orbitCallouts),
    [onMedia, media],
  );
  const usesDither = s.style === "dither" || s.bgStyle === "dither";

  return (
    <div style={THEME} className="flex flex-col gap-2 bg-(--stage) pb-10 text-(--ink)">
      <div className="mx-auto flex w-full max-w-content flex-wrap items-end justify-between gap-2 px-2 pt-4 sm:px-3">
        <div>
          <h1 className="text-[32px] leading-tight font-medium">Engine lab</h1>
          <p className="mt-1 max-w-[62ch] text-[15px] text-(--ink-2)">A test bench for AsciiStage, not linked from the site. Move the pointer over the stage to move the light, or drop in your own image or video.</p>
        </div>
        <dl data-testid="readout" className="nums grid grid-cols-4 gap-x-3 text-[13px]">
          {[
            ["Frames a second", stats?.fps ?? "–"],
            ["Ms a frame", stats?.ms ?? "–"],
            ["Cells", stats ? `${stats.cols} × ${stats.rows}` : "–"],
            ["Quality", stats ? QUALITY[stats.level] : "–"],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-(--ink-2)">{k}</dt>
              <dd className="text-[20px]">{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1">
          <div ref={stageBox} className="w-full bg-(--stage)" style={{ height: s.height }}>
            <AsciiStage
              key={mount}
              {...base}
              field={field}
              callouts={callouts}
              caption={onMedia ? `${media.name} / ${STYLES[s.style].label}` : `Orbit test field / ${STYLES[s.style].label}`}
              controls={s.controls}
              ariaLabel={s.decorative ? undefined : onMedia ? `${media.name}, drawn in ASCII` : "A glowing sphere orbiting a ring, drawn in ASCII characters"}
              onStats={setStats}
            />
          </div>
          <div className="flex flex-col gap-1 px-2 pt-2 sm:px-3">
            <h2 className="text-[13px] text-(--ink-2)">Presets, each showing the current piece</h2>
            {previews ? <PresetRow base={base} field={field} active={preset} onPick={pickPreset} /> : <p className="text-[13px] text-(--ink-2)">Previews are off, so the readout measures the stage alone.</p>}
          </div>
        </div>

        <aside aria-label="Controls" className="flex w-full shrink-0 flex-col border-(--line) bg-(--panel) lg:max-h-[calc(100vh-16px)] lg:w-[340px] lg:overflow-y-auto lg:border-l">
          <Section title="Source">
            <Segmented label="Source" value={onMedia ? "media" : "field"} options={[["field", "Test field"], ["media", "Your media"]]} onChange={(v) => (v === "media" && !media ? fileInput.current?.click() : setUseMedia(v === "media"))} />
            <div
              data-testid="dropzone"
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); loadFile(e.dataTransfer.files[0]); }}
              className={`flex flex-col items-center gap-1 border border-dashed px-2 py-2 text-center text-[13px] transition-colors duration-150 ${dragging ? "border-(--ink) text-(--ink)" : "border-(--line) text-(--ink-2)"}`}
            >
              <span>{media ? `Using ${media.name}` : "Drop an image or video here"}</span>
              <button type="button" onClick={() => fileInput.current?.click()} className={pill(false)}>
                Choose a file
              </button>
              <span>It stays on this computer: nothing is uploaded.</span>
              <input ref={fileInput} type="file" accept="image/*,video/*" className="sr-only" tabIndex={-1} aria-label="Image or video file" onChange={(e) => loadFile(e.target.files?.[0])} />
            </div>
            {mediaError && <p role="alert" className="text-[13px] text-(--ink)">{mediaError}</p>}
            {media && (
              <>
                <Range label="Contrast" value={mediaOpts.contrast} min={0.2} max={3} step={0.05} onChange={(v) => setMediaOpts((o) => ({ ...o, contrast: v }))} />
                <Range label="Gamma" value={mediaOpts.gamma} min={0.3} max={3} step={0.05} onChange={(v) => setMediaOpts((o) => ({ ...o, gamma: v }))} />
                <Range label="Remove background below" value={mediaOpts.removeBackground} min={0} max={0.9} step={0.01} onChange={(v) => setMediaOpts((o) => ({ ...o, removeBackground: v }))} />
                <Segmented label="Crop" value={mediaOpts.crop} options={[["cover", "Cover"], ["contain", "Contain"]]} onChange={(v) => setMediaOpts((o) => ({ ...o, crop: v }))} />
                <Toggle label="Invert" checked={mediaOpts.invert} onChange={(v) => setMediaOpts((o) => ({ ...o, invert: v }))} />
              </>
            )}
          </Section>

          <Section title="Style">
            <div role="radiogroup" aria-label="Style" className="grid grid-cols-3 gap-[6px]">
              {STYLE_NAMES.map((k) => (
                <button key={k} type="button" role="radio" aria-checked={s.style === k} data-style={k} onClick={() => pickStyle(k)} className={`flex flex-col items-start gap-[4px] border p-[8px] text-left transition-colors duration-150 ${s.style === k ? "border-(--ink) bg-(--ink) text-(--stage)" : "border-(--line) hover:border-(--ink-2)"}`}>
                  <span aria-hidden className="w-full overflow-hidden font-mono text-[13px] leading-none whitespace-pre" style={k === "phosphor" && s.style !== k ? { color: "#33FF66" } : undefined}>
                    {SAMPLES[k]}
                  </span>
                  <span className="text-[12px]">{STYLES[k].label}</span>
                </button>
              ))}
            </div>
            <label className="flex flex-col gap-[4px] text-[13px]">
              <span className="text-(--ink-2)">Background layer</span>
              <select value={s.bgStyle} onChange={(e) => set("bgStyle")(e.target.value as StyleName | "")} className={tool}>
                <option value="">Same style as the subject</option>
                {STYLE_NAMES.map((k) => <option key={k} value={k}>{STYLES[k].label}</option>)}
              </select>
            </label>
            {(STYLES[s.style].kind === "ramp" || STYLES[s.style].kind === "sparse") && (
              <label className="flex flex-col gap-[4px] text-[13px]">
                <span className="text-(--ink-2)">Own characters, empty to full</span>
                <input value={s.chars} placeholder="Style's own" onChange={(e) => set("chars")(e.target.value)} className={`${tool} font-mono`} />
              </label>
            )}
            {usesDither && <Segmented label="Dither shape" value={s.shape} options={[["square", "Small squares"], ["block", "Full blocks"]]} onChange={set("shape")} />}
            <Segmented label="Font" value={s.font} options={[["jetbrains", "JetBrains Mono"], ["system", "System mono"]]} onChange={set("font")} />
          </Section>

          <Section title="Grid">
            <Range label="Detail (columns)" value={s.cols} min={40} max={220} onChange={set("cols")} />
            <Range label="Letter spacing" value={s.letterSpacing} min={0} max={8} step={0.5} onChange={set("letterSpacing")} />
            <Toggle label="Cell shape from the style" checked={s.autoAspect} onChange={set("autoAspect")} />
            {!s.autoAspect && <Range label="Cell aspect" value={s.cellAspect} min={0.3} max={1.2} step={0.01} onChange={set("cellAspect")} />}
            <Range label="Stage height" value={s.height} min={160} max={1600} step={10} onChange={set("height")} />
          </Section>

          <Section title="Colour">
            <label className="flex flex-col gap-[4px] text-[13px]">
              <span className="text-(--ink-2)">Palette</span>
              <select value={s.palette} onChange={(e) => set("palette")(e.target.value as Settings["palette"])} className={tool}>
                {Object.keys(PALETTES).map((k) => <option key={k} value={k}>{k === "source" ? "Source colours" : k[0].toUpperCase() + k.slice(1)}</option>)}
                <option value="custom">Custom</option>
              </select>
            </label>
            {s.palette === "custom" && (
              <div className="flex flex-wrap items-center gap-1 text-[13px]">
                {s.stops.slice(0, s.stopCount).map((c, i) => (
                  <input key={i} type="color" value={c} aria-label={`Stop ${i + 1}`} onChange={(e) => set("stops")(s.stops.map((x, j) => (j === i ? e.target.value : x)))} className="h-4 w-5 border border-(--line) bg-transparent" />
                ))}
                <Segmented label="Stops" value={String(s.stopCount) as "2" | "3"} options={[["2", "2 stops"], ["3", "3 stops"]]} onChange={(v) => set("stopCount")(Number(v))} />
                <Segmented label="Follows" value={s.by} options={[["lum", "By lum"], ["depth", "By depth"]]} onChange={set("by")} />
              </div>
            )}
            <div className="flex items-center justify-between gap-1">
              <Toggle label="One brand colour" checked={s.useColour} onChange={set("useColour")} />
              <input type="color" value={s.colour} aria-label="Brand colour" onChange={(e) => { set("colour")(e.target.value); set("useColour")(true); }} className="h-4 w-5 border border-(--line) bg-transparent" />
            </div>
            <div className="flex items-center justify-between gap-1">
              <Toggle label="Paper background" checked={!!s.background} onChange={(v) => set("background")(v ? "#EDE9DF" : "")} />
            </div>
          </Section>

          <Section title="Finishing">
            <Range label="Outlines" value={s.outlines} min={0} max={1} step={0.05} onChange={set("outlines")} />
            <Range label="Glow" value={s.glow} min={0} max={2} step={0.05} onChange={set("glow")} />
            <Range label="Scanlines" value={s.scanlines} min={0} max={1} step={0.05} onChange={set("scanlines")} />
            <Range label="Grain" value={s.grain} min={0} max={1} step={0.05} onChange={set("grain")} />
            <Range label="Chroma" value={s.chroma} min={0} max={1} step={0.05} onChange={set("chroma")} />
            <Range label="Vignette" value={s.vignette} min={0} max={1} step={0.05} onChange={set("vignette")} />
            <Range label="Curve" value={s.curve} min={0} max={1} step={0.05} onChange={set("curve")} />
            <Toggle label="Callouts" checked={s.annotate} onChange={set("annotate")} />
            <Toggle label="Timer and caption" checked={s.timer} onChange={set("timer")} />
          </Section>

          <Section title="Motion">
            <Range label="Frame rate cap" value={s.fps} min={1} max={60} onChange={set("fps")} />
            <Range label="Speed" value={s.speed} min={0} max={3} step={0.05} onChange={set("speed")} />
            <Range label="Seed" value={s.seed} min={1} max={99} onChange={set("seed")} />
            <Toggle label="Paused by the page" checked={s.paused} onChange={set("paused")} />
            <Toggle label="Stage's own pause button" checked={s.controls} onChange={set("controls")} />
            <Toggle label="Decorative (hidden from screen readers)" checked={s.decorative} onChange={set("decorative")} />
          </Section>

          <Section title="Tests">
            <div className="flex flex-wrap gap-[6px]">
              <button type="button" onClick={test16090} className={pill(false)}>160 × 90 test</button>
              <button type="button" onClick={() => { setPreset(null); setS(DEFAULTS); setMediaOpts(MEDIA_DEFAULTS); }} className={pill(false)}>Reset</button>
              <button type="button" disabled={!!busy} onClick={remount} className={`${pill(false)} disabled:opacity-50`}>Remount 50 times</button>
              <button type="button" disabled={!!busy} onClick={runBench} className={`${pill(false)} disabled:opacity-50`}>Run tinting benchmark</button>
            </div>
            <Toggle label="Preset previews" checked={previews} onChange={setPreviews} />
            <span aria-live="polite" className="text-[13px] text-(--ink-2)">{busy && `${busy}…`}</span>
          </Section>
        </aside>
      </div>

      {bench.length > 0 && (
        <div className="mx-auto w-full max-w-content px-2 sm:px-3">
          <table data-testid="bench" className="nums w-full max-w-[640px] text-left text-[13px]">
            <caption className="pb-1 text-left text-(--ink-2)">Tinting, 160 × 90 cells, {benchSize || "running"}. Median JS ms a frame over 120 frames.</caption>
            <thead className="text-(--ink-2)">
              <tr>
                <th className="font-normal">Method</th>
                <th className="font-normal">Data</th>
                <th className="font-normal">Ms</th>
                <th className="font-normal">Fps</th>
                <th className="font-normal">Colour groups</th>
              </tr>
            </thead>
            <tbody>
              {bench.map((r) => (
                <tr key={r.method + r.data} className="border-t border-(--line)">
                  <td>{r.method}</td>
                  <td>{r.data}</td>
                  <td>{r.ms.toFixed(2)}</td>
                  <td>{r.fps}</td>
                  <td>{r.buckets ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div ref={benchHost} className="w-full" />
    </div>
  );
}
