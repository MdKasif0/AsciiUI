import { createPainter, type Finish, type Painter } from "./painter";
import { Python, samples, type Converted, type Look, type Options } from "./python";

// One video being turned into characters: it plays, each new frame goes to Python as it appears, and what comes back is
// drawn. Python has one frame at a time, so a slow device skips frames instead of falling behind.

export type Settings = Options & Finish;
export type Phase = "starting" | "ready" | "failed";
export type Events = {
  phase: (phase: Phase, note: string) => void;
  /** After each drawn frame: how long Python took, in ms. */
  drawn: (f: Converted, ms: number) => void;
  looks: (looks: (Converted & { look: Look })[]) => void;
};
/** The long side in px of what is saved, as near as whole characters allow. */
const SAVED = 1920;
const PAGE_FPS = 12;
const savedCell = (columns: number, rows: number) => Math.max(4, Math.round(SAVED / Math.max(columns, rows * 2)));

/** WebM where the browser records it, else MP4 (Safari), else none. */
export function videoFormat() {
  if (typeof MediaRecorder === "undefined" || typeof HTMLCanvasElement.prototype.captureStream !== "function") return null;
  return ([["video/webm;codecs=vp9,opus", "webm"], ["video/webm", "webm"], ["video/mp4", "mp4"]] as const).find(([type]) => MediaRecorder.isTypeSupported(type)) ?? null;
}

const once = (el: HTMLVideoElement, event: string) => new Promise<void>((done, fail) => {
  const end = (e: Event) => { el.removeEventListener(event, end); el.removeEventListener("error", end); if (e.type === "error") fail(new Error("The video stopped loading")); else done(); };
  el.addEventListener(event, end); el.addEventListener("error", end);
});
async function seek(video: HTMLVideoElement, t: number) {
  if (Math.abs(video.currentTime - t) < 1e-3 && !video.seeking) return;
  const there = once(video, "seeked");
  video.currentTime = t;
  await there;
}

