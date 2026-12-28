"use client";

import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import { CopyButton } from "@/components/CopyButton";
import { buttonClasses } from "@/components/ui/Button";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/cn";
import { download } from "@/tools/export";
import { resolveFamily } from "@/tools/typeface";
import { createPainter } from "@/tools/video/painter";
import { DOWNLOAD_MB, LOOKS, type Converted, type Look } from "@/tools/video/python";
import { createSession, videoFormat, type Phase, type Session, type Settings } from "@/tools/video/session";
import { Colour, Field, Range, Switch } from "./controls";
import { inspect, LIMITS } from "./DropZone";

// Video to ASCII: a window playing the clip in characters, the six looks under it drawn from the frame on screen, then
// the settings beside everything the result can be saved as. Python does the converting (src/tools/video/).

export type Clip = { name: string; label: string; src: string; picture: string; alt: string };
type Ink = { mode: "original" | "one" | "blend"; one: string; dark: string; bright: string };

const START = { columns: 200, look: "sharp" as Look, contrast: 1, brightness: 1.15, detail: 0.6, tint: 0.5, page: "black" as "black" | "white", ink: { mode: "original", one: "#f6c21c", dark: "#3a1c71", bright: "#ffaf7b" } as Ink };
type Chosen = typeof START;
const PAIRS: [string, string, string][] = [["Dusk", "#3a1c71", "#ffaf7b"], ["Lagoon", "#0b3b5c", "#7ef0d4"], ["Phosphor", "#04300f", "#7dff8a"], ["Ember", "#4a0d0d", "#ffd15c"]];

const colourOf = ({ mode, one, dark, bright }: Ink) => (mode === "original" ? "original" : mode === "one" ? one : `${dark},${bright}`);
const settingsOf = (c: Chosen): Settings => ({ columns: c.columns, look: c.look, contrast: c.contrast, brightness: c.brightness, detail: c.detail, tint: c.tint, colour: colourOf(c.ink), invert: c.page === "white", paper: c.page === "white" ? "#ffffff" : "#000000" });
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const quiet = buttonClasses({ variant: "quiet", className: "h-[40px]" });

/** The same settings for ascii_video.py, saying only what differs from its own defaults. */
function command(file: string, c: Chosen) {
  const s = settingsOf(c), out = [`python ascii_video.py ${/^[\w.-]+$/.test(file) ? file : "clip.mp4"}`];
  if (s.look !== "sharp") out.push(`--look ${s.look}`);
  if (s.colour !== "original") out.push(`--colour "${s.colour}"`);
  if (s.contrast !== 1) out.push(`--contrast ${s.contrast}`);
  if (s.brightness !== 1) out.push(`--brightness ${s.brightness}`);
  if (s.detail !== 0.6) out.push(`--detail ${s.detail}`);
  if (s.invert) out.push("--invert");
  return out.join(" ");
}

const Icon = ({ d, fill }: { d: string; fill?: boolean }) => <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[20px]" fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;

