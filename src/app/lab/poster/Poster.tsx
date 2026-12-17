"use client";

import { useEffect, useState } from "react";
import { PIECES } from "@/animations/registry";
import { DOM_PIECES } from "@/animations/catalog";
import type { StyleName } from "@/animations/runtime/ascii-stage";

/**
 * ?p=<slug>&s=<style>: the piece as its card shows it, paused at its posterT, at poster size (1200 wide, or
 *   960 × 1200 for a 4 / 5 piece), with the stage's own button hidden.
 * ?p=<slug>&light=1: the same, drawn transparent on white (the light poster).
 * ?p=<slug>&props=<json>: exactly the copied usage with those props, in an 800px column (the round-trip test).
 * ?p=<slug>&og=1: the 1200 × 630 social card, the piece full bleed with its name, paused at posterT
 *   (&live=1 lets it run, for the og:video clip).
 */
export function Poster() {
  const [q, setQ] = useState<{ p: string; s: string; og: boolean; live: boolean; light: boolean; props?: Record<string, unknown> } | null>(null);
  useEffect(() => {
    const u = new URLSearchParams(location.search);
    setQ({ p: u.get("p") ?? "", s: u.get("s") ?? "", og: u.has("og"), live: u.has("live"), light: u.has("light"), props: u.has("props") ? JSON.parse(u.get("props")!) : undefined }); // eslint-disable-line react-hooks/set-state-in-effect -- the URL is only known in the browser
  }, []);
  const piece = PIECES.find((x) => x.meta.slug === q?.p);
  if (!q || !piece) return null;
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