export function createSession(video: HTMLVideoElement, canvas: HTMLCanvasElement, family: string, settings: Settings, on: Events) {
  const painter = createPainter(canvas, family), scratch = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  let phase: Phase = "starting", now = settings, last: Converted | null = null, busy = false, again = false, working = false, gone = false, handle = 0, lookTimer = 0;

  const python = new Python({
    step: (note) => on.phase("starting", note),
    ready: () => { phase = "ready"; python.set(options()); on.phase("ready", ""); frame(); looks(); },
    fail: (message) => { phase = "failed"; if (!gone) on.phase("failed", message); },
  });
  const options = (): Options => ({ columns: now.columns, look: now.look, colour: now.colour, contrast: now.contrast, brightness: now.brightness, detail: now.detail, invert: now.invert });

  /** The frame on screen, as the samples Python reads. */
  function read(columns = now.columns) {
    const { w, h } = samples(columns, video.videoWidth, video.videoHeight);
    if (scratch.canvas.width !== w || scratch.canvas.height !== h) { scratch.canvas.width = w; scratch.canvas.height = h; }
    scratch.imageSmoothingQuality = "high";
    scratch.drawImage(video, 0, 0, w, h);
    return { pixels: scratch.getImageData(0, 0, w, h).data, w, h };
  }
  const has = () => video.readyState >= 2 && video.videoWidth > 0;
  /** The width of a character on screen, in whole device pixels, so none is blurred. */
  const cell = (columns: number) => Math.max(3, Math.min(24, Math.round((canvas.clientWidth * Math.min(2, devicePixelRatio || 1)) / columns)));
  const paint = (f: Converted, size = cell(f.columns), p: Painter = painter) => p.draw(f, size, now);

  async function frame() {
    if (gone || phase !== "ready" || working || !has()) return;
    if (busy) { again = true; return; }
    busy = true;
    try {
      const f = await python.frame(read());
      if (!gone && !working) { last = f; paint(f); on.drawn(f, f.ms); }
    } catch { /* told through `fail`, or the page was left */ }
    busy = false;
    if (again) { again = false; void frame(); }
  }
  /** Small versions in every look, once things have settled. */
  function looks() {
    clearTimeout(lookTimer);
    lookTimer = window.setTimeout(() => {
      if (gone || phase !== "ready" || working || !has()) return;
      python.looks(read(64)).then((l) => { if (!gone) on.looks(l); }, () => {});
    }, 200);
  }

  const next = "requestVideoFrameCallback" in video;
  function tick() { void frame(); watch(); }
  function watch() { if (!gone) handle = next ? video.requestVideoFrameCallback(tick) : requestAnimationFrame(tick); }
  watch();
  const still = () => { void frame(); if (video.paused) looks(); };
  video.addEventListener("loadeddata", still);
  video.addEventListener("seeked", still);
  const resized = new ResizeObserver(() => { if (last && !working) paint(last); });
  resized.observe(canvas.parentElement!);

  /** Runs a job that needs the video and Python to itself, then puts everything back. */
  async function alone<T>(job: () => Promise<T>): Promise<T> {
    const at = video.currentTime, played = !video.paused, loop = video.loop;
    working = true;
    video.pause();
    try {
      while (busy) await new Promise((r) => setTimeout(r, 5));
      return await job();
    } finally {
      if (!gone) {
        video.loop = loop;
        await seek(video, at).catch(() => {});
        working = false;
        python.set(options());
        if (played) void video.play().catch(() => {});
        void frame();
      }
    }
  }

  return {
    set(s: Settings) {
      const before = options(), finish = now.tint !== s.tint || now.paper !== s.paper;
      now = s;
      if (phase !== "ready") return;
      if (JSON.stringify(before) !== JSON.stringify(options())) { python.set(options()); void frame(); looks(); }
      else if (finish && last && !working) paint(last);
    },
    /** The frame on screen, for copying as text. */
    text() {
      if (!last) return "";
      const { chars, index, columns, rows } = last;
      return Array.from({ length: rows }, (_, y) => Array.from({ length: columns }, (_, x) => chars[index[y * columns + x]]).join("").replace(/[ \u2800]+$/, "")).join("\n");
    },
    png() {
      const c = document.createElement("canvas");
      if (last) paint(last, savedCell(last.columns, last.rows), createPainter(c, family));
      return new Promise<Blob>((done, fail) => c.toBlob((b) => (b ? done(b) : fail(new Error("No picture"))), "image/png"));
    },
    /** Plays the video through once and records what is drawn, with its sound where the browser hands that over. */
    record(progress: (p: number) => void, stop: AbortSignal) {
      const format = videoFormat()!;
      return alone(async () => {
        const size = savedCell(now.columns, samples(now.columns, video.videoWidth, video.videoHeight).h / 4), stream = canvas.captureStream(), length = video.duration;
        await seek(video, 0);
        python.set(options());
        const one = async () => { const f = await python.frame(read()); last = f; paint(f, size); };
        await one();
        const source = video as HTMLVideoElement & { captureStream?: () => MediaStream; mozCaptureStream?: () => MediaStream };
        try { for (const track of (source.captureStream?.() ?? source.mozCaptureStream?.())?.getAudioTracks() ?? []) stream.addTrack(track); } catch { /* silent */ }
        const parts: Blob[] = [], recorder = new MediaRecorder(stream, { mimeType: format[0], videoBitsPerSecond: 14e6 });
        recorder.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
        const saved = new Promise<void>((done) => { recorder.onstop = () => done(); });
        video.loop = false;
        recorder.start(500);
        try {
          await video.play();
          while (!video.ended && !stop.aborted && !gone) {
            await one();
            progress(video.currentTime / length);
            await new Promise<void>((r) => { const t = setTimeout(r, 100); if (next) video.requestVideoFrameCallback(() => { clearTimeout(t); r(); }); else requestAnimationFrame(() => { clearTimeout(t); r(); }); });
          }
        } finally { video.pause(); recorder.stop(); }
        await saved;
        for (const track of stream.getVideoTracks()) track.stop();
        return stop.aborted ? null : { blob: new Blob(parts, { type: format[0].split(";")[0] }), ext: format[1] };
      });
    },
    /** Steps through the video and has Python write one HTML file that plays it. */
    page(title: string, progress: (p: number) => void, stop: AbortSignal) {
      return alone(async () => {
        const n = Math.max(1, Math.floor(video.duration * PAGE_FPS));
        python.set(options());
        python.record(PAGE_FPS);
        for (let i = 0; i < n; i++) {
          if (stop.aborted || gone) return null;
          await seek(video, (i + 0.5) / PAGE_FPS);
          await python.keep(read());
          progress((i + 1) / n);
        }
        return new Blob([await python.page(title, now.tint, now.paper)], { type: "text/html;charset=utf-8" });
      });
    },
    stop() {
      gone = true;
      clearTimeout(lookTimer);
      if (next) video.cancelVideoFrameCallback(handle); else cancelAnimationFrame(handle);
      video.removeEventListener("loadeddata", still); video.removeEventListener("seeked", still);
      resized.disconnect(); python.stop();
    },
  };
}
export type Session = ReturnType<typeof createSession>;
