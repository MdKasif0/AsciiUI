"use client";

import { useEffect, useState } from "react";
import { PIECES } from "@/animations/registry";
import { DOM_PIECES } from "@/components/animations/PieceCard";
import type { StyleName } from "@/animations/runtime/ascii-stage";

/** ?p=<slug>&s=<style>: the piece as its card shows it, with the stage's own button hidden. */
export function Poster() {
  const [q, setQ] = useState<{ p: string; s: string } | null>(null);
  useEffect(() => {
    const u = new URLSearchParams(location.search);
    setQ({ p: u.get("p") ?? "", s: u.get("s") ?? "" }); // eslint-disable-line react-hooks/set-state-in-effect -- the URL is only known in the browser
  }, []);
  const piece = PIECES.find((x) => x.meta.slug === q?.p);
  if (!q || !piece) return null;
  const Piece = piece.Component;
  const aspect = piece.meta.aspect === "auto" ? "16 / 9" : piece.meta.aspect, dom = DOM_PIECES.has(piece.meta.slug);
  const tall = (aspect.split("/").map(Number).reduce((w, h) => w / h)) < 1; // a portrait poster stays near the size it shows at
  return (
    <div data-poster style={{ width: tall ? 560 : 800, aspectRatio: aspect, background: "#000", position: "relative", overflow: "hidden" }}>
      <style>{"[data-poster] button{display:none!important}"}</style>
      <div style={{ position: "absolute", inset: 0, display: dom ? "grid" : undefined, alignContent: "center" }}>
        <Piece {...piece.defaults} {...piece.preview} asciiStyle={(q.s || undefined) as StyleName | undefined} className={dom ? undefined : "h-full w-full"} />
      </div>
    </div>
  );
}
