"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

type Frame = { t: number; end: number; started?: boolean };
declare global { interface Window { __clip?: (t: number, end: number) => Promise<void> } }

/** Frame-by-frame capture: the page exposes window.__clip(t, end), which draws the moment t and resolves once it is on screen. */
export function useClip(t: number): Frame {
  const [f, setF] = useState<Frame>({ t, end: 0 });
  const done = useRef<(() => void) | null>(null);
  useEffect(() => {
    window.__clip = (t, end) => new Promise((resolve) => { done.current = resolve; setF({ t, end, started: true }); });
    return () => { delete window.__clip; };
  }, []);
  // After React has drawn the frame: two animation frames, so the stage's canvas and anything over it are on screen.
  useLayoutEffect(() => {
    const resolve = done.current;
    if (!resolve) return;
    done.current = null;
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  }, [f]);
  return f;
}
