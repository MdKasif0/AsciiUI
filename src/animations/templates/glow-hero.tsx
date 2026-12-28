"use client";
// AsciiUI · Glow hero · https://asciiui.site/templates/glow-hero
// MIT licence. Free for personal and commercial use. No credit needed.

import { useState, useSyncExternalStore } from "react";
import PendantLamp, { type PendantLampProps } from "../pieces/pendant-lamp";

// A full hero section for a lighting, furniture or home brand: a script logo, navigation, an icon rail, a hand-drawn
// script word, a button, six moods and four lamps with prices, laid over the glass board in the Pendant lamp scene.
// The moods change the light in the room; the arrows light one lamp at a time. Plain CSS in a <style> tag (every class
// starts with "gw-"), so it needs no CSS framework. Change the words and links with props; the colours are CSS
// variables on .gw-hero.

type Link = { label: string; href: string };
/** A mood: what its button shows, and what it does to the room behind. */
type Mood = { name: string; icon: keyof typeof ICONS; lamp: number; sun: number; light: string };
type Lamp = { name: string; text: string; price: string };

export type GlowHeroProps = {
  brand?: string;
  /** Navigation links; the one whose label matches current is underlined. */
  links?: Link[];
  current?: string;
  kicker?: string;
  /** The big script word: glow is drawn by hand, any other word is set in a script font. */
  word?: string;
  title?: string;
  cta?: Link;
  store?: Link | null;
  /** Six fit. */
  moods?: Mood[];
  /** Which mood to start in, counted from 0. */
  mood?: number;
  /** The four lamps on the board, left to right. */
  lamps?: Lamp[];
  /** Props for the scene behind: lamp, sun, lamp colour, pick, panel, drop, room colour. */
  scene?: Partial<PendantLampProps>;
};

