"use client";

import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { PALETTES, PRESETS, type PaletteName, type PresetName, type StageStats } from "@/animations/runtime/ascii-stage";
import { PIECES } from "@/animations/registry";

const THEME = {
  "--stage": "#000000", "--panel": "#141416", "--line": "#26262A", "--ink": "#E8E5DE", "--ink-2": "#8C8982",
  fontFamily: "var(--font-ui, 'Instrument Sans', ui-sans-serif, system-ui, sans-serif)",
} as CSSProperties;

import { CONTROLS } from "@/animations/controls";

const WIDTHS = { full: "100%", tablet: "768px", phone: "375px" } as const;
const PRESET_NAMES = Object.keys(PRESETS) as PresetName[];
const PALETTE_NAMES = Object.keys(PALETTES) as PaletteName[];

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-0.5 text-[13px]">
      <span className="text-(--ink-2)">{label}</span>
      {children}
    </label>
  );
}
const field = "border border-(--line) bg-(--stage) px-1 py-0.5 text-(--ink) text-[13px]";

export function PiecesLab() {
  const [slug, setSlug] = useState(PIECES[0].meta.slug);
  const piece = PIECES.find((p) => p.meta.slug === slug) ?? PIECES[0];
  const [own, setOwn] = useState<Record<string, unknown>>({});
  const [shared, setShared] = useState({ preset: "" as PresetName | "", palette: "" as PaletteName | "", useColour: false, color: "#FFB547", speed: 1, paused: false, interactive: true, cols: 0 });
  const [width, setWidth] = useState<keyof typeof WIDTHS>("full");
  const [stats, setStats] = useState<StageStats | null>(null);
  const [run, setRun] = useState(0);

  // Reading the URL after mount keeps the static page the same for every visitor.
  useEffect(() => {
    const q = new URLSearchParams(location.search).get("p");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the URL is only known in the browser
    if (q && PIECES.some((p) => p.meta.slug === q)) setSlug(q);
  }, []);

  const choose = (s: string) => { setSlug(s); setOwn({}); setStats(null); history.replaceState(null, "", `?p=${s}`); };
  const props = useMemo(() => ({
    ...piece.defaults, ...piece.preview, ...own,
    preset: shared.preset || undefined, palette: shared.palette || undefined, color: shared.useColour ? shared.color : undefined,
    speed: shared.speed, paused: shared.paused, interactive: shared.interactive, cols: shared.cols || undefined, onStats: setStats,
  }), [piece, own, shared]);
  const value = (k: string) => (k in own ? own[k] : k in piece.preview ? piece.preview[k] : piece.defaults[k]) as never;
  const set = (k: string, v: unknown) => setOwn((o) => ({ ...o, [k]: v }));
  const Piece = piece.Component;

  return (
    <div style={THEME} className="mx-auto flex max-w-[1600px] flex-col gap-2 px-2 py-3 text-(--ink) lg:flex-row">
      <main className="min-w-0 flex-1">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h1 className="text-[28px] leading-tight">{piece.meta.name}</h1>
            <p className="max-w-[60ch] text-[14px] text-(--ink-2)">{piece.meta.job}. {piece.meta.description}</p>
          </div>
          <dl data-testid="readout" className="grid grid-cols-3 gap-x-3 text-[13px]">
            <dt className="text-(--ink-2)">Frames a second</dt><dt className="text-(--ink-2)">Ms a frame</dt><dt className="text-(--ink-2)">Cells</dt>
            <dd className="text-[20px]">{stats?.fps ?? "–"}</dd><dd className="text-[20px]">{stats ? stats.ms.toFixed(1) : "–"}</dd>
            <dd className="text-[20px]">{stats ? `${stats.cols} × ${stats.rows}` : "–"}</dd>
          </dl>
        </div>
        <nav className="mb-2 flex flex-wrap gap-0.5" aria-label="Pieces">
          {PIECES.map((p) => (
            <button key={p.meta.slug} data-piece={p.meta.slug} onClick={() => choose(p.meta.slug)} aria-pressed={p.meta.slug === slug}
              className={`border border-(--line) px-1 py-0.5 text-[13px] ${p.meta.slug === slug ? "bg-(--ink) text-(--stage)" : "hover:border-(--ink-2)"}`}>
              {p.meta.name}
            </button>
          ))}
        </nav>
        <div data-testid="frame" className="mx-auto border border-(--line)" style={{ width: WIDTHS[width], maxWidth: "100%" }}>
          <Piece key={`${slug}-${run}`} {...props} />
        </div>
      </main>

      <aside className="flex w-full shrink-0 flex-col gap-2 border border-(--line) bg-(--panel) p-2 lg:w-[320px]" aria-label="Controls">
        <h2 className="text-[15px]">Controls</h2>
        <Row label="Frame width">
          <select className={field} value={width} onChange={(e) => setWidth(e.target.value as keyof typeof WIDTHS)}>
            <option value="full">Full width</option><option value="tablet">768 px</option><option value="phone">375 px (phone)</option>
          </select>
        </Row>
        <Row label={`Preset (default: ${PRESETS[piece.meta.defaultPreset].name})`}>
          <select data-testid="preset" className={field} value={shared.preset} onChange={(e) => setShared((s) => ({ ...s, preset: e.target.value as PresetName }))}>
            <option value="">Default</option>
            {PRESET_NAMES.map((n) => <option key={n} value={n}>{PRESETS[n].name}</option>)}
          </select>
        </Row>
        <Row label="Palette">
          <select className={field} value={shared.palette} onChange={(e) => setShared((s) => ({ ...s, palette: e.target.value as PaletteName }))}>
            <option value="">From the preset</option>
            {PALETTE_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </Row>
        <Row label="Brand colour">
          <span className="flex items-center gap-1">
            <input type="checkbox" checked={shared.useColour} onChange={(e) => setShared((s) => ({ ...s, useColour: e.target.checked }))} />
            <input type="color" value={shared.color} onChange={(e) => setShared((s) => ({ ...s, color: e.target.value, useColour: true }))} />
          </span>
        </Row>
        <Row label={`Speed ${shared.speed.toFixed(2)}`}>
          <input type="range" min={0} max={3} step={0.05} value={shared.speed} onChange={(e) => setShared((s) => ({ ...s, speed: +e.target.value }))} />
        </Row>
        <Row label={`Columns ${shared.cols || "auto"}`}>
          <input data-testid="cols" type="range" min={0} max={220} step={10} value={shared.cols} onChange={(e) => setShared((s) => ({ ...s, cols: +e.target.value < 40 ? 0 : +e.target.value }))} />
        </Row>
        <div className="flex gap-2 text-[13px]">
          <label className="flex items-center gap-0.5"><input type="checkbox" checked={shared.paused} onChange={(e) => setShared((s) => ({ ...s, paused: e.target.checked }))} /> Paused</label>
          <label className="flex items-center gap-0.5"><input type="checkbox" checked={shared.interactive} onChange={(e) => setShared((s) => ({ ...s, interactive: e.target.checked }))} /> Interactive</label>
        </div>

        <h2 className="mt-1 border-t border-(--line) pt-2 text-[15px]">{piece.meta.name} props</h2>
        {(CONTROLS[slug] ?? []).map((c) => {
          const v = value(c.key);
          if (c.kind === "range") return (
            <Row key={c.key} label={`${c.label} ${v ?? "(off)"}`}>
              <span className="flex items-center gap-1">
                {c.optional && <input type="checkbox" aria-label={`Use ${c.label}`} checked={v !== undefined} onChange={(e) => set(c.key, e.target.checked ? c.min : undefined)} />}
                <input data-control={c.key} className="flex-1" type="range" min={c.min} max={c.max} step={c.step} value={v ?? c.min} disabled={c.optional && v === undefined} onChange={(e) => set(c.key, +e.target.value)} />
              </span>
            </Row>
          );
          if (c.kind === "text") return <Row key={c.key} label={c.label}><input data-control={c.key} className={field} value={v ?? ""} onChange={(e) => set(c.key, e.target.value)} /></Row>;
          if (c.kind === "colour") return <Row key={c.key} label={c.label}><input data-control={c.key} type="color" value={v ?? "#000000"} onChange={(e) => set(c.key, e.target.value)} /></Row>;
          if (c.kind === "select") return (
            <Row key={c.key} label={c.label}>
              <select data-control={c.key} className={field} value={v ?? ""} onChange={(e) => set(c.key, e.target.value)}>
                {c.options.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </Row>
          );
          if (c.kind === "labels") return (
            <Row key={c.key} label={c.label}>
              <textarea data-control={c.key} rows={3} className={field}
                defaultValue={((v ?? []) as { x: number; y: number; text: string }[]).map((l) => `${l.x}, ${l.y}, ${l.text.replace("\n", " / ")}`).join("\n")}
                onChange={(e) => set(c.key, e.target.value.split("\n").filter(Boolean).map((line) => {
                  const [x, y, ...rest] = line.split(","); return { x: +x, y: +y, text: rest.join(",").trim().replace(" / ", "\n") };
                }))} />
            </Row>
          );
          if (c.kind === "media") return (
            <Row key={c.key} label={c.label}>
              <input data-control={c.key} type="file" accept="image/*,video/*" className="text-[12px]" onChange={(e) => {
                const f = e.target.files?.[0]; if (f) set(c.key, f);
              }} />
            </Row>
          );
          return (
            <label key={c.key} className="flex items-center gap-0.5 text-[13px]">
              <input data-control={c.key} type="checkbox" checked={v ?? false} onChange={(e) => set(c.key, e.target.checked)} /> {c.label}
            </label>
          );
        })}
        <button className="mt-1 border border-(--line) px-1 py-0.5 text-[13px] hover:border-(--ink-2)" onClick={() => setRun((n) => n + 1)}>Replay from the start</button>
        <button className="border border-(--line) px-1 py-0.5 text-[13px] hover:border-(--ink-2)" onClick={() => { setOwn({}); setShared((s) => ({ ...s, preset: "", palette: "", useColour: false, speed: 1, paused: false, interactive: true, cols: 0 })); }}>Reset props</button>
      </aside>
    </div>
  );
}