export function VideoTool({ clips }: { clips: Clip[] }) {
  const [chosen, setChosen] = useState(START), set = (c: Partial<Chosen>) => setChosen((was) => ({ ...was, ...c }));
  const [source, setSource] = useState<{ src: string; name: string; alt: string; own: boolean }>({ ...clips[0], name: `${clips[0].name}.mp4`, own: false });
  const [phase, setPhase] = useState<Phase>("starting"), [note, setNote] = useState("Starting Python"), [seen, setSeen] = useState(false);
  const [size, setSize] = useState({ columns: 0, rows: 0, ms: 0 }), [looks, setLooks] = useState<(Converted & { look: Look })[]>([]);
  const [playing, setPlaying] = useState(false), [time, setTime] = useState(0), [length, setLength] = useState(0), [ratio, setRatio] = useState(16 / 9), [muted, setMuted] = useState(true);
  const [compare, setCompare] = useState(false), [at, setAt] = useState(50), [over, setOver] = useState(false), [error, setError] = useState(""), [opening, setOpening] = useState(false);
  const [job, setJob] = useState<{ kind: "video" | "page"; done: number } | null>(null), stop = useRef<AbortController | null>(null);
  const [format, setFormat] = useState<ReturnType<typeof videoFormat>>(null), [family, setFamily] = useState("");
  const video = useRef<HTMLVideoElement>(null), canvas = useRef<HTMLCanvasElement>(null), stage = useRef<HTMLDivElement>(null), session = useRef<Session | null>(null), rate = useRef(0), held = useRef(false);

  const measure = (v: HTMLVideoElement) => {
    const r = v.videoWidth / v.videoHeight;
    setRatio(r); setLength(Number.isFinite(v.duration) ? v.duration : 0);
    // A tall clip has many rows for its width.
    if (r < 1) setChosen((c) => (c.columns > 100 ? { ...c, columns: 100 } : c));
  };
  const first = useRef(settingsOf(START));
  useEffect(() => { first.current = settingsOf(chosen); session.current?.set(first.current); }, [chosen]);

  useEffect(() => {
    let live = true;
    if (video.current!.readyState >= 1) measure(video.current!); // it loaded before this script did
    const mono = resolveFamily("var(--font-jetbrains-mono)");
    void document.fonts.load(`500 20px ${mono}`).catch(() => {}).then(() => {
      if (!live) return;
      setFamily(mono);
      setFormat(videoFormat());
      // A phone's screen has room for fewer characters.
      if (innerWidth < 640) { setChosen((c) => ({ ...c, columns: 88 })); first.current = { ...first.current, columns: 88 }; }
      session.current = createSession(video.current!, canvas.current!, mono, first.current, {
        phase: (p, n) => { setPhase(p); setNote(n); },
        drawn: (f, ms) => {
          setSeen(true);
          rate.current += (ms - rate.current) * (rate.current ? 0.1 : 1);
          setSize((s) => { const next = { columns: f.columns, rows: f.rows, ms: Math.max(1, Math.round(rate.current)) }; return s.columns === next.columns && s.rows === next.rows && s.ms === next.ms ? s : next; });
        },
        looks: setLooks,
      });
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) void video.current!.play().catch(() => {});
    });
    // Out of sight, the clip waits.
    const io = new IntersectionObserver(([e]) => {
      const v = video.current;
      if (!v || stop.current) return;
      if (!e.isIntersecting && !v.paused) { held.current = true; v.pause(); }
      else if (e.isIntersecting && held.current) { held.current = false; void v.play().catch(() => {}); }
    });
    io.observe(stage.current!);
    return () => { live = false; io.disconnect(); stop.current?.abort(); session.current?.stop(); session.current = null; };
  }, []);

  const open = useCallback(async (file?: File | null) => {
    if (!file) return;
    setOpening(true); setError("");
    try {
      const p = await inspect(file);
      if (p.kind !== "video") throw new Error("That's a picture. This tool takes videos: MP4, MOV or WebM. For pictures there is Image to ASCII.");
      setSource((was) => { if (was.own) URL.revokeObjectURL(was.src); return { src: URL.createObjectURL(p.file!), name: file.name, alt: "Your video", own: true }; });
      track("convert_used", "video-to-ascii");
    } catch (e) { setError((e as Error).message); }
    setOpening(false);
  }, []);
  const drop = {
    onDragOver: (e: DragEvent) => { e.preventDefault(); setOver(true); },
    onDragLeave: () => setOver(false),
    onDrop: (e: DragEvent) => { e.preventDefault(); setOver(false); if (!job) void open(e.dataTransfer.files[0]); },
  };

  const save = async (kind: "video" | "page" | "png") => {
    const s = session.current, name = `${source.name.replace(/\.\w+$/, "")}-ascii`;
    if (!s) return;
    setError("");
    try {
      if (kind === "png") { download(await s.png(), `${name}.png`); track("tool_export", "video-to-ascii-png"); return; }
      stop.current = new AbortController();
      setJob({ kind, done: 0 });
      const progress = (done: number) => setJob({ kind, done });
      if (kind === "video") { const out = await s.record(progress, stop.current.signal); if (out) { download(out.blob, `${name}.${out.ext}`); track("tool_export", `video-to-ascii-${out.ext}`); } }
      else { const out = await s.page(source.name.replace(/\.\w+$/, ""), progress, stop.current.signal); if (out) { download(out, `${name}.html`); track("tool_export", "video-to-ascii-html"); } }
    } catch (e) { setError(`That could not be saved: ${(e as Error).message}`); }
    stop.current = null; setJob(null);
  };

  const ready = phase === "ready" && seen, off = !ready || !!job;
  const toggle = () => { const v = video.current!; held.current = false; if (v.paused) void v.play().catch(() => {}); else v.pause(); };
  const { ink } = chosen;

  return (
    <div className="mt-5 sm:mt-6">
      <div className="grid gap-1 sm:gap-2 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1.65fr)]">
        <label {...drop} className={cn("flex min-h-[112px] cursor-pointer flex-col items-start justify-center gap-[6px] rounded-lg border border-dashed px-3 py-2 transition-colors duration-150 focus-within:border-accent", over ? "border-accent bg-panel" : "border-ink-2/60 hover:border-ink", job && "pointer-events-none opacity-40")}>
          <span className="heading text-[30px] leading-[1] sm:text-[34px]">{opening ? "Opening…" : "Drop your video"}</span>
          <span className="text-[14px] leading-[1.6] text-ink-2">Or <span className="text-ink underline underline-offset-[3px]">choose a file</span>. MP4, MOV or WebM, up to {LIMITS.seconds} seconds and 1080p.</span>
          <input type="file" accept="video/mp4,video/quicktime,video/webm,video/*,.mov" className="sr-only" disabled={!!job} onChange={(e) => { void open(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        <ul aria-label="Sample clips" className="grid grid-cols-3 gap-1 sm:gap-2">
          {clips.map((c) => (
            <li key={c.src}>
              <button type="button" disabled={!!job} aria-pressed={source.src === c.src} onClick={() => { setError(""); setSource({ ...c, name: `${c.name}.mp4`, own: false }); }}
                className={cn("group relative block h-[88px] w-full overflow-hidden rounded-md outline-2 outline-offset-2 transition-colors duration-150 focus-visible:outline-ink disabled:opacity-40 sm:h-[112px]", source.src === c.src ? "outline-accent" : "outline-transparent")}>
                {/* eslint-disable-next-line @next/next/no-img-element -- static export: next/image has no optimiser here */}
                <img src={c.picture} alt="" className={cn("h-full w-full object-cover transition-opacity duration-150", source.src !== c.src && "opacity-65 group-hover:opacity-100")} />
                <span className="absolute bottom-[6px] left-[6px] rounded-sm bg-stage/80 px-1 text-[13px] leading-[24px] text-ink">{c.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <p role="alert" className="mt-1 text-[15px] leading-[1.6] text-ink empty:hidden">{error && `⚠ ${error}`}</p>

      <div ref={stage} {...drop} className={cn("mt-2 overflow-hidden rounded-xl border transition-colors duration-150", over ? "border-accent" : "border-line")}>
        <div className="flex h-6 items-center gap-2 border-b border-line px-2 text-[14px] text-ink-2">
          <p className="min-w-0 truncate font-medium text-ink">{source.name}</p>
          <p className="nums shrink-0 max-sm:hidden">{size.columns ? `${size.columns} × ${size.rows} characters` : ""}</p>
          <p role="status" className="nums ml-auto shrink-0">{phase === "starting" ? <><span aria-hidden="true" className="text-accent">● </span>{note}…</> : phase === "ready" && size.ms ? <span aria-hidden="true">Python, {size.ms} ms a frame</span> : ""}</p>
        </div>
        <div className="grid place-items-center" style={{ background: chosen.page === "white" ? "#fff" : "#000" }}>
          <div className="relative w-full" style={{ aspectRatio: ratio, maxWidth: `calc(78svh * ${ratio})` }}>
            <video
              ref={video} src={source.src} poster={source.own ? undefined : clips.find((c) => c.src === source.src)?.picture} muted={muted} loop playsInline preload="auto" aria-hidden="true" tabIndex={-1}
              onLoadedMetadata={(e) => measure(e.currentTarget)}
              onDurationChange={(e) => setLength(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
              onLoadedData={(e) => { if (!held.current && !matchMedia("(prefers-reduced-motion: reduce)").matches) void e.currentTarget.play().catch(() => {}); }}
              onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
              className="absolute inset-0 h-full w-full"
            />
            <canvas ref={canvas} role="img" aria-label={`${source.alt}, in text characters`} className={cn("absolute inset-0 h-full w-full transition-opacity duration-200", seen ? "opacity-100" : "opacity-0")} style={{ clipPath: compare ? `inset(0 0 0 ${at}%)` : undefined }} />
            {compare && (
              <>
                <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-[2px] -translate-x-1/2 bg-accent" style={{ left: `${at}%` }} />
                <input type="range" aria-label="Video on the left, characters on the right" min={0} max={100} step={0.5} value={at} onChange={(e) => setAt(Number(e.target.value))} className="absolute inset-0 h-full w-full cursor-ew-resize touch-pan-y opacity-0" />
              </>
            )}
            {!ready && (
              <div className="absolute inset-x-0 bottom-0 bg-stage/80 px-2 py-[12px] text-[14px] leading-[1.6] text-ink sm:px-3">
                {phase === "failed" ? <>Python did not start on this device: {note}. Reload the page to try again, or use <a href="/tools/image-to-ascii/" className="underline underline-offset-[3px]">Image to ASCII</a>, which takes short videos too.</> : <>{note}… It runs in this tab and is about {DOWNLOAD_MB} MB the first time.</>}
              </div>
            )}
            {job && (
              <div className="absolute inset-0 grid place-items-center bg-stage/80 p-2">
                <div className="w-full max-w-[420px] rounded-lg border border-line bg-stage p-3">
                  <p className="heading text-[32px] leading-[1]">{job.kind === "video" ? "Recording" : "Writing the page"} <span className="nums text-accent">{Math.round(job.done * 100)}%</span></p>
                  <div role="progressbar" aria-label="Progress" aria-valuenow={Math.round(job.done * 100)} aria-valuemin={0} aria-valuemax={100} className="mt-2 h-1 overflow-hidden rounded-xs bg-line"><div className="h-full bg-accent" style={{ width: `${job.done * 100}%` }} /></div>
                  <div className="mt-2 flex items-center justify-between gap-2 text-[14px] leading-[1.5] text-ink-2"><span>{job.kind === "video" ? "It plays through once. Keep this tab in front." : "Keep this tab open."}</span><button type="button" className={quiet} onClick={() => stop.current?.abort()}>Cancel</button></div>
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1 border-t border-line p-1 sm:gap-2">
          <button type="button" aria-label={playing ? "Pause" : "Play"} disabled={!!job} onClick={toggle} className={cn(quiet, "w-[48px] px-0")}>{playing ? <Icon fill d="M7 5h3v14H7zM14 5h3v14h-3z" /> : <Icon fill d="M8 5l11 7-11 7z" />}</button>
          <input type="range" aria-label="Position" aria-valuetext={`${clock(time)} of ${clock(length)}`} min={0} max={length || 1} step={0.01} value={Math.min(time, length || 1)} disabled={!!job || !length} onChange={(e) => { const t = Number(e.target.value); setTime(t); video.current!.currentTime = t; }} className="h-3 min-w-0 flex-1 accent-accent" />
          <span className="nums shrink-0 text-[14px] text-ink-2">{clock(time)} / {clock(length)}</span>
          {source.own && <button type="button" aria-label={muted ? "Turn the sound on" : "Turn the sound off"} onClick={() => setMuted(!muted)} className={cn(quiet, "w-[48px] px-0")}><Icon d={muted ? "M4 9.5v5h3.5L12 19V5L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5" : "M4 9.5v5h3.5L12 19V5L7.5 9.5zM15.5 9a4.5 4.5 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"} /></button>}
          <button type="button" aria-pressed={compare} disabled={off} onClick={() => setCompare(!compare)} className={buttonClasses({ variant: "quiet", active: compare, className: "h-[40px]" })}>Compare</button>
        </div>
      </div>

      <div role="group" aria-label="Look" className="mt-2 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-line bg-line lg:grid-cols-6">
        {(Object.keys(LOOKS) as Look[]).map((l) => (
          <button key={l} type="button" aria-pressed={l === chosen.look} disabled={!!job} onClick={() => set({ look: l })}
            className={cn("group flex min-w-0 flex-col text-left text-[14px] transition-colors duration-150 focus-visible:outline-offset-[-2px]", l === chosen.look ? "bg-accent font-medium text-stage" : "bg-stage text-ink-2 hover:text-ink")}>
            <Thumb frame={looks.find((x) => x.look === l)} family={family} ratio={ratio} tint={chosen.tint} paper={chosen.page === "white" ? "#ffffff" : "#000000"} />
            <span className="px-[12px] py-1">{LOOKS[l]}</span>
          </button>
        ))}
      </div>

      <div className="mt-2 grid grid-cols-[minmax(0,1fr)] gap-2 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section aria-labelledby="video-settings" className="min-w-0 rounded-xl border border-line p-2 sm:p-3">
          <div className="flex items-center justify-between gap-2">
            <h2 id="video-settings" className="heading text-[32px] leading-[1]">Settings</h2>
            <button type="button" disabled={!!job} className={quiet} onClick={() => set({ ...START, look: chosen.look })}>Reset</button>
          </div>
          <fieldset disabled={!!job} className="mt-3 grid min-w-0 gap-x-4 gap-y-3 sm:grid-cols-2">
            <legend className="sr-only">Settings</legend>
            <Range label="Characters across" min={40} max={240} step={4} value={chosen.columns} onChange={(columns) => set({ columns })} />
            <Range label="Texture" min={0} max={1} step={0.05} value={chosen.detail} show={`${Math.round(chosen.detail * 100)}%`} onChange={(detail) => set({ detail })} />
            <Range label="Contrast" min={0.5} max={2.5} step={0.05} value={chosen.contrast} show={`${Math.round(chosen.contrast * 100)}%`} onChange={(contrast) => set({ contrast })} />
            <Range label="Brightness" min={0.4} max={2.5} step={0.05} value={chosen.brightness} show={`${Math.round(chosen.brightness * 100)}%`} onChange={(brightness) => set({ brightness })} />
            <Range label="Colour behind the characters" min={0} max={1} step={0.05} value={chosen.tint} show={`${Math.round(chosen.tint * 100)}%`} onChange={(tint) => set({ tint })} />
            <Field label="Page"><Switch label="Page" options={[["black", "Black"], ["white", "White"]] as const} value={chosen.page} onChange={(page) => set({ page })} /></Field>
            <Field label="Colour" className="sm:col-span-2">
              <Switch label="Colour" options={[["original", "From the video"], ["one", "One"], ["blend", "Two"]] as const} value={ink.mode} onChange={(mode) => set({ ink: { ...ink, mode } })} />
              {ink.mode === "one" && <Colour label="Colour of the characters" value={ink.one} onChange={(one) => set({ ink: { ...ink, one } })} />}
              {ink.mode === "blend" && (
                <>
                  <div className="grid grid-cols-2 gap-1">
                    <Colour label="In the dark parts" value={ink.dark} onChange={(dark) => set({ ink: { ...ink, dark } })} />
                    <Colour label="In the bright parts" value={ink.bright} onChange={(bright) => set({ ink: { ...ink, bright } })} />
                  </div>
                  <div role="group" aria-label="Pairs to start from" className="grid grid-cols-4 gap-1">
                    {PAIRS.map(([name, dark, bright]) => <button key={name} type="button" aria-label={name} title={name} aria-pressed={ink.dark === dark && ink.bright === bright} onClick={() => set({ ink: { ...ink, dark, bright } })} className={cn("h-3 rounded-xs border transition-colors duration-150", ink.dark === dark && ink.bright === bright ? "border-ink" : "border-line hover:border-ink-2")} style={{ background: `linear-gradient(90deg, ${dark}, ${bright})` }} />)}
                  </div>
                </>
              )}
            </Field>
          </fieldset>
        </section>

        <section aria-labelledby="video-save" className="flex min-w-0 flex-col rounded-xl border border-line bg-panel p-2 sm:p-3">
          <h2 id="video-save" className="heading text-[32px] leading-[1]">Take it</h2>
          <div className="mt-3 grid gap-1 sm:grid-cols-2">
            <button type="button" disabled={off || !format || !length} onClick={() => void save("video")} className={buttonClasses({ variant: "quiet-primary", className: "h-[48px]" })}>Video{format ? ` (${format[1] === "mp4" ? "MP4" : "WebM"})` : ""}</button>
            <button type="button" disabled={off || !length} onClick={() => void save("page")} className={cn(quiet, "h-[48px]")}>Web page (HTML)</button>
            <button type="button" disabled={off} onClick={() => void save("png")} className={cn(quiet, "h-[48px]")}>This frame (PNG)</button>
            <CopyButton variant="quiet" className="h-[48px]" disabled={off} getText={() => session.current?.text() ?? ""} label="Copy frame as text" announce="The frame is copied" dialogTitle="This frame as text" event={{ name: "tool_export", slug: "video-to-ascii-copy" }} />
          </div>
          <p className="mt-2 text-[14px] leading-[1.6] text-ink-2">The web page is one small file that plays by itself, with no libraries. Put it on your site, or open it from your disk.</p>
          <div className="mt-auto pt-3">
            <h3 className="text-[15px] font-medium text-ink">In your terminal</h3>
            <p className="mt-[4px] text-[14px] leading-[1.6] text-ink-2">The same Python file plays videos in colour as text. It needs <code className="font-mono text-[13px] text-ink">pip install numpy opencv-python</code>.</p>
            <pre tabIndex={0} aria-label="The command, with these settings" className="mt-1 overflow-x-auto rounded-md border border-line bg-stage p-[12px] font-mono text-[13px] leading-[1.7] text-ink">{command(source.name, chosen)}</pre>
            <div className="mt-1 flex flex-wrap gap-1">
              <a href="/python/ascii_video.py" download="ascii_video.py" onClick={() => track("tool_export", "video-to-ascii-python")} className={quiet}>Download ascii_video.py</a>
              <CopyButton variant="quiet" className="h-[40px]" text={command(source.name, chosen)} label="Copy the command" announce="Command copied" dialogTitle="The command" event={{ name: "tool_export", slug: "video-to-ascii-command" }} />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

/** The frame on screen in one look, small. */
function Thumb({ frame, family, ratio, tint, paper }: { frame?: Converted; family: string; ratio: number; tint: number; paper: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (frame && family) createPainter(canvas.current!, family).draw(frame, 7, { tint, paper }); }, [frame, family, tint, paper]);
  return <span aria-hidden="true" className="block overflow-hidden bg-stage" style={{ aspectRatio: Math.max(1.2, ratio) }}><canvas ref={canvas} className="h-full w-full object-cover" /></span>;
}
