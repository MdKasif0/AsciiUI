"use client";

import { useEffect, useState } from "react";
import { PIECES } from "@/animations/registry";
import { DOM_PIECES } from "@/animations/catalog";
import { Logo } from "@/components/Logo";
import { useClip } from "../use-clip";
import type { PresetName, StyleName } from "@/animations/runtime/ascii-stage";

/** Pieces whose own words sit low in the frame, where the social card puts its name: the card hides them. */
const WORDS_BELOW = new Set(["parcel-run", "open-sign", "goal-flask", "voice-orb", "status-coin", "vault-door", "balance-scale", "paper-plane", "record-player", "little-town", "window-seat", "service-rack", "waiting-line", "data-skyline", "streak-garden"]);
/** The same, where only some of a piece's words are in the way. */
const LINE_BELOW: Record<string, string> = {
  "gift-box": "[role=status]", "speed-dial": "[aria-hidden] > div:last-child", "nixie-countdown": "[data-name]", "pool-race": "[data-lane]:nth-last-of-type(-n + 2)",
  "plug-socket": "[data-words]", "good-dog": "[data-paw]", "slide-projector": "[data-count]", "bookshelf": "[data-below]", "streak-garden": "ul",
};
/** Bright or busy at the bottom left: the card lays a shade there, so the name reads. */
const SHADED = new Set(["paper-plane", "record-player", "window-seat", "service-rack", "prize-wheel", "desk-lamp", "paper-shredder", "stage-curtain", "birthday-cake", "daylight-map", "data-skyline", "speed-dial", "instant-photo", "pool-race", "marble-run", "good-dog", "cookie-bites", "slide-projector"]);
/** Whole landscapes and rooms: a low shade along the bottom edge, as under a film's title. */
const LOW_SHADE = new Set(["misty-valley", "quiet-coast", "alpine-meadow", "island-grove", "city-park", "lily-pond", "river-cabin", "lone-tree", "orbit-earth", "pendant-lamp"]);
/** Pale scenes: the card's words are dark ink, on a light shade. */
const PALE = new Set(["ink-cloud", "lotus-camera", "tuna-wave", "marble-arch", "light-fibres", "glass-mind", "track-bike", "ramen-bowl", "glass-tiles"]);

/**
 * ?p=<slug>&s=<style>: the piece as its card shows it, paused at its posterT, at poster size (1200 wide, or
 *   960 × 1200 for a 4 / 5 piece), with the stage's own button hidden.
 * ?p=<slug>&light=1: the same, drawn transparent on white (the light poster).
 * ?p=<slug>&props=<json>: exactly the copied usage with those props, in an 800px column (the round-trip test).
 * ?p=<slug>&og=1: the 1200 × 630 social card, the piece full bleed with its name, paused at posterT
 *   (&live=1 lets it run, for the og:video clip).
 * ?site=1: the site's own social card, public/og.jpg (SiteCard).
 * ?p=<slug>&clip=1&w=1080&h=1350[&preset=<name>][&props=<json>][&light]: the piece full bleed (on white, transparent, with light) at that size for `pnpm clip`, paused, with
 *   window.__clip(t, end) to draw the frame at t seconds (end 0–1: how far the end card has faded in).
 */
