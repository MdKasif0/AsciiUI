"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CONTROLS, type Control } from "@/animations/controls";
import { lazyPiece, posterSet, posterSrc, STYLE_LABELS, STYLE_NAMES, type PieceMeta } from "@/animations/catalog";
import { PALETTES, PRESETS, type PaletteName, type PresetName, type StyleName } from "@/animations/runtime/ascii-stage";
import Link from "next/link";
import { CopyButton } from "@/components/CopyButton";
import { track } from "@/lib/analytics";
import { buttonClasses, segment } from "@/components/ui/Button";
import { CHILDREN, buildAnimationPrompt, usage, type PromptFile } from "@/lib/animation-prompt";
import { PACKAGE_MANAGERS, installCommand, registryName, scriptTag, type PackageManager } from "@/lib/install";
import { cn } from "@/lib/cn";
import { posterAlt } from "@/lib/seo";
import { BackgroundSwitch, stageStyle, type StageBg } from "@/components/StageBackground";
import { DropZone, type Picked, type Sample } from "@/components/tools/DropZone";
import { stageOf } from "@/animations/runtime/core";

const PRESET_NAMES = Object.keys(PRESETS) as PresetName[];
const PALETTE_NAMES = (Object.keys(PALETTES) as PaletteName[]).filter((p) => p !== "source");
const FONTS: [string, string][] = [["", "JetBrains Mono"], ["ui-monospace, monospace", "System mono"], ["Menlo, monospace", "Menlo"], ["'Courier New', monospace", "Courier New"]];
/** What a piece that wraps your content gets between its tags in the usage. */
const SCRUB_MAX = 30;
type Tab = "install" | "html" | "prompt" | "code" | "usage";
const TABS: [Tab, string][] = [["install", "Install"], ["html", "HTML"], ["prompt", "Prompt"], ["code", "Code"], ["usage", "Usage"]];
type VideoFormat = { type: string; ext: string; label: string };
/** WebM where the browser records it (Chrome, Firefox), else MP4 (Safari), else none. */
function videoFormat(): VideoFormat | null {
  if (typeof MediaRecorder === "undefined" || typeof HTMLCanvasElement.prototype.captureStream !== "function") return null;
  const ok = (t: string) => MediaRecorder.isTypeSupported?.(t) ?? false;
  if (ok("video/webm;codecs=vp9")) return { type: "video/webm;codecs=vp9", ext: "webm", label: "WebM" };
  if (ok("video/webm")) return { type: "video/webm", ext: "webm", label: "WebM" };
  if (ok("video/mp4")) return { type: "video/mp4", ext: "mp4", label: "MP4" };
  return null;
}
const clock = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;
const quiet = (on = false, extra?: string) => buttonClasses({ variant: "quiet", active: on, className: extra });
const input = "h-[32px] w-full rounded-sm border border-line bg-stage px-1 text-[14px] text-ink outline-none focus-visible:border-ink";

function Row({ label, value, children }: { label: string; value?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-[6px]">
      <div className="flex items-baseline justify-between gap-1 text-[13px]"><span className="text-ink-2">{label}</span>{value && <span className="tabular-nums text-ink">{value}</span>}</div>
      {children}
    </div>
  );
}

