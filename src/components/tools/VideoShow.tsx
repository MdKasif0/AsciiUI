"use client";

import { useEffect, useRef, useState } from "react";
import { chip, Compare } from "@/components/Compare";
import { cn } from "@/lib/cn";
import { resolveFamily } from "@/tools/typeface";
import { createPainter } from "@/tools/video/painter";
import type { Look } from "@/tools/video/python";
import { readRecording, type Recorded } from "@/tools/video/recording";

// Video to ASCII on the Tools page: one clip before and after. The right half is what the tool's own Python file made of
// it, converted ahead of time (scripts/video-samples.ts), so this page does not have to start Python.

const SHOWN: [Look, string][] = [["sharp", "Sharp"], ["blocks", "Blocks"], ["braille", "Braille"], ["outline", "Outline"]];

export function VideoShow({ name, alt }: { name: string; alt: string }) {
  const [look, setLook] = useState<Look>("sharp"), [on, setOn] = useState(true), [clip, setClip] = useState<Recorded | null>(null), [seen, setSeen] = useState(false);
  const video = useRef<HTMLVideoElement>(null), canvas = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), loaded = useRef(new Map<Look, Recorded>());

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) setOn(false); // eslint-disable-line react-hooks/set-state-in-effect -- only the browser knows
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { rootMargin: "100px 0px" });
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!seen) return;
    let live = true;
    const have = loaded.current.get(look);
    void (have ? Promise.resolve(have) : readRecording(`/video/${name}-${look}.bin`)).then((r) => { loaded.current.set(look, r); if (live) setClip(r); }, () => {});
    return () => { live = false; };
  }, [look, name, seen]);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (seen && on) void v.play().catch(() => {}); else v.pause();
  }, [seen, on, clip]);

  // The characters follow the video's own clock, so both halves always show the same moment.
  useEffect(() => {
    if (!clip || !seen || !canvas.current) return;
    const c = canvas.current, painter = createPainter(c, resolveFamily("var(--font-jetbrains-mono)"));
    let shown = -1, wide = 0, handle = 0;
    const tick = () => {
      const f = Math.floor((video.current?.currentTime ?? 0) * clip.fps) % clip.frames, cell = Math.max(3, Math.min(14, Math.round((c.clientWidth * Math.min(2, devicePixelRatio || 1)) / clip.columns)));
      if (f !== shown || cell !== wide) painter.draw(clip.frame((shown = f)), (wide = cell), { tint: 0.45, paper: "#000000" });
      handle = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(handle);
  }, [clip, seen]);

  return (
    <div ref={box}>
      <Compare
        src={`/video/${name}.webp`} alt={alt} name="Video to ASCII" noun="video" width={16} height={9}
        before={<video ref={video} src={`/video/${name}.mp4`} poster={`/video/${name}.webp`} muted loop playsInline preload="auto" aria-hidden="true" tabIndex={-1} className="absolute inset-0 h-full w-full object-cover" />}
        after={<canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />}
      />
      <div className="mt-2 flex gap-[6px]">
        <div role="group" aria-label="Look" className="flex min-w-0 flex-1 gap-[6px] max-sm:overflow-x-auto max-sm:[scrollbar-width:none]">
          {SHOWN.map(([l, label]) => <button key={l} type="button" aria-pressed={l === look} onClick={() => setLook(l)} className={cn(chip(l === look), "sm:min-w-[112px]")}>{label}</button>)}
        </div>
        <button type="button" onClick={() => setOn(!on)} className={cn(chip(false), "min-w-[72px]")}>{on ? "Pause" : "Play"}</button>
      </div>
    </div>
  );
}
