"use client";

import { useEffect, useRef, useState } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

/** What the converter takes, and the limits it holds media to, with what to change when a file is over them. */
export const LIMITS = { seconds: 60, long: 1920, short: 1080, imageSide: 8000 };
export type Picked = { kind: "image" | "video"; name: string; width: number; height: number; file?: File; src?: string };
export type Sample = { name: string; label: string; src: string; alt: string };

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

/** Opens the file in this tab only (an object URL), reads its size and length, and checks it against the limits. */
/** The type a file's extension stands for, when the browser leaves it blank (it often does for .mov). */
const TYPES: Record<string, string> = { MOV: "video/quicktime", MP4: "video/mp4", M4V: "video/mp4", WEBM: "video/webm", JPG: "image/jpeg", JPEG: "image/jpeg", PNG: "image/png", WEBP: "image/webp", GIF: "image/gif", AVIF: "image/avif" };

export function inspect(dropped: File): Promise<Picked> {
  const ext = dropped.name.split(".").pop()?.toUpperCase() ?? "";
  const type = /^(video|image)\//.test(dropped.type) ? dropped.type : TYPES[ext];
  const kind = type?.startsWith("video/") ? "video" : type?.startsWith("image/") ? "image" : null;
  if (!kind) return Promise.reject(new Error(`That's ${ext ? `a ${ext} file` : "not an image or a video"}. Drop an image (JPG, PNG or WebP) or a video (MP4 or MOV).`));
  const file = type === dropped.type ? dropped : new File([dropped], dropped.name, { type, lastModified: dropped.lastModified });
  const url = URL.createObjectURL(file);
  return new Promise<Picked>((done, fail) => {
    const finish = (p: Picked | Error) => { URL.revokeObjectURL(url); if (p instanceof Error) fail(p); else done(p); };
    if (kind === "image") {
      const img = new Image();
      img.onload = () => {
        const [w, h] = [img.naturalWidth, img.naturalHeight];
        if (Math.max(w, h) > LIMITS.imageSide) finish(new Error(`This image is ${w} × ${h}. The limit is ${LIMITS.imageSide} pixels on its longest side: resize it and drop it again.`));
        else finish({ kind, name: file.name, width: w, height: h, file });
      };
      img.onerror = () => finish(new Error("This image didn't open in this browser. Save it as JPG, PNG or WebP and drop it again."));
      img.src = url;
      return;
    }
    const v = document.createElement("video");
    v.preload = "metadata"; v.muted = true; v.playsInline = true;
    v.onloadedmetadata = () => {
      const [w, h, s] = [v.videoWidth, v.videoHeight, v.duration];
      if (!w || !h) finish(new Error("This browser can't show this video's picture. Export it as MP4 (H.264) and drop it again."));
      else if (Number.isFinite(s) && s > LIMITS.seconds + 0.5) finish(new Error(`This video is ${mmss(s)} long. The limit is ${LIMITS.seconds} seconds: trim it to a minute or less and drop it again.`));
      else if (Math.max(w, h) > LIMITS.long || Math.min(w, h) > LIMITS.short) finish(new Error(`This video is ${w} × ${h}. The limit is 1080p (${LIMITS.long} × ${LIMITS.short}, either way up): export it at 1080p or smaller and drop it again.`));
      else finish({ kind, name: file.name, width: w, height: h, file });
    };
    v.onerror = () => finish(new Error(`This browser can't play this ${ext || "video"} file. Export it as MP4 (H.264) and drop it again${ext === "MOV" ? ", or open this page in Safari" : ""}.`));
    v.src = url;
  });
}

/** The big drop zone: drop, choose, or paste a file; or try one of the samples. Nothing is uploaded. */
export function DropZone({ samples, current, onPick }: { samples: Sample[]; current: string; onPick: (p: Picked) => void }) {
  const [over, setOver] = useState(false), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const pickRef = useRef(onPick);
  useEffect(() => { pickRef.current = onPick; });

  const take = async (file?: File | null) => {
    if (!file) return;
    setBusy(true); setError("");
    try { pickRef.current(await inspect(file)); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  };
  const takeRef = useRef(take);
  useEffect(() => { takeRef.current = take; });

  // Paste anywhere on the page (an image copied from another app or a browser tab).
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest?.("input, textarea, [contenteditable]")) return;
      const f = [...(e.clipboardData?.files ?? [])][0];
      if (f) { e.preventDefault(); void takeRef.current(f); }
      else if (e.clipboardData?.getData("text")) setError("The clipboard holds text, not a picture. Copy the image itself (not its link) and paste again.");
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  return (
    <section aria-label="Your file" className="mt-4 mb-2">
      <label
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files[0]); }}
        className={cn("flex min-h-[176px] cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed px-2 py-3 text-center transition-colors duration-150", over ? "border-ink bg-panel" : "border-line hover:border-ink-2")}
      >
        <span className="text-[clamp(18px,2.2vw,24px)] text-ink">{busy ? "Opening…" : "Drop an image or video, or paste from the clipboard."}</span>
        <span className="text-[14px] text-ink-2">Or <span className="text-ink underline underline-offset-2">choose a file</span>. JPG, PNG, WebP, MP4 or MOV; video up to 60 s and 1080p.</span>
        <input type="file" accept="image/jpeg,image/png,image/webp,image/*,video/mp4,video/quicktime,video/*,.mov" className="sr-only" onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
      <p className="mt-1 text-[14px] text-ink">Your file never leaves this device.</p>
      <p role="alert" className="mt-1 text-[14px] text-ink empty:hidden">{error && `⚠ ${error}`}</p>
      <div className="mt-2 flex flex-wrap items-center gap-1">
        <span className="text-[13px] text-ink-2">Or try a sample:</span>
        {samples.map((s) => (
          <button key={s.src} type="button" aria-pressed={current === s.src} className={buttonClasses({ variant: "quiet", active: current === s.src, className: "h-[28px] px-1 text-[13px]" })}
            onClick={() => { setError(""); const img = new Image(); img.onload = () => onPick({ kind: "image", name: s.src.split("/").pop()!, width: img.naturalWidth, height: img.naturalHeight, src: s.src }); img.src = s.src; }}>
            {s.label}
          </button>
        ))}
      </div>
    </section>
  );
}
