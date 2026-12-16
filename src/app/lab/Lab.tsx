"use client";

import { useRef, useState, type ReactNode } from "react";
import { AsciiStage, STYLES, type StageStats } from "@/animations/runtime/ascii-stage";
import { orbitField, posterT } from "./test-field";
import { runTintBench, type BenchRow } from "./tint-bench";

const PALETTES: Record<string, string[] | undefined> = {
  "Field colours": undefined,
  Ember: ["#120400", "#7a2200", "#ff7a1a", "#ffe2b8"],
  Phosphor: ["#001a08", "#0b6b2e", "#4dff8a", "#e6ffe9"],
  Ice: ["#00060f", "#123a66", "#6cc3ff", "#f2fbff"],
  Mono: ["#1a1a1a", "#e8e5de"],
};
const QUALITY = ["Full quality", "Glow off", "Glow off, 85% of columns", "Glow off, 72% of columns"];

const DEFAULTS = {
  style: "classic", customStyle: " .oO@", palette: "Field colours", autoCols: true, cols: 160, fontSize: 12,
  cellAspect: 0.55, letterSpacing: 0, fps: 60, speed: 1, paused: false, seed: 1, glow: 0.8, scanlines: 0,
  grain: 0, vignette: 0.4, chroma: 0, controls: true, decorative: false, height: 560,
  ariaLabel: "A glowing sphere orbiting a ring, drawn in ASCII characters",
};
type Settings = typeof DEFAULTS;

const field = "flex flex-col gap-[6px] text-small";
const input = "h-4 border border-border bg-surface px-1 text-text";