export function Poster() {
  const [q, setQ] = useState<{ p: string; s: string; site: boolean; og: boolean; live: boolean; light: boolean; props?: Record<string, unknown>; clip?: { w: number; h: number; preset?: string; light?: boolean } } | null>(null);
  useEffect(() => {
    const u = new URLSearchParams(location.search);
    setQ({ p: u.get("p") ?? "", s: u.get("s") ?? "", site: u.has("site"), og: u.has("og"), live: u.has("live"), light: u.has("light"), props: u.has("props") ? JSON.parse(u.get("props")!) : undefined, // eslint-disable-line react-hooks/set-state-in-effect -- the URL is only known in the browser
      clip: u.has("clip") ? { w: Number(u.get("w") ?? 1080), h: Number(u.get("h") ?? 1350), preset: u.get("preset") ?? undefined, light: u.has("light") } : undefined });
  }, []);
  const piece = PIECES.find((x) => x.meta.slug === q?.p);
  if (q?.site) return <SiteCard />;
  if (!q || !piece) return null;
  if (q.clip) return <Clip piece={piece} {...q.clip} props={q.props} />;
  // The round-trip test: exactly the copied usage, in an 800px column, as the test apps place it.
  if (q.props) return <div data-poster style={{ width: 800 }}><style>{"[data-poster] button{display:none!important}"}</style><piece.Component {...q.props} /></div>;
  const Piece = piece.Component;
  if (q.og) {
    const dom = DOM_PIECES.has(piece.meta.slug), pale = PALE.has(piece.meta.slug);
    return (
      <div data-poster style={{ width: 1200, height: 630, background: "#000", position: "relative", overflow: "hidden", fontFamily: "var(--font-ui)" }}>
        {/* No pause button, and no clock or caption where the name goes. */}
        <style>{`[data-poster] button, [data-poster] div:has(> [data-clock])${WORDS_BELOW.has(piece.meta.slug) ? ", [data-piece] :is(p, ol, span, [role=progressbar])" : ""}${LINE_BELOW[piece.meta.slug] ? `, [data-piece] ${LINE_BELOW[piece.meta.slug]}` : ""}, nextjs-portal { display: none !important; }`}</style>
        {/* The piece alone: a demo headline inside it would fight the name. Text effects needs its own text style. */}
        <div data-piece style={{ position: "absolute", inset: 0, display: dom ? "grid" : undefined, alignContent: "center" }}>
          <Piece {...piece.defaults} {...(dom ? piece.preview : {})} {...(q.live ? {} : { paused: true, seek: piece.meta.posterT })} className={dom ? undefined : "h-full w-full"} />
        </div>
        {SHADED.has(piece.meta.slug) && <div style={{ position: "absolute", inset: 0, background: "radial-gradient(75% 55% at 10% 100%, rgb(0 0 0 / .92) 35%, transparent)" }} />}
        {LOW_SHADE.has(piece.meta.slug) && <div style={{ position: "absolute", inset: 0, background: "linear-gradient(0deg, rgb(0 0 0 / .88), rgb(0 0 0 / .62) 18%, transparent 46%)" }} />}
        {pale && <div style={{ position: "absolute", inset: 0, background: "radial-gradient(74% 46% at 12% 100%, rgb(255 249 243 / .95) 42%, transparent)" }} />}
        <div style={{ position: "absolute", left: 48, bottom: 40, color: pale ? "#1C1B19" : "#E8E5DE", textShadow: pale ? "0 0 12px #FFF9F3, 0 0 4px #FFF9F3" : "0 0 12px #000, 0 0 4px #000" }}>
          <div style={{ fontSize: 44, lineHeight: 1.05, fontWeight: 500, letterSpacing: "-0.02em" }}>{piece.meta.name}</div>
          <div style={{ fontSize: 22, marginTop: 10, color: pale ? "#4B4742" : "#B9B5AC" }}>{piece.meta.use} · AsciiUI</div>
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

/** Geist Pixel is drawn on a grid of 38 units to 1000: a whole number of screen pixels to each of its own keeps it sharp. */
const PIXEL = 1000 / 38;

/**
 * The picture a link to asciiui.site shows (the owner's request, 2026-12-29: professional, premium): Dune eclipse at the
 * moment its sun stands straight above the name. The logo, the name and one line sit inside the planet's dark disc, and
 * inside the middle square, so an app that crops the card to a square keeps them whole.
 */
function SiteCard() {
  const Dunes = PIECES.find((x) => x.meta.slug === "dune-eclipse")!.Component;
  return (
    <div data-poster style={{ width: 1200, height: 630, background: "#07060D", position: "relative", overflow: "hidden", color: "#FFFFFF" }}>
      <style>{"[data-poster] button, nextjs-portal { display: none !important; }"}</style>
      {/* Wider than the card, which leaves out the empty sand at the foot of the scene. */}
      <div style={{ position: "absolute", left: -80, top: 0, width: 1360, height: 765 }}><Dunes paused seek={26} cols={170} className="h-full w-full" /></div>
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(40% 42% at 50% 46%, rgb(7 6 13 / .74) 40%, transparent)" }} />
      <div style={{ position: "absolute", inset: "122px 0 0", display: "flex", flexDirection: "column", alignItems: "center", whiteSpace: "nowrap" }}>
        <Logo className="h-[91px] w-auto" />
        <div className="heading" style={{ fontSize: PIXEL * 6, lineHeight: "114px", marginTop: 45 }}>AsciiUI</div>
        <div style={{ fontFamily: "var(--font-ui)", fontSize: 40, lineHeight: "48px", fontWeight: 500, color: "#F2EFE9", marginTop: 40 }}>ASCII art for your website</div>
      </div>
    </div>
  );
}

/**
 * One frame at a time for `pnpm clip`: the piece paused and sought to t, so every frame is exact whatever the machine's
 * speed. A DOM piece has no seek: the script steps the page's clock instead. The end card fades in over the last second.
 */
function Clip({ piece, w, h, preset, light, props }: { piece: (typeof PIECES)[number]; w: number; h: number; preset?: string; light?: boolean; props?: Record<string, unknown> }) {
  const f = useClip(piece.meta.posterT), dom = DOM_PIECES.has(piece.meta.slug);
  const Piece = piece.Component;
  const url = `asciiui.site/animations/${piece.meta.slug}`;
  return (
    <div data-poster style={{ width: w, height: h, background: light ? "#FFFFFF" : "#000", position: "relative", overflow: "hidden", fontFamily: "var(--font-ui)" }}>
      <style>{"[data-poster] button{display:none!important} nextjs-portal{display:none!important}"}</style>
      <div style={{ position: "absolute", inset: 0, display: dom ? "grid" : undefined, alignContent: "center" }}>
        {/* A DOM piece plays once when it mounts: mount it afresh when capture starts and every 3 seconds after. */}
        <Piece key={dom && f.started ? `run-${Math.floor(f.t / 3)}` : "idle"} {...piece.defaults} {...(dom ? piece.preview : {})} {...(preset ? { preset: preset as PresetName } : {})} {...(dom ? {} : { paused: true, seek: f.t })} {...(light ? { transparent: true } : {})} {...props} className={dom ? undefined : "h-full w-full"} />
      </div>
      {f.end > 0 && (
        <div style={{ position: "absolute", inset: 0, background: "#000", opacity: f.end, display: "grid", placeContent: "center", justifyItems: "center", gap: Math.round(w * 0.03), color: "#E8E5DE" }}>
          <div style={{ display: "flex", alignItems: "center", gap: Math.round(w * 0.018), fontSize: Math.round(w * 0.085), fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1 }}>
            <Logo className="h-[0.8em] w-auto" />
            AsciiUI
          </div>
          <div style={{ fontSize: Math.round(w * 0.034), color: "#8C8982" }}>{url}</div>
        </div>
      )}
    </div>
  );
}
