"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PIECES } from "@/animations/registry";
import { DOM_PIECES } from "@/animations/catalog";
import type { PresetName, StyleName } from "@/animations/runtime/ascii-stage";

/**
 * ?p=<slug>&s=<style>: the piece as its card shows it, paused at its posterT, at poster size (1200 wide, or
 *   960 × 1200 for a 4 / 5 piece), with the stage's own button hidden.
 * ?p=<slug>&light=1: the same, drawn transparent on white (the light poster).
 * ?p=<slug>&props=<json>: exactly the copied usage with those props, in an 800px column (the round-trip test).
 * ?p=<slug>&og=1: the 1200 × 630 social card, the piece full bleed with its name, paused at posterT
 *   (&live=1 lets it run, for the og:video clip).
 * ?p=<slug>&clip=1&w=1080&h=1350[&preset=<name>][&light]: the piece full bleed (on white, transparent, with light) at that size for `pnpm clip`, paused, with
 *   window.__clip(t, end) to draw the frame at t seconds (end 0–1: how far the end card has faded in).
 */
export function Poster() {
  const [q, setQ] = useState<{ p: string; s: string; og: boolean; live: boolean; light: boolean; props?: Record<string, unknown>; clip?: { w: number; h: number; preset?: string; light?: boolean } } | null>(null);
  useEffect(() => {
    const u = new URLSearchParams(location.search);
    setQ({ p: u.get("p") ?? "", s: u.get("s") ?? "", og: u.has("og"), live: u.has("live"), light: u.has("light"), props: u.has("props") ? JSON.parse(u.get("props")!) : undefined, // eslint-disable-line react-hooks/set-state-in-effect -- the URL is only known in the browser
      clip: u.has("clip") ? { w: Number(u.get("w") ?? 1080), h: Number(u.get("h") ?? 1350), preset: u.get("preset") ?? undefined, light: u.has("light") } : undefined });
  }, []);
  const piece = PIECES.find((x) => x.meta.slug === q?.p);
  if (!q || !piece) return null;
  if (q.clip) return <Clip piece={piece} {...q.clip} />;
  // The round-trip test: exactly the copied usage, in an 800px column, as the test apps place it.
  if (q.props) return <div data-poster style={{ width: 800 }}><style>{"[data-poster] button{display:none!important}"}</style><piece.Component {...q.props} /></div>;
  const Piece = piece.Component;
  if (q.og) {
    const dom = DOM_PIECES.has(piece.meta.slug);
    return (
      <div data-poster style={{ width: 1200, height: 630, background: "#000", position: "relative", overflow: "hidden", fontFamily: "var(--font-ui)" }}>
        {/* No pause button, and no clock or caption where the name goes. */}
        <style>{"[data-poster] button, [data-poster] div:has(> [data-clock]) { display: none !important; }"}</style>
        {/* The piece alone: a demo headline inside it would fight the name. Text effects needs its own text style. */}
        <div style={{ position: "absolute", inset: 0, display: dom ? "grid" : undefined, alignContent: "center" }}>
          <Piece {...piece.defaults} {...(dom ? piece.preview : {})} {...(q.live ? {} : { paused: true, seek: piece.meta.posterT })} className={dom ? undefined : "h-full w-full"} />
        </div>
        <div style={{ position: "absolute", left: 48, bottom: 40, color: "#E8E5DE", textShadow: "0 0 12px #000, 0 0 4px #000" }}>
          <div style={{ fontSize: 44, lineHeight: 1.05, fontWeight: 500, letterSpacing: "-0.02em" }}>{piece.meta.name}</div>
          <div style={{ fontSize: 22, marginTop: 10, color: "#B9B5AC" }}>{piece.meta.use} · AsciiUI</div>
        </div>
      </div>
    );
  }
  const aspect = piece.meta.aspect === "auto" ? "16 / 9" : piece.meta.aspect, dom = DOM_PIECES.has(piece.meta.slug);
  const tall = (aspect.split("/").map(Number).reduce((w, h) => w / h)) < 1;
  return (
    <div data-poster style={{ width: tall ? 960 : 1200, aspectRatio: aspect, background: q.light ? "#FFFFFF" : "#000", color: q.light ? "#1C1B19" : undefined, position: "relative", overflow: "hidden" }}>
      <style>{"[data-poster] button{display:none!important}"}</style>
      <div style={{ position: "absolute", inset: 0, display: dom ? "grid" : undefined, alignContent: "center" }}>
        <Piece {...piece.defaults} {...piece.preview} paused seek={piece.meta.posterT} asciiStyle={(q.s || undefined) as StyleName | undefined} transparent={q.light || undefined} className={dom ? undefined : "h-full w-full"} />
      </div>
    </div>
  );
}

type Frame = { t: number; end: number };
declare global { interface Window { __clip?: (t: number, end: number) => Promise<void> } }

/**
 * One frame at a time for `pnpm clip`: the piece paused and sought to t, so every frame is exact whatever the machine's
 * speed. A DOM piece has no seek: the script steps the page's clock instead. The end card fades in over the last second.
 */
function Clip({ piece, w, h, preset, light }: { piece: (typeof PIECES)[number]; w: number; h: number; preset?: string; light?: boolean }) {
  const [f, setF] = useState<Frame & { started?: boolean }>({ t: piece.meta.posterT, end: 0 });
  const done = useRef<(() => void) | null>(null);
  const dom = DOM_PIECES.has(piece.meta.slug);
  useEffect(() => {
    window.__clip = (t, end) => new Promise((resolve) => { done.current = resolve; setF({ t, end, started: true }); });
    return () => { delete window.__clip; };
  }, []);
  // After React has drawn the frame: two animation frames, so the stage's canvas and the end card are on screen.
  useLayoutEffect(() => {
    const resolve = done.current;
    if (!resolve) return;
    done.current = null;
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  }, [f]);
  const Piece = piece.Component;
  const url = `asciiui.site/animations/${piece.meta.slug}`;
  return (
    <div data-poster style={{ width: w, height: h, background: light ? "#FFFFFF" : "#000", position: "relative", overflow: "hidden", fontFamily: "var(--font-ui)" }}>
      <style>{"[data-poster] button{display:none!important} nextjs-portal{display:none!important}"}</style>
      <div style={{ position: "absolute", inset: 0, display: dom ? "grid" : undefined, alignContent: "center" }}>
        {/* A DOM piece plays once when it mounts: mount it afresh when capture starts and every 3 seconds after. */}
        <Piece key={dom && f.started ? `run-${Math.floor(f.t / 3)}` : "idle"} {...piece.defaults} {...(dom ? piece.preview : {})} {...(preset ? { preset: preset as PresetName } : {})} {...(dom ? {} : { paused: true, seek: f.t })} {...(light ? { transparent: true } : {})} className={dom ? undefined : "h-full w-full"} />
      </div>
      {f.end > 0 && (
        <div style={{ position: "absolute", inset: 0, background: "#000", opacity: f.end, display: "grid", placeContent: "center", justifyItems: "center", gap: Math.round(w * 0.03), color: "#E8E5DE" }}>
          <div style={{ display: "flex", alignItems: "center", gap: Math.round(w * 0.018), fontSize: Math.round(w * 0.085), fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1 }}>
            AsciiUI
            <span style={{ display: "inline-block", width: "0.6em", height: "1em", background: "#E8E5DE" }} />
          </div>
          <div style={{ fontSize: Math.round(w * 0.034), color: "#8C8982" }}>{url}</div>
        </div>
      )}
    </div>
  );
}