function Range({ label, value, min, max, step = 1, onChange }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void }) {
  return (
    <label className={field}>
      <span className="flex justify-between text-muted">
        {label} <span className="nums text-text">{value}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="accent-[#E8E5DE]" />
    </label>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-1 text-small">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="accent-[#E8E5DE]" />
      {label}
    </label>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2 border-t border-border pt-2">
      <legend className="pr-1 text-small text-text">{title}</legend>
      {children}
    </fieldset>
  );
}

export function Lab() {
  const [s, setS] = useState<Settings>(DEFAULTS);
  const [stats, setStats] = useState<StageStats | null>(null);
  const [mount, setMount] = useState(0);
  const [busy, setBusy] = useState("");
  const [bench, setBench] = useState<BenchRow[]>([]);
  const [benchSize, setBenchSize] = useState("");
  const stageBox = useRef<HTMLDivElement>(null);
  const benchHost = useRef<HTMLDivElement>(null);
  const set = <K extends keyof Settings>(k: K) => (v: Settings[K]) => setS((p) => ({ ...p, [k]: v }));

  /** The acceptance test: 160×90 cells across the full width, glow on, 60 fps. */
  const preset16090 = () => {
    const w = stageBox.current?.clientWidth ?? 1440;
    setS((p) => ({ ...p, autoCols: false, cols: 160, glow: 0.8, fps: 60, cellAspect: 0.55, letterSpacing: 0, height: Math.round(((w / 160) * 90) / 0.55) }));
  };

  const remount = async () => {
    setBusy("Remounting");
    for (let i = 0; i < 50; i++) {
      setMount((m) => m + 1);
      await new Promise((r) => setTimeout(r, 40));
    }
    setBusy("");
  };

  const runBench = async () => {
    if (!benchHost.current) return;
    setBusy("Benchmarking");
    setBench([]);
    const size = await runTintBench(benchHost.current, (row) => setBench((b) => [...b, row]));
    setBenchSize(`${size.width} × ${size.height} device pixels`);
    setBusy("");
  };

  const style = s.style === "custom" ? s.customStyle : s.style;

  return (
    <div className="flex flex-col gap-3 pb-10">
      <div className="mx-auto flex w-full max-w-content flex-wrap items-end justify-between gap-2 px-2 pt-4 sm:px-3">
        <div>
          <h1 className="text-title font-light">Engine lab</h1>
          <p className="mt-1 max-w-[60ch] text-small text-muted">A test bench for AsciiStage. Not linked from the site. Move the pointer over the stage to move the light.</p>
        </div>
        <dl data-testid="readout" className="nums grid grid-cols-4 gap-x-3 text-small">
          {[
            ["Frames a second", stats?.fps ?? "–"],
            ["Ms a frame", stats?.ms ?? "–"],
            ["Cells", stats ? `${stats.cols} × ${stats.rows}` : "–"],
            ["Quality", stats ? QUALITY[stats.level] : "–"],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-muted">{k}</dt>
              <dd className="text-[20px] font-light">{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div ref={stageBox} className="w-full bg-black" style={{ height: s.height }}>
        <AsciiStage
          key={mount}
          field={orbitField}
          posterT={posterT}
          style={style}
          palette={PALETTES[s.palette]}
          cols={s.autoCols ? "auto" : s.cols}
          fontSize={s.fontSize}
          cellAspect={s.cellAspect}
          letterSpacing={s.letterSpacing}
          fps={s.fps}
          speed={s.speed}
          paused={s.paused}
          seed={s.seed}
          glow={s.glow}
          scanlines={s.scanlines}
          grain={s.grain}
          vignette={s.vignette}
          chroma={s.chroma}
          controls={s.controls}
          ariaLabel={s.decorative ? undefined : s.ariaLabel}
          onStats={setStats}
        />
      </div>

      <div className="mx-auto grid w-full max-w-content gap-4 px-2 sm:grid-cols-2 sm:px-3 lg:grid-cols-4">
        <Group title="Glyphs">
          <label className={field}>
            <span className="text-muted">Style</span>
            <select value={s.style} onChange={(e) => set("style")(e.target.value)} className={input}>
              {Object.keys(STYLES).map((k) => (
                <option key={k}>{k}</option>
              ))}
              <option value="custom">custom</option>
            </select>
          </label>
          {s.style === "custom" && (
            <label className={field}>
              <span className="text-muted">Characters, empty to full</span>
              <input value={s.customStyle} onChange={(e) => set("customStyle")(e.target.value)} className={input} />
            </label>
          )}
          <label className={field}>
            <span className="text-muted">Palette</span>
            <select value={s.palette} onChange={(e) => set("palette")(e.target.value)} className={input}>
              {Object.keys(PALETTES).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <Range label="Seed" value={s.seed} min={1} max={99} onChange={set("seed")} />
        </Group>

        <Group title="Grid">
          <Toggle label="Automatic columns" checked={s.autoCols} onChange={set("autoCols")} />
          {s.autoCols ? <Range label="Font size" value={s.fontSize} min={6} max={32} onChange={set("fontSize")} /> : <Range label="Columns" value={s.cols} min={20} max={320} onChange={set("cols")} />}
          <Range label="Cell aspect" value={s.cellAspect} min={0.3} max={1.2} step={0.01} onChange={set("cellAspect")} />
          <Range label="Letter spacing" value={s.letterSpacing} min={0} max={8} step={0.5} onChange={set("letterSpacing")} />
          <Range label="Stage height" value={s.height} min={160} max={1600} step={10} onChange={set("height")} />
        </Group>

        <Group title="Motion">
          <Range label="Frame rate cap" value={s.fps} min={1} max={60} onChange={set("fps")} />
          <Range label="Speed" value={s.speed} min={0} max={3} step={0.05} onChange={set("speed")} />
          <Toggle label="Paused by the page" checked={s.paused} onChange={set("paused")} />
          <Toggle label="Stage's own pause button" checked={s.controls} onChange={set("controls")} />
          <Toggle label="Decorative (hidden from screen readers)" checked={s.decorative} onChange={set("decorative")} />
        </Group>

        <Group title="Finishing">
          <Range label="Glow" value={s.glow} min={0} max={2} step={0.05} onChange={set("glow")} />
          <Range label="Scanlines" value={s.scanlines} min={0} max={1} step={0.05} onChange={set("scanlines")} />
          <Range label="Grain" value={s.grain} min={0} max={1} step={0.05} onChange={set("grain")} />
          <Range label="Vignette" value={s.vignette} min={0} max={1} step={0.05} onChange={set("vignette")} />
          <Range label="Chroma" value={s.chroma} min={0} max={1} step={0.05} onChange={set("chroma")} />
        </Group>
      </div>

      <div className="mx-auto flex w-full max-w-content flex-wrap gap-1 px-2 sm:px-3">
        <button type="button" onClick={preset16090} className="h-5 border border-border px-2 text-small hover:border-text">
          160 × 90 test
        </button>
        <button type="button" onClick={() => setS(DEFAULTS)} className="h-5 border border-border px-2 text-small hover:border-text">
          Reset
        </button>
        <button type="button" disabled={!!busy} onClick={remount} className="h-5 border border-border px-2 text-small hover:border-text disabled:opacity-50">
          Remount 50 times
        </button>
        <button type="button" disabled={!!busy} onClick={runBench} className="h-5 border border-border px-2 text-small hover:border-text disabled:opacity-50">
          Run tinting benchmark
        </button>
        <span aria-live="polite" className="self-center text-small text-muted">
          {busy && `${busy}…`}
        </span>
      </div>

      {bench.length > 0 && (
        <div className="mx-auto w-full max-w-content px-2 sm:px-3">
          <table data-testid="bench" className="nums w-full max-w-[640px] text-left text-small">
            <caption className="pb-1 text-left text-muted">Tinting, 160 × 90 cells, {benchSize || "running"}. Median JS ms a frame over 120 frames.</caption>
            <thead className="text-muted">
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
                <tr key={r.method + r.data} className="border-t border-border">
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