/** convert: the Image to ASCII tool. The piece (ASCII video) shows the visitor's own file, dropped or pasted, or a sample. */
export function Studio({ entry, component, files, convert }: { entry: { meta: PieceMeta; defaults: Record<string, unknown> }; component: string; files: PromptFile[]; convert?: { samples: Sample[] } }) {
  // The piece's code loads with next/dynamic: the page ships without it, and the poster shows until it draws.
  const piece = useMemo(() => lazyPiece(entry), [entry]), slug = entry.meta.slug;
  // A piece with no runtime file is drawn in the DOM: no glyph style, no canvas to export.
  const { meta } = piece, dom = files.length === 1;
  // Only what the visitor changed: the usage and the prompt carry exactly these.
  // The converter starts on its first sample, with the demo clip's labels and timer off.
  const [settings, setSettings] = useState<Record<string, unknown>>(() => (convert ? { src: convert.samples[0].src, alt: convert.samples[0].alt, labels: [], timer: false } : {}));
  const [picked, setPicked] = useState<Picked | null>(null);
  const [media, setMedia] = useState<Record<string, File>>({});
  const [paused, setPaused] = useState(false), [seek, setSeek] = useState<number | undefined>(undefined), [compare, setCompare] = useState(false);
  const [tab, setTab] = useState<Tab>("install"), [file, setFile] = useState(files.length - 1), [pm, setPm] = useState<PackageManager>("npm");
  const [reduced, setReduced] = useState(false), [sheet, setSheet] = useState(false), [full, setFull] = useState(false), [rec, setRec] = useState<"idle" | "rec" | "none">("idle"), [format, setFormat] = useState<VideoFormat | null>(null);
  const [bg, setBgState] = useState<StageBg>("black"), light = bg !== "black";
  const stage = useRef<HTMLDivElement>(null), clockEl = useRef<HTMLSpanElement>(null), scrub = useRef<HTMLInputElement>(null), dragging = useRef(false);

  // A style picked in the grid comes along in ?s=.
  useEffect(() => {
    const s = new URLSearchParams(location.search).get("s");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the URL is only known in the browser
    if (s && STYLE_NAMES.includes(s as StyleName) && !dom) setSettings((o) => ({ ...o, asciiStyle: s }));
    setReduced(matchMedia("(prefers-reduced-motion: reduce)").matches);
    const f = videoFormat();
    setFormat(f);
    if (!f) setRec("none");
    const onFull = () => setFull(document.fullscreenElement === stage.current);
    document.addEventListener("fullscreenchange", onFull);
    return () => document.removeEventListener("fullscreenchange", onFull);
  }, [dom]);

  // The converter's first sample: its size sets the stage's shape.
  useEffect(() => {
    const first = convert?.samples[0];
    if (!first) return;
    const img = new Image();
    img.onload = () => setPicked((p) => p ?? { kind: "image", name: first.src.split("/").pop()!, width: img.naturalWidth, height: img.naturalHeight, src: first.src });
    img.src = first.src;
  }, [convert]);

  const defaults = useMemo(() => ({ ...piece.defaults, preset: meta.defaultPreset, speed: 1 }), [piece, meta.defaultPreset]);
  const preset = (settings.preset as PresetName | undefined) ?? meta.defaultPreset;
  const look = PRESETS[preset].props as Record<string, unknown>;
  // The piece's own colours (its colour props) show only when the palette keeps the field's colours.
  const own = (settings.palette ?? look.palette) === "source" && settings.color === undefined;
  const value = (k: string): unknown => (k in settings ? settings[k] : k in piece.preview ? piece.preview[k] : k in piece.defaults ? piece.defaults[k] : look[k]);
  // A setting back at what the page started with (its demo's value, else the default) is no setting at all.
  const start = (k: string): unknown => (k in piece.preview ? piece.preview[k] : (defaults as Record<string, unknown>)[k]);
  const set = (k: string, v: unknown) => setSettings((o) => { const n = { ...o }; if (v === undefined || JSON.stringify(v) === JSON.stringify(start(k))) delete n[k]; else n[k] = v; return n; });

  // A light stage stands in for the visitor's own page: the piece goes transparent on it, and the usage says so.
  const setBg = (b: StageBg) => { setBgState(b); set("transparent", b === "black" ? undefined : true); };

  const onTime = (t: number) => {
    if (clockEl.current) clockEl.current.textContent = clock(t);
    if (scrub.current && !dragging.current) scrub.current.value = String(Math.min(SCRUB_MAX, t));
  };
  const props = { ...piece.defaults, ...piece.preview, ...settings, ...media, paused, seek, onTime };
  const Piece = piece.Component;
  // Preset tiles are small pictures: they get the piece alone, without a headline inside.
  const tilePreview = { ...Object.fromEntries(Object.entries(piece.preview).filter(([k]) => k !== "children")), ...("playable" in piece.defaults ? { playable: false } : {}) };
  // The converter's stage takes the shape of the picture (within 9:16 and 21:9), so all of it shows.
  const aspect = convert && picked ? `${Math.round(Math.min(21 / 9, Math.max(9 / 16, picked.width / picked.height)) * 1000)} / 1000` : meta.aspect === "auto" ? "16 / 9" : meta.aspect;
  // A tall piece (4:5) is kept within the window: its width follows from 78% of the height.
  const ratio = aspect.split("/").map(Number).reduce((w, h) => w / h);
  const children = CHILDREN[slug];
  const ownFile = convert && media.src ? media.src.name : "";
  const prompt = useMemo(() => buildAnimationPrompt({ slug, name: meta.name, job: meta.job, component, files, settings, defaults, children })
    + (ownFile ? `\nMy media file is ${ownFile}. I'll put it in my site's public folder, so src="/${ownFile}". If it goes somewhere else, change src to match.\n` : ""), [slug, meta, component, files, settings, defaults, children, ownFile]);
  const snippet = useMemo(() => usage({ slug, component, settings, defaults, children }), [slug, component, settings, defaults, children]);
  const install = installCommand(registryName("animation", slug), pm);
  const html = useMemo(() => scriptTag(slug, settings, defaults, children), [slug, settings, defaults, children]);

  const canvas = () => [...(stage.current?.querySelectorAll("canvas") ?? [])].pop();
  const save = (blob: Blob, name: string) => { const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  const base = convert ? `ascii-${(picked?.name ?? "art").replace(/\.[^.]+$/, "")}` : slug;
  // Events carry the slug; Scramble reveal is also a component, so the piece sends its registry name (scripts/stats.ts).
  const eventSlug = registryName("animation", slug);
  const png = () => canvas()?.toBlob((b) => { if (!b) return; save(b, `${base}.png`); track("export_png", eventSlug); }, "image/png");
  // A dropped file plays under its own name; a sample keeps its address on this site.
  const pick = (p: Picked) => {
    setPicked(p); setPaused(false); setSeek(undefined);
    setMedia(p.file ? { src: p.file } : {});
    const sample = convert?.samples.find((x) => x.src === p.src);
    setSettings((o) => ({ ...o, src: p.file ? `/${p.name}` : p.src, alt: sample?.alt ?? (p.kind === "video" ? "Your video, drawn in text characters" : "Your image, drawn in text characters") }));
  };
  const record = () => {
    const c = canvas();
    if (!c || rec !== "idle" || !format) return;
    const r = new MediaRecorder(c.captureStream(60), { mimeType: format.type, videoBitsPerSecond: 8e6 }), parts: Blob[] = [];
    r.ondataavailable = (e) => e.data.size && parts.push(e.data);
    r.onstop = () => { setRec("idle"); save(new Blob(parts, { type: format.type.split(";")[0] }), `${base}.${format.ext}`); track("export_webm", eventSlug); };
    // The stage only draws while it is on screen, so bring it into view first.
    stage.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
    setPaused(false); setSeek(undefined); setRec("rec"); r.start(); setTimeout(() => r.stop(), 6000);
  };

  const control = (c: Control) => {
    const v = value(c.key), id = `ctl-${c.key}`;
    if (c.kind === "range") {
      const off = c.optional && v === undefined;
      return (
        <Row key={c.key} label={c.label} value={off ? "Played" : String(v)}>
          {c.optional && <label className="flex items-center gap-1 text-[13px] text-ink-2"><input type="checkbox" checked={!off} onChange={(e) => set(c.key, e.target.checked ? c.min : undefined)} /> Set it yourself</label>}
          {!off && <input id={id} data-control={c.key} type="range" min={c.min} max={c.max} step={c.step} value={Number(v ?? c.min)} onChange={(e) => set(c.key, Number(e.target.value))} aria-label={c.label} />}
        </Row>
      );
    }
    if (c.kind === "toggle") return <label key={c.key} className="flex items-center justify-between gap-1 text-[13px]"><span className="text-ink-2">{c.label}</span><input data-control={c.key} type="checkbox" checked={!!v} onChange={(e) => set(c.key, e.target.checked)} /></label>;
    if (c.kind === "select") return <Row key={c.key} label={c.label}><select data-control={c.key} aria-label={c.label} className={input} value={String(v)} onChange={(e) => set(c.key, e.target.value)}>{c.options.map((o) => <option key={o}>{o}</option>)}</select></Row>;
    if (c.kind === "colour") return (
      <Row key={c.key} label={c.label} value={String(v ?? "")}>
        <input data-control={c.key} aria-label={c.label} aria-describedby={own ? undefined : "colour-note"} type="color" className="h-[32px] w-full overflow-hidden rounded-sm border border-line bg-stage" value={String(v ?? "#ffffff")} onChange={(e) => set(c.key, e.target.value.toUpperCase())} />
      </Row>
    );
    if (c.kind === "text") return <Row key={c.key} label={c.label}><input data-control={c.key} aria-label={c.label} className={input} value={String(v ?? "")} onChange={(e) => set(c.key, e.target.value)} /></Row>;
    if (c.kind === "media" && convert) return null; // the drop zone above the stage takes the file
    if (c.kind === "media") {
      const take = (f?: File) => { if (!f) return; setMedia((m) => ({ ...m, [c.key]: f })); set(c.key, `/media/${f.name}`); track("convert_used", eventSlug); };
      return (
        <Row key={c.key} label={c.label} value={media[c.key]?.name}>
          <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); take(e.dataTransfer.files[0]); }}
            className="flex min-h-[64px] cursor-pointer items-center justify-center rounded-md border border-dashed border-line px-1 text-center text-[13px] text-ink-2 hover:border-ink-2">
            Drop an image or video, or choose one. It stays in this browser.
            <input type="file" accept="image/*,video/*" className="sr-only" onChange={(e) => take(e.target.files?.[0])} />
          </label>
        </Row>
      );
    }
    return null;
  };

  const colourMode = settings.color !== undefined ? "one" : String(settings.palette ?? "");
  const panel = (
    <div className="flex flex-col gap-3 p-2">
      {!dom && (
        <>
          <Row label="Style">
            <div role="group" aria-label="Style" className="grid grid-cols-3 gap-[6px]">
              {STYLE_NAMES.map((s) => {
                const on = (settings.asciiStyle ?? (preset === meta.defaultPreset ? meta.style : undefined) ?? (typeof look.style === "string" ? look.style : (look.style as { style?: string } | undefined)?.style)) === s;
                return <button key={s} type="button" aria-pressed={on} onClick={() => set("asciiStyle", s)} className={quiet(on, "w-full px-[6px] text-[13px]")}>{STYLE_LABELS[s]}</button>;
              })}
            </div>
          </Row>
          <Row label="Font"><select aria-label="Glyph font" className={input} value={String(settings.glyphFont ?? "")} onChange={(e) => set("glyphFont", e.target.value || undefined)}>{FONTS.map(([v, l]) => <option key={l} value={v}>{l}</option>)}</select></Row>
          <Row label="Detail" value={settings.cols ? `${settings.cols} columns` : "Fits the width"}>
            <label className="flex items-center gap-1 text-[13px] text-ink-2"><input type="checkbox" checked={!settings.cols} onChange={(e) => set("cols", e.target.checked ? undefined : 120)} /> Fit the width</label>
            {!!settings.cols && <input type="range" aria-label="Columns" min={40} max={240} step={4} value={Number(settings.cols)} onChange={(e) => set("cols", Number(e.target.value))} />}
          </Row>
          <Row label="Letter spacing" value={`${Number(settings.letterSpacing ?? 0)} px`}><input type="range" aria-label="Letter spacing" min={0} max={4} step={0.5} value={Number(settings.letterSpacing ?? 0)} onChange={(e) => set("letterSpacing", Number(e.target.value) || undefined)} /></Row>
          <Row label="Palette or colour">
            <select aria-label="Palette" className={input} value={colourMode} onChange={(e) => { const m = e.target.value; setSettings((o) => { const n = { ...o }; delete n.palette; delete n.color; if (m === "one") n.color = "#FFB547"; else if (m) n.palette = m; return n; }); }}>
              <option value="">The preset&apos;s</option>
              {PALETTE_NAMES.map((p) => <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</option>)}
              <option value="one">One colour</option>
            </select>
            {colourMode === "one" && <input type="color" aria-label="Colour" className="h-[32px] w-full overflow-hidden rounded-sm border border-line bg-stage" value={String(settings.color)} onChange={(e) => set("color", e.target.value.toUpperCase())} />}
          </Row>
          <label className="flex items-center justify-between gap-1 text-[13px]"><span className="text-ink-2">Transparent background</span><input data-control="transparent" type="checkbox" checked={!!settings.transparent || preset === "printedPage"} disabled={preset === "printedPage"} onChange={(e) => set("transparent", e.target.checked || undefined)} /></label>
          {(["glow", "scanlines", "grain"] as const).map((k) => (
            <Row key={k} label={k[0].toUpperCase() + k.slice(1)} value={Number(value(k) ?? 0).toFixed(2)}>
              <input type="range" aria-label={k} aria-describedby={light ? "paper-note" : undefined} min={0} max={1} step={0.05} value={Number(value(k) ?? 0)} onChange={(e) => set(k, Number(e.target.value))} />
            </Row>
          ))}
          {light && <p id="paper-note" className="text-[13px] leading-snug text-ink-2">On a light page glow, scanlines and grain turn themselves off, and light glyphs turn to dark ink of the same contrast.</p>}
        </>
      )}
      <Row label="Speed" value={`${Number(value("speed") ?? 1).toFixed(2)}×`}><input type="range" aria-label="Speed" min={0.25} max={2} step={0.05} value={Number(value("speed") ?? 1)} onChange={(e) => set("speed", Number(e.target.value))} /></Row>
      {(CONTROLS[slug] ?? []).length > 0 && <div className="border-t border-line pt-2 text-[15px] text-ink">{meta.name}</div>}
      {!own && (CONTROLS[slug] ?? []).some((c) => c.kind === "colour") && (
        <p id="colour-note" className="text-[13px] leading-snug text-ink-2">This palette sets the colours, so the colour settings below don&apos;t show. Pick a preset that keeps the piece&apos;s own colours, such as Signal or True colour.</p>
      )}
      {(CONTROLS[slug] ?? []).map(control)}
      {Object.keys(settings).length > 0 && <button type="button" className={quiet(false, "self-start")} onClick={() => { setSettings({}); setMedia({}); }}>Reset to defaults</button>}
    </div>
  );

  // On a light stage only the piece's own look has a poster.
  const poster = dom || convert || (light && (settings.asciiStyle || preset !== meta.defaultPreset)) ? "" : posterSrc(slug, light ? "" : (settings.asciiStyle as string | undefined) ?? "", light);
  const view = (extra: Record<string, unknown>, label?: string) => (
    <div className="relative mx-auto min-w-0 flex-1" style={{ aspectRatio: full ? undefined : aspect, height: full ? "100%" : undefined, maxWidth: full ? undefined : `calc(78svh * ${ratio})` }}>
      {/* The poster holds the place until the piece's code has loaded. Then it goes: on a light stage it would show through. A real picture, with words, so image search finds it. */}
      <div className="absolute inset-0 has-[canvas]:[&>img]:hidden" style={dom ? { display: "grid", alignContent: "center" } : undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element -- static export: posters are plain WebP files */}
        {poster && <img src={poster} srcSet={posterSet(slug, { style: settings.asciiStyle as string | undefined, light, portrait: ratio < 1 })} sizes="(min-width: 1024px) 840px, 100vw" alt={posterAlt(meta)} fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />}
        <Piece {...props} {...extra} className={dom ? undefined : "h-full w-full"} />
      </div>
      {label && <span className="absolute top-1 left-1 rounded-xs border border-line bg-stage/80 px-[6px] text-[12px] text-ink-2">{label}</span>}
    </div>
  );

  return (
    <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
      <div className="min-w-0">
        {convert && <DropZone samples={convert.samples} current={String(settings.src ?? "")} onPick={pick} />}
        {/* The play bar below has the Pause button, so the stage's own is hidden; under reduced motion it stays, as the stage's Play. */}
        <div ref={stage} style={stageStyle(bg)} className={cn(!reduced && "piece-card-live", "flex overflow-hidden rounded-lg border border-line", !light && "bg-stage", full && "h-full items-center")}>
          {compare && !dom ? <>{view({ preset: "mono", asciiStyle: undefined, palette: undefined, color: undefined }, "Mono")}{view({}, PRESETS[preset].name)}</> : view({})}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-1">
          <button type="button" className={quiet(false)} onClick={() => { setPaused((v) => !v); setSeek(undefined); }}>{paused ? "Play" : "Pause"}</button>
          <input ref={scrub} type="range" aria-label="Time" min={0} max={SCRUB_MAX} step={0.05} defaultValue={0} className="min-w-[120px] flex-1"
            onPointerDown={() => (dragging.current = true)} onPointerUp={() => (dragging.current = false)}
            onChange={(e) => { setPaused(true); setSeek(Number(e.target.value)); }} />
          <span ref={clockEl} className="w-[56px] font-mono text-[13px] tabular-nums text-ink-2">0:00.0</span>
          {!dom && <button type="button" aria-pressed={compare} className={quiet(compare)} onClick={() => setCompare((v) => !v)}>Compare</button>}
          <button type="button" className={quiet(false)} onClick={() => stage.current?.requestFullscreen?.()}>Fullscreen</button>
          <BackgroundSwitch value={bg} onChange={setBg} />
        </div>
        {!dom && (
          <div className="mt-3">
            <h2 className="text-[15px] text-ink">Presets</h2>
            <div className="mt-1 grid grid-cols-2 gap-1 sm:grid-cols-5">
              {PRESET_NAMES.map((n) => <PresetTile key={n} name={n} on={n === preset} aspect={aspect} onPick={() => { if (n === "printedPage" && !light) setBg("white"); setSettings((o) => { const x = { ...o }; for (const k of ["asciiStyle", "palette", "color", "glow", "scanlines", "grain"]) delete x[k]; if (n === meta.defaultPreset) delete x.preset; else x.preset = n; return x; }); }}>
                <Piece {...piece.defaults} {...tilePreview} {...(convert ? { src: settings.src, alt: settings.alt, labels: [], timer: false } : {})} {...media} preset={n} paused interactive={false} className="h-full w-full" />
              </PresetTile>)}
            </div>
          </div>
        )}
        <div className="mt-3 overflow-hidden rounded-lg border border-line">
          <div className="flex flex-wrap items-center gap-1 border-b border-line bg-panel p-1">
            <div role="tablist" aria-label="Get it" className="contents">{TABS.map(([t, label]) => <button key={t} role="tab" aria-selected={tab === t} type="button" className={quiet(tab === t)} onClick={() => setTab(t)}>{label}</button>)}</div>
            {/* ml-auto: the copy button sits at the end, and on its own line when the tabs fill a phone's width */}
            <span className="ml-auto flex">
              {tab === "install" && <CopyButton variant="quiet" text={install} label="Copy command" announce="Install command copied" dialogTitle="Copy this command" event={{ name: "copy_install", slug: eventSlug }} />}
              {tab === "html" && <CopyButton variant="quiet" text={html} label="Copy HTML" announce="HTML copied" dialogTitle="Copy this HTML" event={{ name: "copy_html", slug: eventSlug }} />}
              {tab === "prompt" && <CopyButton variant="quiet-primary" text={prompt} label="Copy prompt" announce="Prompt copied" dialogTitle="Copy this prompt" event={{ name: "copy_prompt", slug: eventSlug }} />}
              {tab === "code" && <CopyButton variant="quiet" text={files[file].source} label={`Copy ${files[file].path.split("/").pop()}`} announce="File copied" dialogTitle="Copy this file" />}
              {tab === "usage" && <CopyButton variant="quiet" text={snippet} label="Copy usage" announce="Usage copied" dialogTitle="Copy this usage" />}
            </span>
          </div>
          {tab === "install" && (
            <div className="flex flex-wrap items-center justify-between gap-1 border-b border-line px-2 py-1">
              <p className="text-[13px] text-ink-2">Adds the piece and its runtime to your components folder with the shadcn CLI. Your settings are in Usage.</p>
              <div role="group" aria-label="Package manager" className="flex">
                {PACKAGE_MANAGERS.map((p) => <button key={p.id} type="button" aria-pressed={pm === p.id} className={quiet(pm === p.id, `${segment} h-[28px]`)} onClick={() => setPm(p.id)}>{p.id}</button>)}
              </div>
            </div>
          )}
          {tab === "html" && (
            <p className="border-b border-line px-2 py-1 text-[13px] text-ink-2">
              For any website, with no build step: paste it into an embed or custom HTML block. Your settings are in it. <Link href="/install/" className="text-ink underline underline-offset-2">Webflow, Framer and WordPress</Link>
            </p>
          )}
          {tab === "code" && files.length > 1 && (
            <div className="flex gap-1 border-b border-line px-1 py-[6px]">{files.map((f, i) => <button key={f.path} type="button" aria-pressed={file === i} className={quiet(file === i, "h-[28px] font-mono text-[12px]")} onClick={() => setFile(i)}>{f.path.split("/").pop()}</button>)}</div>
          )}
          <pre tabIndex={0} className="max-h-[420px] overflow-auto bg-stage p-2 font-mono text-[12px] leading-[1.55] whitespace-pre text-ink [font-variant-ligatures:none]">
            {tab === "install" ? install : tab === "html" ? html : tab === "prompt" ? prompt : tab === "code" ? files[file].source : snippet}
          </pre>
          {convert ? (
            <p className="border-t border-line px-2 py-1 text-[13px] text-ink-2">
              {ownFile ? <>Your file stays on this device. To use it on your site, put {ownFile} in your site&apos;s public folder: src=&quot;/{ownFile}&quot; points at it.</> : <>This is a sample. For your own file, put it in your site&apos;s public folder and set src to its name, such as src=&quot;/my-photo.jpg&quot;.</>}
              {" "}The piece fills a 16:9 box; to keep your file&apos;s shape, give it a className with its aspect ratio.
            </p>
          ) : (tab === "usage" || tab === "html") && Object.keys(media).length > 0 && <p className="border-t border-line px-2 py-1 text-[13px] text-ink-2">Your file stays in this browser. Put it in your site&apos;s public/media folder, or point src at its address.</p>}
        </div>
        {!dom && (
          <div className="mt-2 flex flex-wrap items-center gap-1">
            <button type="button" className={quiet(false)} onClick={png}>Save frame (PNG)</button>
            {convert && picked?.kind !== "video" && <CopyButton variant="quiet" getText={() => { const c = canvas(); return (c && stageOf(c)?.text()) ?? ""; }} label="Copy as text" announce="The art is copied as text" dialogTitle="Your art as text" />}
            {rec !== "none" && <button type="button" className={quiet(rec === "rec")} disabled={rec !== "idle"} onClick={record}>{rec === "rec" ? "Recording 6 s…" : `Record 6 s video (${format?.label ?? "WebM"})`}</button>}
            <span className="text-[13px] text-ink-2">{rec === "none" ? "This browser can't record video from a canvas, so only the PNG is offered. Both capture the stage only, not the labels." : "Both capture the stage only, not the labels."}</span>
          </div>
        )}
      </div>
      {/* On wide screens the panel sits on the right; on phones it is a sheet along the bottom. */}
      <aside aria-label="Settings" className={cn("rounded-lg border border-line bg-panel max-lg:rounded-b-none max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-30 max-lg:border-x-0 max-lg:border-b-0 lg:sticky lg:top-10", sheet ? "max-lg:max-h-[50svh] max-lg:overflow-y-auto" : "")}>
        <button type="button" aria-expanded={sheet} onClick={() => setSheet((v) => !v)} className="flex h-[48px] w-full items-center justify-between px-2 text-[15px] lg:hidden">
          Settings <span aria-hidden className="text-ink-2">{sheet ? "Close" : "Open"}</span>
        </button>
        <div className={cn(!sheet && "max-lg:hidden", "lg:max-h-[calc(100svh-104px)] lg:overflow-y-auto")}>{panel}</div>
      </aside>
      <div aria-hidden className="h-[56px] lg:hidden" />
    </div>
  );
}

/** One preset, drawn once (paused at the piece's poster time) and only when scrolled near. */
function PresetTile({ name, on, aspect, onPick, children }: { name: PresetName; on: boolean; aspect: string; onPick: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), [near, setNear] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "200px" });
    if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={box} className={cn("group relative flex flex-col overflow-hidden rounded-md border text-left transition-colors duration-150 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink", on ? "border-ink" : "border-line hover:border-ink-2")}>
      {/* Printed page is made for light pages, so its tile shows it on white. */}
      <div inert className={cn("piece-card-live relative w-full overflow-hidden", name !== "printedPage" && "bg-stage")} style={{ aspectRatio: aspect, ...(name === "printedPage" ? stageStyle("white") : {}) }}>{near && children}</div>
      {/* The button's hit area covers the whole tile; the piece stays outside it, because a piece can have buttons of its own. */}
      <button type="button" aria-pressed={on} onClick={onPick} className={cn("px-1 py-[6px] text-left text-[13px] outline-none after:absolute after:inset-0", on ? "bg-accent text-stage" : "text-ink")}>{PRESETS[name].name}</button>
    </div>
  );
}
