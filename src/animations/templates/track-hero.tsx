"use client";
// AsciiUI · Track hero · https://asciiui.site/templates/track-hero
// MIT licence. Free for personal and commercial use. No credit needed.

import { useState, type CSSProperties } from "react";
import TrackBike, { type TrackBikeProps } from "../pieces/track-bike";

// A full hero section for one product: a round logo, navigation with a drop-down menu, a garage pill, a spaced series
// title, a wind reading, the model and its price, a compass, a table of specs, three finishes and a wind ruler, around
// the Track bike scene. The ruler and the finishes drive the scene. Plain CSS in a <style> tag (every class starts
// with "tk-"), so it needs no CSS framework. Change the words and links with props; the colours are CSS variables on
// .tk-hero.

type Link = { label: string; href: string };
/** A link with a menu shows it on hover and on keyboard focus. */
type NavLink = Link & { menu?: Link[] };
/** A wind on the ruler: its Beaufort force, its name and speed, and where it blows from, in degrees. */
type Wind = { force: number; name: string; speed: string; from: number };
/** A finish of the bike: the scene's finish, the colour of its swatch and what the specs say about the rims. */
type Finish = { name: string; value: "chrome" | "gold" | "black"; swatch: string; rims: string };

export type TrackHeroProps = {
  brand?: string;
  links?: NavLink[];
  /** The pill at the right of the navigation. */
  garage?: Link & { count: number };
  /** The series: in the title, and as the giant word on the wall. */
  series?: string;
  model?: { name: string; text: string };
  /** The big button, with the price in it. */
  price?: Link & { amount: string };
  /** The ruler, from calm to storm. */
  winds?: Wind[];
  /** Which wind to start with, counted from 0. */
  wind?: number;
  /** Rows of the table. The rims come from the finish. */
  specs?: [string, string][];
  finishes?: Finish[];
  /** Props for the scene behind: wind, finish, word, paint, wall colour. */
  scene?: Partial<TrackBikeProps>;
};