const CSS = `
.gw-hero{--gw-paper:#5E7657;--gw-ink:#FFF5E4;--gw-dark:#26331A;--gw-accent:#FFC078;--gw-cream:#FFF6E6;--gw-line:rgba(255,245,228,.34);--gw-script:"Snell Roundhand","Segoe Script","Dancing Script","Brush Script MT",cursive;--gw-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--gw-u:clamp(9px,min(1vw,1.6svh),22px);
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,1400px);display:flex;flex-direction:column;background:var(--gw-paper);color:var(--gw-ink);font-family:var(--gw-sans);-webkit-font-smoothing:antialiased}
.gw-hero *{box-sizing:border-box}
/* The scene, its veil, the words, then its Pause button: the button stays in reach, and the pointer reaches the scene between the words. */
.gw-hero>*{position:relative;z-index:1}
.gw-bg,.gw-veil{position:absolute;inset:0;z-index:auto}.gw-scene{height:100%}
.gw-bg button[aria-label$=" animation"]{background:rgba(30,40,20,.74)!important;color:#FFF5E4!important;border:1px solid rgba(255,245,228,.34)!important;z-index:2!important;border-radius:999px!important;padding:5px 12px!important}
.gw-veil{pointer-events:none;background:linear-gradient(180deg,rgba(28,42,24,.4),rgba(28,42,24,0) 16%)}
.gw-main{pointer-events:none}.gw-main>*{pointer-events:auto}
.gw-nav{z-index:3;display:flex;align-items:center;width:100%;max-width:calc(var(--gw-u)*100);margin:0 auto;padding:calc(var(--gw-u)*1.5) max(20px,calc(var(--gw-u)*8)) 0}
.gw-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-weight:700;text-decoration:none;white-space:nowrap}
.gw-links,.gw-menu ul{margin:0;padding:0;list-style:none}
.gw-links{display:flex;align-items:center}
.gw-links a{display:inline-flex;align-items:center;gap:7px;color:inherit;text-decoration:none;white-space:nowrap;transition:color .15s,background-color .15s}
.gw-btn{display:inline-flex;align-items:center;justify-content:center;gap:11px;height:max(46px,calc(var(--gw-u)*3.8));padding:0 calc(var(--gw-u)*2);border:1px solid transparent;border-radius:999px;font-size:max(15px,calc(var(--gw-u)*1.2));font-weight:600;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s,border-color .15s}
.gw-btn:hover{transform:translateY(-1px)}
.gw-btn svg{flex:none;transition:transform .15s}.gw-btn:hover svg:last-child:not(:first-child){transform:translateX(3px)}
.gw-menu{display:none;position:relative}
.gw-menu summary{display:grid;place-items:center;width:44px;height:44px;border:1px solid var(--gw-line);border-radius:999px;list-style:none;cursor:pointer}
.gw-menu summary::-webkit-details-marker{display:none}
.gw-menu ul{position:absolute;right:0;top:52px;z-index:2;min-width:200px;padding:8px;border:1px solid var(--gw-line);border-radius:16px;background:var(--gw-paper)}
.gw-menu li a{display:block;padding:12px 14px;border-radius:10px;color:inherit;font-size:16px;font-weight:600;text-decoration:none}
.gw-hero :is(a,button,summary,input,select):focus-visible{outline:2px solid var(--gw-accent);outline-offset:3px}
.gw-hero>.gw-top{position:static;pointer-events:none}.gw-nav,.gw-board>*{pointer-events:auto}
/* Words on the glass: dark by day, cream once the mood has turned the sun down. */
.gw-hero{--gw-on:var(--gw-dark)}.gw-hero[data-dim]{--gw-on:var(--gw-cream)}.gw-hero :is(.gw-kicker,.gw-title,.gw-store,.gw-rail a,.gw-lamps button){transition:color .15s,background-color .15s}
.gw-hero{container-type:inline-size;--gw-k:calc(100cqw/1600);min-height:max(clamp(640px,100svh,1400px),54vw)}
.gw-nav{position:relative;padding-top:calc(var(--gw-u)*1.6)}
.gw-brand{font-family:var(--gw-script);font-size:max(30px,calc(var(--gw-u)*2.9));font-weight:700;letter-spacing:-.01em}
.gw-nav>nav{flex:1;margin-left:calc(var(--gw-u)*3.4);padding-left:calc(var(--gw-u)*3.6);border-left:1px solid var(--gw-line)}
.gw-links{gap:calc(var(--gw-u)*3.4)}
.gw-links a{position:relative;height:44px;font-size:max(16px,calc(var(--gw-u)*1.24));font-weight:500}
.gw-links a::after{content:"";position:absolute;left:-6px;right:-6px;bottom:0;height:2px;border-radius:9px;background:var(--gw-accent);transform:scaleX(0);transition:transform .15s}
.gw-links a:hover::after{transform:scaleX(.5)}.gw-links a[aria-current=page]::after{transform:none}
.gw-links li:last-child{margin-left:calc(var(--gw-u)*4.6)}
.gw-icon{position:relative;display:grid;place-items:center;width:46px;height:46px;padding:0;border:0;border-radius:999px;background:none;color:inherit;cursor:pointer;transition:background-color .15s}.gw-icon:hover{background:rgba(255,245,228,.18)}
.gw-icon b{position:absolute;right:6px;top:6px;width:11px;height:11px;border-radius:9px;background:#F08A2C}
.gw-kicker{margin:0;font-weight:600;letter-spacing:.22em;text-transform:uppercase;white-space:nowrap;color:var(--gw-on)}
.gw-word{display:block;color:var(--gw-cream);filter:drop-shadow(0 .5cqw .6cqw rgba(48,62,32,.42))}
.gw-word:not(svg){margin:0;font-family:var(--gw-script);font-weight:700;line-height:1}
.gw-title{margin:0;font-weight:500;text-wrap:balance;color:var(--gw-on)}
.gw-olive{background:linear-gradient(#3B4A28,#263218);color:var(--gw-cream)}.gw-olive:hover{background:#4A5B34}
.gw-store{display:flex;align-items:center;margin:0;color:var(--gw-on);font-weight:600}.gw-store a{color:inherit;text-decoration:none}.gw-store a:hover{text-decoration:underline}
.gw-store .gw-icon[aria-pressed=true] svg{fill:currentColor}
.gw-rail,.gw-moods,.gw-lamps{margin:0;padding:0;list-style:none}
.gw-rail a{display:grid;place-items:center;color:var(--gw-on);transition:background-color .15s}
.gw-moods button{display:grid;align-content:center;justify-items:center;gap:6px;border:0;background:rgba(255,226,196,.24);color:var(--gw-cream);font:600 13px/1.1 var(--gw-sans);cursor:pointer;transition:background-color .15s,color .15s}
.gw-moods button:hover{background:rgba(255,226,196,.38)}.gw-moods button[aria-pressed=true]{background:var(--gw-cream);color:var(--gw-dark)}
.gw-lamps button{border:0;background:none;color:var(--gw-on);font-family:inherit;text-align:left;cursor:pointer}
.gw-lamps b,.gw-lamps span{display:flex;gap:1.5em;white-space:nowrap}
.gw-round{display:grid;place-items:center;border:0;border-radius:99px;background:var(--gw-cream);color:var(--gw-dark);cursor:pointer;transition:background-color .15s}.gw-round:hover{background:#fff}.gw-round:first-of-type svg{transform:scaleX(-1)}
@media (min-width:1200px) and (min-aspect-ratio:10/9){
.gw-board{position:absolute;z-index:1;left:calc(185*var(--gw-k));bottom:calc(182*var(--gw-k));width:calc(1229*var(--gw-k));height:calc(573*var(--gw-k))}
.gw-board>*,.gw-words>*{position:absolute;margin:0}
.gw-rail{left:0;top:calc(46*var(--gw-k));display:grid;justify-items:center;gap:calc(16*var(--gw-k));width:calc(130*var(--gw-k))}
.gw-rail a{width:calc(64*var(--gw-k));height:calc(64*var(--gw-k));border-radius:calc(20*var(--gw-k))}.gw-rail a:hover{background:rgba(255,255,240,.5)}.gw-rail a[aria-current]{background:linear-gradient(#3B4A28,#263218);color:var(--gw-cream)}
.gw-rail svg{width:calc(30*var(--gw-k));height:auto}
.gw-words>.gw-kicker{left:calc(196*var(--gw-k));top:calc(80*var(--gw-k));font-size:calc(13.6*var(--gw-k));letter-spacing:.15em}
.gw-words>.gw-word{left:calc(196*var(--gw-k));top:calc(78*var(--gw-k));width:calc(424*var(--gw-k))}
.gw-words>.gw-word:not(svg){width:auto;top:calc(100*var(--gw-k));font-size:calc(190*var(--gw-k))}
.gw-words>.gw-title{left:calc(352*var(--gw-k));top:calc(254*var(--gw-k));width:calc(250*var(--gw-k));font-size:calc(18.5*var(--gw-k));line-height:1.2}
.gw-words>.gw-btn{left:calc(334*var(--gw-k));top:calc(318*var(--gw-k));width:calc(222*var(--gw-k));height:calc(52*var(--gw-k));padding:0;font-size:calc(17.5*var(--gw-k))}
.gw-store{right:calc(290*var(--gw-k));top:calc(54*var(--gw-k));gap:calc(6*var(--gw-k));font-size:calc(17*var(--gw-k))}
.gw-store svg{width:calc(24*var(--gw-k));height:auto}.gw-store .gw-icon{width:calc(42*var(--gw-k));height:calc(42*var(--gw-k))}
.gw-moods{left:calc(1000*var(--gw-k));top:calc(64*var(--gw-k));display:grid;grid-template-columns:repeat(2,calc(78*var(--gw-k)));gap:calc(16*var(--gw-k)) calc(20*var(--gw-k))}
.gw-moods button{width:100%;height:calc(70*var(--gw-k));border-radius:calc(16*var(--gw-k));font-size:max(11px,calc(13.5*var(--gw-k)))}.gw-moods svg{width:calc(28*var(--gw-k));height:auto}
.gw-lamps li{position:absolute;top:calc(498*var(--gw-k));width:max-content}
.gw-lamps li:nth-child(1){left:calc(212*var(--gw-k))}.gw-lamps li:nth-child(2){left:calc(488*var(--gw-k))}.gw-lamps li:nth-child(3){left:calc(712*var(--gw-k))}.gw-lamps li:nth-child(4){left:calc(960*var(--gw-k))}
.gw-lamps{inset:0;pointer-events:none}.gw-lamps button{width:100%;padding:calc(3*var(--gw-k)) calc(8*var(--gw-k));border-radius:calc(10*var(--gw-k));pointer-events:auto;transition:background-color .15s}.gw-lamps button:hover{background:rgba(255,255,240,.3)}.gw-lamps button[aria-pressed=true]{background:rgba(255,255,240,.55)}
.gw-lamps b{font-size:calc(19*var(--gw-k));line-height:1.3}.gw-lamps span{font-size:max(12px,calc(15*var(--gw-k)));font-weight:500;line-height:1.4}.gw-lamps span em{font-style:normal;font-weight:700}
.gw-lamps li:nth-child(4) button{color:var(--gw-cream)}.gw-lamps li:nth-child(4) button:hover{background:rgba(255,226,196,.16)}.gw-lamps li:nth-child(4) button[aria-pressed=true]{background:rgba(255,226,196,.28)}
.gw-round{top:calc(424*var(--gw-k));width:calc(38*var(--gw-k));height:calc(38*var(--gw-k))}.gw-round:first-of-type{left:calc(158*var(--gw-k))}.gw-round:last-of-type{left:calc(1130*var(--gw-k))}.gw-round svg{width:calc(18*var(--gw-k));height:auto}
}
@media (max-width:1199.98px),(max-aspect-ratio:9.99/9){
.gw-hero{min-height:max(100svh,844px)}.gw-nav{padding-block:14px 0;gap:4px}.gw-brand{margin-right:auto}.gw-nav>nav{display:none}.gw-menu{display:block;margin-left:6px}.gw-menu ul{color:var(--gw-cream)}
.gw-board{position:relative;z-index:1;width:min(calc(100% - 40px),560px);margin:18px auto 0;padding:26px 24px 22px;border:1px solid rgba(255,255,240,.6);border-radius:30px;background:linear-gradient(#C3CCB2,#A9B596)}
.gw-rail,.gw-lamps,.gw-round{display:none}.gw-kicker{font-size:12.5px}.gw-word{width:min(250px,64%);margin:-4px 0 0 -6px}.gw-word:not(svg){font-size:84px;width:auto}
.gw-title{max-width:15em;margin-top:6px;font-size:18px;line-height:1.3}.gw-words .gw-btn{height:50px;margin-top:16px}
.gw-store{position:absolute;right:16px;top:14px}.gw-store>a:first-child{display:none}
.gw-moods{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin-top:20px}.gw-moods button{width:100%;height:58px;padding:0;border-radius:14px;background:#A9552A;font-size:11.5px}.gw-moods button:hover{background:#B9622F}.gw-moods svg{width:22px;height:22px}
}
@media (min-width:1000px) and (max-width:1199.98px) and (orientation:landscape){.gw-board{width:390px;margin-left:4vw}}
@media (max-width:1000px){.gw-nav,.gw-main{padding-inline:max(20px,3vw)}.gw-nav{gap:10px}.gw-brand{margin-right:auto}.gw-nav .gw-btn+.gw-btn{margin-left:0}}
@media (prefers-reduced-motion:reduce){.gw-hero :is(a,button,svg){transition:none}.gw-btn:hover,.gw-btn:hover svg{transform:none!important}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

/** 24 × 24 line icons. Add your own paths and use them by name. */
const ICONS = {
  search: "M10.8 17.6a6.8 6.8 0 1 0 0-13.6 6.8 6.8 0 0 0 0 13.6ZM16 16l4.6 4.6",
  bag: "M5 8h14l1 12H4ZM8.5 8V7a3.5 3.5 0 0 1 7 0v1",
  heart: "M12 20S4 15.2 4 9.6A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8 2.6C20 15.2 12 20 12 20Z",
  lamp: "M8 4h8l3.5 9h-15ZM12 13v7.5M8 20.5h8",
  mountain: "m2.5 19.5 6.6-12 4.2 7.2 2.4-3.8 5.8 8.6Z",
  chair: "M7 4h9l1 8H8ZM6 12h12v4H6ZM7.5 16v4.5M16.5 16v4.5",
  half: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 3v18",
  drop: "M12 21c-3.8 0-6-2.7-6-6C6 11 12 3.5 12 3.5S18 11 18 15c0 3.3-2.2 6-6 6Z",
  down: "M12 4v12M7 11.5l5 5 5-5M4.5 20.5h15",
  sunset: "M3 18.5h18M6 15a6 6 0 0 1 12 0M12 3.5v3M4.5 8l2 1.8M19.5 8l-2 1.8",
  sun: "M12 16.2a4.2 4.2 0 1 0 0-8.4 4.2 4.2 0 0 0 0 8.4ZM12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3 7 7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7",
  leaf: "M5 19C4 10 9 4.5 20 4c.4 10-5 15.6-13 14M5 20c2-5 5-8 9-10",
  sliders: "M7 3.5v6M7 14v6.5M12 3.5v9M12 17v3.5M17 3.5v3M17 11v9.5M4.8 11.8h4.4M9.8 14.8h4.4M14.8 8.8h4.4",
  moon: "M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z",
};
const Icon = ({ name, size = 22 }: { name: keyof typeof ICONS; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>
);

const MOODS: Mood[] = [
  { name: "Warm", icon: "sunset", lamp: 1.1, sun: 0.7, light: "#FFB268" },
  { name: "Bright", icon: "sun", lamp: 1, sun: 1, light: "#FFD9A0" },
  { name: "Mood", icon: "half", lamp: 1.2, sun: 0.15, light: "#FF9A5A" },
  { name: "Nature", icon: "leaf", lamp: 0.5, sun: 1.5, light: "#FFF0BE" },
  { name: "Focus", icon: "sliders", lamp: 1.6, sun: 0.62, light: "#FFF6E6" },
  { name: "Relax", icon: "moon", lamp: 0.65, sun: 0, light: "#FFB070" },
];
const RAIL = [["Lamps", "lamp"], ["Outdoor", "mountain"], ["Seating", "chair"], ["Shades", "half"], ["Bulbs", "drop"], ["Downloads", "down"]] as const;

/** "glow", written by hand in one line: original lettering, so it can ship with your site. */
const Glow = () => (
  <svg className="gw-word" viewBox="-6 -12 470 262" fill="none" stroke="currentColor" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M130 88C116 62 80 60 56 84 30 110 26 148 48 158 76 168 112 134 130 88 121 130 106 176 88 208 70 238 34 246 26 226 18 206 42 182 78 168 118 152 156 136 182 108 212 76 236 40 230 14 225-6 204-2 192 22 176 56 164 104 170 134 174 158 198 158 218 143 226 137 232 130 236 122M290 80C264 68 234 96 231 124 229 150 250 162 272 152 298 140 312 106 296 84 289 75 279 80 284 91 292 106 320 102 344 84 335 108 324 134 333 148 344 162 366 148 379 127 387 113 393 98 398 84 391 108 382 136 393 150 406 162 430 144 443 116 451 98 451 82 440 70" /></svg>
);

const Chevron = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
);

/** On a wide screen the words lie on the board that the scene draws; on a narrow one the board is this page's own. */
const WIDE = "(min-width:1200px) and (min-aspect-ratio:10/9)";
const watch = (run: () => void) => {
  const m = matchMedia(WIDE);
  m.addEventListener("change", run);
  return () => m.removeEventListener("change", run);
};

export default function GlowHero({
  brand = "Glimmora",
  links = [{ label: "Lights", href: "#lights" }, { label: "Collections", href: "#collections" }, { label: "Spaces", href: "#spaces" }, { label: "About", href: "#about" }],
  current = "Lights",
  kicker = "Modern lighting",
  word = "glow",
  title = "Thoughtful lighting for warmer, brighter spaces.",
  cta = { label: "Explore collection", href: "#collection" },
  store = { label: "Glimmora store", href: "#store" },
  moods = MOODS,
  mood = 1,
  lamps = [
    { name: "Plush", text: "Ambient sphere", price: "₹2,680" },
    { name: "Spectra", text: "Open globe", price: "₹3,240" },
    { name: "Prism", text: "Cut crystal drop", price: "₹5,940" },
    { name: "Amber", text: "Hand-blown", price: "₹6,840" },
  ],
  scene,
}: GlowHeroProps) {
  const [at, setAt] = useState(mood), [pick, setPick] = useState(-1), [liked, setLiked] = useState(false);
  const board = useSyncExternalStore(watch, () => matchMedia(WIDE).matches, () => true);
  const now = moods[at], n = lamps.length, step = (by: number) => setPick(pick < 0 ? (by > 0 ? 0 : n - 1) : (pick + by + n) % n);
  return (
    <section className="gw-hero" aria-labelledby="gw-title" data-dim={now.sun < 0.3 && board ? "" : undefined}>
      <style>{CSS}</style>
      <div className="gw-bg"><PendantLamp className="gw-scene" panel={board} drop={board ? 0 : 180} pick={pick + 1} lamp={now.lamp} sun={now.sun} lampColor={now.light} {...scene} /></div>
      <div className="gw-veil" aria-hidden="true" />

      <div className="gw-top">
        <header className="gw-nav">
          <a className="gw-brand" href="#">{brand}</a>
          <nav aria-label="Main">
          <ul className="gw-links">
            {links.map((l) => <li key={l.label}><a href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</a></li>)}
          </ul>
          </nav>
          <a className="gw-icon" href="#search" aria-label="Search"><Icon name="search" size={28} /></a>
          <a className="gw-icon" href="#bag" aria-label="Bag, 1 item"><Icon name="bag" size={29} /><b /></a>
        <details className="gw-menu">
          <summary aria-label="Menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg></summary>
          <ul>{links.map((l) => <li key={l.label}><a href={l.href}>{l.label}</a></li>)}</ul>
        </details>
        </header>

        <div className="gw-board">
          <ul className="gw-rail" aria-label="Departments">
            {RAIL.map(([name, icon], i) => <li key={name}><a href={`#${name.toLowerCase()}`} aria-label={name} aria-current={i ? undefined : "true"}><Icon name={icon} /></a></li>)}
          </ul>
          <div className="gw-words">
            <p className="gw-kicker">{kicker}</p>
            {word === "glow" ? <Glow /> : <p className="gw-word" aria-hidden="true">{word}</p>}
            <h1 className="gw-title" id="gw-title">{title}</h1>
            <a className="gw-btn gw-olive" href={cta.href}>{cta.label}<Arrow /></a>
          </div>
          {store && <p className="gw-store"><a href={store.href}>{store.label}</a><a className="gw-icon" href={store.href} aria-label="Shop"><Icon name="bag" /></a><button type="button" className="gw-icon" aria-label="Save" aria-pressed={liked} onClick={() => setLiked(!liked)}><Icon name="heart" /></button></p>}
          <ul className="gw-moods" aria-label="Light">
            {moods.map((m, i) => <li key={m.name}><button type="button" aria-pressed={i === at} onClick={() => setAt(i)}><Icon name={m.icon} size={26} />{m.name}</button></li>)}
          </ul>
          <button type="button" className="gw-round" aria-label="Previous lamp" onClick={() => step(-1)}><Chevron /></button>
          <ul className="gw-lamps">
            {lamps.map((l, i) => <li key={l.name}><button type="button" aria-pressed={i === pick} onClick={() => setPick(i === pick ? -1 : i)}><b>{l.name}</b><span>{l.text}<em>{l.price}</em></span></button></li>)}
          </ul>
          <button type="button" className="gw-round" aria-label="Next lamp" onClick={() => step(1)}><Chevron /></button>
        </div>
      </div>
    </section>
  );
}