const CSS = `
.tk-hero{--tk-paper:#F8E9E0;--tk-ink:#17110F;--tk-ink-2:#655853;--tk-accent:#96131A;--tk-line:rgba(23,17,15,.2);--tk-condensed:"Helvetica Neue",Bahnschrift,"Roboto Condensed","Arial Narrow",Arial,sans-serif;--tk-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--tk-u:clamp(9px,min(1vw,1.6svh),22px);
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,1400px);display:flex;flex-direction:column;background:var(--tk-paper);color:var(--tk-ink);font-family:var(--tk-sans);-webkit-font-smoothing:antialiased}
.tk-hero *{box-sizing:border-box}
/* The scene, its veil, the words, then its Pause button: the button stays in reach, and the pointer reaches the scene between the words. */
.tk-hero>*{position:relative;z-index:1}
.tk-bg,.tk-veil{position:absolute;inset:0;z-index:auto}.tk-scene{height:100%}
.tk-bg button[aria-label$=" animation"]{background:rgba(23,17,15,.78)!important;color:#F8E9E0!important;border:1px solid rgba(248,233,224,.34)!important;z-index:2!important;border-radius:999px!important;padding:5px 12px!important}
.tk-veil{pointer-events:none;background:radial-gradient(ellipse 22% 40% at 9% 60%,rgba(248,233,224,.9),rgba(248,233,224,0)),radial-gradient(ellipse 18% 44% at 92% 58%,rgba(248,233,224,.9),rgba(248,233,224,0))}
.tk-main{pointer-events:none}.tk-main>*{pointer-events:auto}
.tk-nav{z-index:3;display:flex;align-items:center;width:100%;max-width:calc(var(--tk-u)*100);margin:0 auto;padding:calc(var(--tk-u)*1.5) max(20px,calc(var(--tk-u)*5.4)) 0}
.tk-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-weight:700;text-decoration:none;white-space:nowrap}
.tk-links,.tk-menu ul{margin:0;padding:0;list-style:none}
.tk-links{display:flex;align-items:center}
.tk-links a{display:inline-flex;align-items:center;gap:7px;color:inherit;text-decoration:none;white-space:nowrap;transition:color .15s,background-color .15s}
.tk-btn{display:inline-flex;align-items:center;justify-content:center;gap:11px;height:max(46px,calc(var(--tk-u)*3.8));padding:0 calc(var(--tk-u)*2);border:1px solid transparent;border-radius:999px;font-size:max(15px,calc(var(--tk-u)*1.2));font-weight:600;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s,border-color .15s}
.tk-btn:hover{transform:translateY(-1px)}
.tk-btn svg{flex:none;transition:transform .15s}.tk-btn:hover svg:last-child:not(:first-child){transform:translateX(3px)}
.tk-menu{display:none;position:relative}
.tk-menu summary{display:grid;place-items:center;width:44px;height:44px;border:1px solid var(--tk-line);border-radius:999px;list-style:none;cursor:pointer}
.tk-menu summary::-webkit-details-marker{display:none}
.tk-menu ul{position:absolute;right:0;top:52px;z-index:2;min-width:200px;padding:8px;border:1px solid var(--tk-line);border-radius:16px;background:var(--tk-paper)}
.tk-menu li a{display:block;padding:12px 14px;border-radius:10px;color:inherit;font-size:16px;font-weight:600;text-decoration:none}
.tk-hero :is(a,button,summary,input,select):focus-visible{outline:2px solid var(--tk-accent);outline-offset:3px}
.tk-links li{position:relative}
.tk-links ul{position:absolute;left:50%;top:calc(100% + 8px);z-index:2;min-width:190px;margin:0;padding:8px;list-style:none;border:1px solid var(--tk-line);border-radius:16px;background:var(--tk-paper);opacity:0;visibility:hidden;transform:translate(-50%,-4px);transition:opacity .15s,transform .15s,visibility .15s}
.tk-links ul::before{content:"";position:absolute;inset:-14px 0 100%}
.tk-links li:hover>ul,.tk-links li:focus-within>ul{opacity:1;visibility:visible;transform:translate(-50%,0);transition:opacity .15s,transform .15s}
.tk-links ul a{display:block;height:auto;padding:11px 14px;border-radius:10px;font-size:15px}
.tk-links li>a svg{transition:transform .15s}.tk-links li:hover>a svg{transform:rotate(180deg)}
.tk-nav{padding-top:calc(var(--tk-u)*1.5)}
.tk-brand{gap:calc(var(--tk-u)*1);font-family:var(--tk-condensed);font-stretch:condensed;font-size:max(28px,calc(var(--tk-u)*2.6));letter-spacing:.02em}
.tk-nav>nav{flex:1;display:flex;justify-content:center}
.tk-links{gap:calc(var(--tk-u)*4.8)}
.tk-links a{height:40px;font-size:max(16px,calc(var(--tk-u)*1.3));font-weight:600}.tk-links a:hover{color:var(--tk-accent)}
.tk-red{background:linear-gradient(#A5151C,#86101A);color:#FFF3EC}.tk-red:hover{background:#B41C24}
.tk-red b{display:inline-flex;align-items:center;height:max(32px,calc(var(--tk-u)*2.5));padding:0 .8em;border-radius:999px;background:rgba(255,140,130,.26);font-weight:600}
.tk-nav .tk-btn{height:max(44px,calc(var(--tk-u)*3.4));padding:0 calc(var(--tk-u)*.7) 0 calc(var(--tk-u)*1.6)}
.tk-title{display:flex;align-items:center;justify-content:center;gap:calc(var(--tk-u)*2.2);margin:calc(var(--tk-u)*5.3) 20px 0;font-size:max(14px,calc(var(--tk-u)*1.2));font-weight:500;letter-spacing:.34em;text-transform:uppercase;white-space:nowrap}
.tk-title span{margin-right:-.34em}
.tk-title::before,.tk-title::after{content:"";width:calc(var(--tk-u)*7.6);height:1px;background:linear-gradient(90deg,rgba(176,24,32,.15),#B01820)}.tk-title::after{transform:scaleX(-1)}
.tk-main{flex:1;display:flex;align-items:flex-end;justify-content:space-between;gap:24px;width:100%;max-width:calc(var(--tk-u)*100);margin:0 auto;padding:calc(var(--tk-u)*2) max(20px,calc(var(--tk-u)*5)) calc(var(--tk-u)*12)}
.tk-force{display:flex;align-items:center;gap:calc(var(--tk-u)*1.3);margin:0;font-size:max(16px,calc(var(--tk-u)*1.5));line-height:1.45;color:var(--tk-ink-2)}
.tk-force b{min-width:.44em;font-family:var(--tk-condensed);font-stretch:condensed;font-size:calc(var(--tk-u)*9.4);line-height:.78;letter-spacing:-.02em;color:#8E1219}
.tk-force strong{display:block;font-size:1.12em;font-weight:700;letter-spacing:-.01em;color:var(--tk-ink)}
.tk-main hr{width:50px;height:2px;margin:calc(var(--tk-u)*1.9) 0;border:0;background:#B9242A}
.tk-main h2{margin:0;font-size:max(24px,calc(var(--tk-u)*2.05));font-weight:700;letter-spacing:-.02em}
.tk-main h2+p{margin:calc(var(--tk-u)*.6) 0 0;font-size:max(16px,calc(var(--tk-u)*1.26));color:var(--tk-ink-2)}
.tk-actions{display:flex;align-items:center;gap:calc(var(--tk-u)*.8);margin:calc(var(--tk-u)*2.5) 0 0 calc(var(--tk-u)*-1.1)}
.tk-actions .tk-btn{height:max(54px,calc(var(--tk-u)*4.1));padding:0 calc(var(--tk-u)*1.3) 0 calc(var(--tk-u)*1.6);gap:9px}
.tk-actions .tk-btn svg{box-sizing:content-box;padding-left:12px;border-left:1px solid rgba(255,190,180,.5)}
.tk-save{display:grid;place-items:center;width:max(48px,calc(var(--tk-u)*3.5));aspect-ratio:1;border:1px solid var(--tk-ink);border-radius:999px;background:none;color:inherit;cursor:pointer;transition:background-color .15s}
.tk-save:hover{background:rgba(255,255,255,.6)}.tk-save[aria-pressed=true] svg{fill:currentColor}
.tk-right{flex:none;width:max(210px,calc(var(--tk-u)*13.8))}
.tk-compass{display:flex;align-items:center;justify-content:space-between;padding:0 calc(var(--tk-u)*.8) 0 calc(var(--tk-u)*1.8)}
.tk-compass p{margin:0;font-size:max(15px,calc(var(--tk-u)*1.25));font-weight:500;text-align:center}
.tk-compass b{display:block;min-width:1.4em;font-family:var(--tk-condensed);font-stretch:condensed;font-size:calc(var(--tk-u)*4.1);line-height:1;letter-spacing:-.01em}
.tk-compass svg{width:calc(var(--tk-u)*7);height:auto;overflow:visible}.tk-needle{transform-origin:50px 50px;transition:transform .7s cubic-bezier(.3,1.5,.5,1)}
.tk-specs{margin:calc(var(--tk-u)*1.2) 0 0;border-top:1px solid var(--tk-line);font-size:max(14.5px,calc(var(--tk-u)*1.18))}
.tk-specs div{display:flex;justify-content:space-between;padding:calc(var(--tk-u)*.62) 0;border-bottom:1px solid var(--tk-line)}
.tk-specs dt{color:#463B37}.tk-specs dd{margin:0;font-weight:600}
.tk-finish{display:flex;align-items:center;justify-content:space-between;margin-top:calc(var(--tk-u)*1.2);font-size:max(14.5px,calc(var(--tk-u)*1.18));font-weight:600}
.tk-finish div{display:flex;gap:calc(var(--tk-u)*.55)}
.tk-finish button{display:grid;place-items:center;width:max(34px,calc(var(--tk-u)*2.6));aspect-ratio:1;padding:3px;border:2px solid transparent;border-radius:999px;background:none;cursor:pointer;transition:border-color .15s}
.tk-finish button::before{content:"";width:100%;height:100%;border-radius:999px;background:var(--tk-swatch)}
.tk-finish button:hover{border-color:rgba(150,19,26,.4)}.tk-finish button[aria-pressed=true]{border-color:var(--tk-accent)}
.tk-ruler{position:absolute;left:50%;bottom:calc(var(--tk-u)*2.1);display:flex;align-items:center;gap:calc(var(--tk-u)*2.2);transform:translateX(-50%)}
.tk-ruler>button{display:grid;place-items:center;width:max(44px,calc(var(--tk-u)*3.1));aspect-ratio:1;border:1px solid var(--tk-ink);border-radius:999px;background:none;color:inherit;cursor:pointer;transition:background-color .15s}
.tk-ruler>button:first-child svg{transform:scaleX(-1)}.tk-ruler>button:hover:not(:disabled){background:rgba(255,255,255,.65)}.tk-ruler>button:disabled{opacity:.35;cursor:default}
.tk-ruler ol{display:flex;margin:0;padding:0;list-style:none}
.tk-ruler li{position:relative;padding-bottom:18px}
.tk-ruler li button{display:grid;place-items:center;width:max(44px,calc(var(--tk-u)*4.6));height:max(32px,calc(var(--tk-u)*2.5));padding:0;border:0;background:none;color:inherit;font:500 max(15px,calc(var(--tk-u)*1.2))/1 var(--tk-sans);cursor:pointer}
.tk-ruler li span{display:grid;place-items:center;min-width:max(32px,calc(var(--tk-u)*2.3));height:max(32px,calc(var(--tk-u)*2.3));border-radius:9px;transition:background-color .15s}
.tk-ruler li button:hover span{background:rgba(150,19,26,.14)}.tk-ruler li button[aria-pressed=true] span{background:var(--tk-accent);color:#FFF3EC;font-weight:700}
.tk-ruler li::before,.tk-ruler li::after,.tk-ruler li button::after{content:"";position:absolute;bottom:0;width:1px;height:8px;background:rgba(23,17,15,.55)}
.tk-ruler li button::after{left:50%;height:15px;background:var(--tk-ink)}.tk-ruler li::before{left:0}.tk-ruler li:last-child::after{right:0}.tk-ruler li:not(:last-child)::after{display:none}
@media (max-width:1199px) and (orientation:landscape){.tk-main{padding-inline:28px}.tk-right{width:204px}.tk-actions{margin-left:0}.tk-actions{gap:6px}.tk-actions .tk-btn{gap:6px;height:46px;padding:0 8px 0 14px;font-size:13.5px}.tk-save{width:44px}}
@media (max-width:1000px){.tk-nav>nav,.tk-right{display:none}.tk-menu{display:block}}
@media (min-width:1001px) and (min-aspect-ratio:9/8){.tk-title{position:absolute;left:0;right:0;bottom:min(50.4vw,calc(100% - var(--tk-u)*7.9));margin:0}}
@media (max-width:640px),(max-width:1000px) and (orientation:portrait){.tk-title{gap:12px;margin-top:26px;letter-spacing:.24em}.tk-title::before,.tk-title::after{width:34px}.tk-main{flex:none;padding-block:24px 0}.tk-force b{font-size:92px}.tk-main hr{margin:18px 0}.tk-actions{margin:20px 0 0}.tk-ruler{position:static;justify-content:center;gap:8px;margin:18px 0 404px;transform:none}.tk-ruler li button{width:42px}.tk-veil{background:linear-gradient(180deg,rgba(248,233,224,.82) 44%,rgba(248,233,224,0) 56%)}}
/* On a small screen held sideways there is only one column of words, so the scene moves over to make room. */
@media (max-width:1000px) and (orientation:landscape){.tk-bg{left:15%}.tk-bg div{background:none!important}.tk-bg canvas{-webkit-mask-image:linear-gradient(90deg,#0000,#000 16%);mask-image:linear-gradient(90deg,#0000,#000 16%)}}
/* On very wide screens the scene keeps its framing in the middle, and its sides fade into the background. */
@media (min-aspect-ratio:2/1) and (min-height:640px){.tk-bg,.tk-veil{left:50%;right:auto;width:calc(clamp(640px,100svh,1400px)*1.78);transform:translateX(-50%)}.tk-bg div{background:none!important}.tk-bg canvas,.tk-veil{-webkit-mask-image:linear-gradient(90deg,#0000,#000 18%,#000 82%,#0000);mask-image:linear-gradient(90deg,#0000,#000 18%,#000 82%,#0000)}}
@media (max-width:1000px){.tk-nav,.tk-main{padding-inline:max(20px,3vw)}.tk-nav{gap:10px}.tk-brand{margin-right:auto}.tk-nav .tk-btn+.tk-btn{margin-left:0}}
@media (prefers-reduced-motion:reduce){.tk-hero :is(a,button,svg){transition:none}.tk-btn:hover,.tk-btn:hover svg{transform:none!important}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

const Down = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 9 7 7 7-7" /></svg>
);

/** 24 × 24 line icons. Add your own paths and use them by name. */
const ICONS = {
  bookmark: "M6.5 4h11v16.5L12 16.5l-5.5 4Z",
};
const Icon = ({ name, size = 22 }: { name: keyof typeof ICONS; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>
);

const WINDS: Wind[] = [
  { force: 2, name: "Light breeze", speed: "6–11 km/h", from: 225 },
  { force: 7, name: "Near gale", speed: "50–61 km/h", from: 315 },
  { force: 9, name: "Strong gale", speed: "75–88 km/h", from: 360 },
  { force: 10, name: "Storm", speed: "89–102 km/h", from: 405 },
  { force: 12, name: "Hurricane", speed: "118+ km/h", from: 495 },
];
const FINISHES: Finish[] = [
  { name: "Chrome", value: "chrome", swatch: "radial-gradient(circle at 36% 30%,#fff,#C9C7C6 45%,#8E8B8A)", rims: "Polished alloy" },
  { name: "Gold", value: "gold", swatch: "radial-gradient(circle at 36% 30%,#FFF2C4,#D9AE54 48%,#A67C28)", rims: "Gold anodised" },
  { name: "Black", value: "black", swatch: "radial-gradient(circle at 36% 30%,#6A6664,#221E1D 52%,#0E0C0C)", rims: "Black anodised" },
];
const POINTS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

export default function TrackHero({
  brand = "VELORN",
  links = [
    { label: "Bikes", href: "#bikes", menu: [{ label: "Track", href: "#track" }, { label: "Road", href: "#road" }, { label: "City", href: "#city" }] },
    { label: "Specs", href: "#specs" },
    { label: "Find your size", href: "#size" },
  ],
  garage = { label: "Garage", href: "#garage", count: 1 },
  series = "Tempo",
  model = { name: "Keirin track", text: "One gear. No brakes. No opinions." },
  price = { label: "In your garage", href: "#buy", amount: "€3,800" },
  winds = WINDS,
  wind = 2,
  specs = [["Weight", "6.7 kg"], ["Tyres", "23 mm"], ["Pressure", "9.5 bar"]],
  finishes = FINISHES,
  scene,
}: TrackHeroProps) {
  const [at, setAt] = useState(wind), [paint, setPaint] = useState(0), [saved, setSaved] = useState(false);
  const now = winds[at], finish = finishes[paint], from = now.from % 360;
  return (
    <section className="tk-hero" aria-labelledby="tk-title">
      <style>{CSS}</style>
      <div className="tk-bg"><TrackBike className="tk-scene" word={series} wind={now.force} finish={finish.value} {...scene} /></div>
      <div className="tk-veil" aria-hidden="true" />

      <header className="tk-nav">
        <a className="tk-brand" href="#">
          <svg width="46" height="46" viewBox="0 0 46 46" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true"><circle cx="23" cy="23" r="21.5" /><path fill="currentColor" stroke="none" d="M6 14.5c6.5-.5 11.5.5 14.5 3l2.5 3 2.5-3c3-2.5 8-3.5 14.5-3-3.5 5-8 8-13 9l-1.5 9L23 37l-2.5-4.5-1.5-9c-5-1-9.5-4-13-9Z" /></svg>
          {brand}
        </a>
        <nav aria-label="Main">
          <ul className="tk-links">
            {links.map((l) => (
              <li key={l.label}>
                <a href={l.href}>{l.label}{l.menu && <Down />}</a>
                {l.menu && <ul>{l.menu.map((m) => <li key={m.label}><a href={m.href}>{m.label}</a></li>)}</ul>}
              </li>
            ))}
          </ul>
        </nav>
        <a className="tk-btn tk-red" href={garage.href}>{garage.label}<b>{garage.count}</b></a>
        <details className="tk-menu">
          <summary aria-label="Menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg></summary>
          <ul>{links.map((l) => <li key={l.label}><a href={l.href}>{l.label}</a></li>)}</ul>
        </details>
      </header>

      <h1 className="tk-title" id="tk-title"><span>The {series} series</span></h1>

      <div className="tk-main">
        <div>
          <p className="tk-force" aria-live="polite"><b>{now.force}</b><span><strong>{now.name}</strong>{now.speed}</span></p>
          <hr />
          <h2>{model.name}</h2>
          <p>{model.text}</p>
          <div className="tk-actions">
            <a className="tk-btn tk-red" href={price.href}>{price.label}<b>{price.amount}</b><Arrow /></a>
            <button type="button" className="tk-save" aria-label="Save this bike" aria-pressed={saved} onClick={() => setSaved(!saved)}><Icon name="bookmark" size={24} /></button>
          </div>
        </div>

        <div className="tk-right">
          <div className="tk-compass">
            <p><b>{from}°</b>{POINTS[Math.round(from / 45) % 8]}</p>
            <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" role="img" aria-label={`Wind from ${from} degrees`}>
              <circle cx="50" cy="50" r="48" strokeWidth="1.2" />
              {Array.from({ length: 48 }, (_, i) => <path key={i} strokeWidth={i % 12 ? 0.8 : 1.8} d={`M50 2v${i % 12 ? (i % 2 ? 4 : 6) : 9}`} transform={`rotate(${i * 7.5} 50 50)`} />)}
              <g fill="currentColor" stroke="none" fontSize="11" fontWeight="600" textAnchor="middle"><text x="50" y="25">N</text><text x="80" y="54">E</text><text x="50" y="84">S</text><text x="20" y="54">W</text></g>
              <path className="tk-needle" style={{ transform: `rotate(${now.from}deg)` }} fill="#B01820" stroke="none" d="M50-8 60 13H40Z" />
            </svg>
          </div>
          <dl className="tk-specs">
            {([specs[0], ["Rims", finish.rims], ...specs.slice(1)] as [string, string][]).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          <div className="tk-finish">
            <span aria-live="polite">{finish.name}</span>
            <div role="group" aria-label="Finish">
              {finishes.map((f, i) => <button key={f.name} type="button" aria-label={f.name} aria-pressed={i === paint} onClick={() => setPaint(i)} style={{ "--tk-swatch": f.swatch } as CSSProperties} />)}
            </div>
          </div>
        </div>
      </div>

      <div className="tk-ruler" role="group" aria-label="Wind">
        <button type="button" aria-label="Less wind" disabled={at === 0} onClick={() => setAt(at - 1)}><Arrow /></button>
        <ol>
          {winds.map((w, i) => <li key={w.force}><button type="button" aria-label={`Force ${w.force}, ${w.name}`} aria-pressed={i === at} onClick={() => setAt(i)}><span>{w.force}</span></button></li>)}
        </ol>
        <button type="button" aria-label="More wind" disabled={at === winds.length - 1} onClick={() => setAt(at + 1)}><Arrow /></button>
      </div>
    </section>
  );
}
