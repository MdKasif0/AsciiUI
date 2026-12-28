"use client";
// AsciiUI · Fibre hero · https://asciiui.site/templates/fibre-hero
// MIT licence. Free for personal and commercial use. No credit needed.

import { useState, type CSSProperties } from "react";
import LightFibres, { type LightFibresProps } from "../pieces/light-fibres";

// A full hero section for an AI product, a lab or a studio, laid out like a magazine spread: a sunburst logo with a
// version tag, pill navigation, a staggered headline with one italic serif word, a lede, two actions, an index of
// links and a counter that switches the page between four lights, over the Light fibres scene. Plain CSS in a <style>
// tag (every class starts with "fb-"), so it needs no CSS framework. Change the words and links with props; the
// colours are CSS variables on .fb-hero.

type Link = { label: string; href: string };
/** One of the lights the counter switches between: the fibres' colour, and a deeper one for the words. */
type Light = { name: string; light: string; ink: string };

export type FibreHeroProps = {
  brand?: string;
  /** The small tag beside the logo; empty hides it. */
  version?: string;
  /** Navigation links; the one whose label matches current is shown in a pill. */
  links?: Link[];
  current?: string;
  /** The button at the right of the navigation. */
  action?: Link;
  /** The headline: two lines, the italic word, then two more. */
  title?: [string, string];
  accent?: string;
  titleEnd?: [string, string];
  lede?: string;
  cta?: Link;
  /** The outlined button; null hides it. */
  secondary?: Link | null;
  /** The lights to switch between. One hides the counter. */
  lights?: Light[];
  /** Where the round arrow at the foot goes. */
  next?: string;
  /** Props for the scene behind: flow, sway, light, air colour. */
  scene?: Partial<LightFibresProps>;
};

const CSS = `
.fb-hero{--fb-paper:#FBEEE4;--fb-ink:#15110F;--fb-ink-2:#5F5751;--fb-accent:#8F5A1C;--fb-pill:#F0DFCC;--fb-line:rgba(21,17,15,.2);--fb-serif:"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;--fb-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--fb-u:clamp(9px,min(1vw,1.6svh),22px);
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,1400px);display:flex;flex-direction:column;background:var(--fb-paper);color:var(--fb-ink);font-family:var(--fb-sans);-webkit-font-smoothing:antialiased}
.fb-hero *{box-sizing:border-box}
/* The scene, its veil, the words, then its Pause button: the button stays in reach, and the pointer reaches the scene between the words. */
.fb-hero>*{position:relative;z-index:1}
.fb-bg,.fb-veil{position:absolute;inset:0;z-index:auto}.fb-scene{height:100%}
.fb-bg button[aria-label$=" animation"]{background:rgba(21,17,15,.78)!important;color:#FBEEE4!important;border:1px solid rgba(251,238,228,.34)!important;z-index:2!important;border-radius:999px!important;padding:5px 12px!important}
.fb-veil{pointer-events:none;background:linear-gradient(180deg,rgba(251,238,228,.96),rgba(251,238,228,.86) 8%,rgba(251,238,228,0) 21%),radial-gradient(ellipse 34% 60% at 13% 50%,rgba(251,238,228,.86),rgba(251,238,228,0) 98%)}
.fb-main{pointer-events:none}.fb-main>*{pointer-events:auto}
.fb-nav{z-index:3;display:flex;align-items:center;width:100%;max-width:calc(var(--fb-u)*100);margin:0 auto;padding:calc(var(--fb-u)*1.5) max(20px,calc(var(--fb-u)*3.9)) 0}
.fb-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-weight:700;text-decoration:none;white-space:nowrap}
.fb-links,.fb-menu ul{margin:0;padding:0;list-style:none}
.fb-links{display:flex;align-items:center}
.fb-links a{display:inline-flex;align-items:center;gap:7px;color:inherit;text-decoration:none;white-space:nowrap;transition:color .15s,background-color .15s}
.fb-btn{display:inline-flex;align-items:center;justify-content:center;gap:11px;height:max(46px,calc(var(--fb-u)*3.8));padding:0 calc(var(--fb-u)*2);border:1px solid transparent;border-radius:999px;font-size:max(15px,calc(var(--fb-u)*1.2));font-weight:600;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s,border-color .15s}
.fb-btn:hover{transform:translateY(-1px)}
.fb-btn svg{flex:none;transition:transform .15s}.fb-btn:hover svg:last-child:not(:first-child){transform:translateX(3px)}
.fb-menu{display:none;position:relative}
.fb-menu summary{display:grid;place-items:center;width:44px;height:44px;border:1px solid var(--fb-line);border-radius:999px;list-style:none;cursor:pointer}
.fb-menu summary::-webkit-details-marker{display:none}
.fb-menu ul{position:absolute;right:0;top:52px;z-index:2;min-width:200px;padding:8px;border:1px solid var(--fb-line);border-radius:16px;background:var(--fb-paper)}
.fb-menu li a{display:block;padding:12px 14px;border-radius:10px;color:inherit;font-size:16px;font-weight:600;text-decoration:none}
.fb-hero :is(a,button,summary,input,select):focus-visible{outline:2px solid var(--fb-accent);outline-offset:3px}
.fb-nav{padding-top:calc(var(--fb-u)*1.7)}
.fb-brand{gap:14px;font-size:max(22px,calc(var(--fb-u)*2));font-weight:600;letter-spacing:-.01em}
.fb-version{display:inline-flex;align-items:center;margin:0 0 0 calc(var(--fb-u)*2);padding-left:calc(var(--fb-u)*1.7);border-left:1px solid var(--fb-line);font-size:max(13px,calc(var(--fb-u)*1.02));font-weight:600;line-height:2}
.fb-version span{height:max(30px,calc(var(--fb-u)*2.3));padding:0 13px;border-radius:999px;background:var(--fb-pill);line-height:max(30px,calc(var(--fb-u)*2.3))}
.fb-nav>nav{flex:1;display:flex;justify-content:center}
.fb-links{gap:4px;margin-right:calc(var(--fb-u)*6)}
.fb-links a{height:max(42px,calc(var(--fb-u)*3.5));padding:0 calc(var(--fb-u)*2);border-radius:999px;font-size:max(15px,calc(var(--fb-u)*1.18));font-weight:600}
.fb-links a:hover{background:rgba(240,223,204,.6)}.fb-links a[aria-current=page]{padding:0 calc(var(--fb-u)*2.5);background:rgba(240,223,204,.92)}
.fb-nav .fb-btn{height:max(44px,calc(var(--fb-u)*3.5));padding:0 calc(var(--fb-u)*2)}
.fb-dark{background:#15110F;color:#FFF6EE}.fb-dark:hover{background:#3A302B}
.fb-line{border-color:rgba(21,17,15,.62);color:inherit;background:rgba(255,250,245,.3)}.fb-line:hover{background:rgba(255,250,245,.85)}
.fb-main{flex:1;display:flex;justify-content:space-between;gap:32px;width:100%;max-width:calc(var(--fb-u)*100);margin:0 auto;padding:calc(var(--fb-u)*7.6) max(20px,calc(var(--fb-u)*4.5)) calc(var(--fb-u)*8)}
.fb-title{margin:0;font-weight:600;font-size:calc(var(--fb-u)*4.9);line-height:.94;letter-spacing:-.025em;text-transform:uppercase}
.fb-title span{display:block}
.fb-title em{display:block;margin:0 0 0 .4em;font-family:var(--fb-serif);font-weight:500;font-size:1.14em;line-height:.9;letter-spacing:-.03em;text-transform:none;color:var(--fb-accent);transition:color .3s}
.fb-title i{margin:0 .3em 0 .56em;font-weight:400;opacity:.62;color:var(--fb-accent);transition:color .3s}
.fb-title span:last-child{margin-left:1.4em}
.fb-lede{max-width:25em;margin:calc(var(--fb-u)*2.1) 0 0;font-size:max(16px,calc(var(--fb-u)*1.34));line-height:1.4;color:var(--fb-ink-2);text-wrap:balance}
.fb-actions{display:flex;flex-wrap:wrap;gap:calc(var(--fb-u)*1.7);margin-top:calc(var(--fb-u)*2.5)}
.fb-actions .fb-btn{height:max(48px,calc(var(--fb-u)*4.2));padding:0 calc(var(--fb-u)*2.8)}
.fb-side{display:flex;flex:none;flex-direction:column;justify-content:space-between;width:calc(var(--fb-u)*10.2)}
.fb-index{margin:0;padding:0;list-style:none}
.fb-index a{display:flex;align-items:center;justify-content:space-between;height:max(46px,calc(var(--fb-u)*4));padding:0 10px;border-bottom:1px solid var(--fb-line);color:inherit;font-size:max(15px,calc(var(--fb-u)*1.16));font-weight:600;text-decoration:none}
.fb-index svg{color:var(--fb-ink-2);transition:transform .15s}.fb-index a:hover svg{transform:translate(2px,-2px)}
.fb-index b{width:10px;height:10px;margin-right:3px;border-radius:9px;transition:background-color .3s}
.fb-lights p{margin:0;font-size:max(20px,calc(var(--fb-u)*2));font-weight:600;letter-spacing:.06em}
.fb-lights p+p{margin-top:calc(var(--fb-u)*1.3);font-size:max(14px,calc(var(--fb-u)*1.16));font-weight:500;letter-spacing:0;color:var(--fb-ink-2)}
.fb-lights div{display:flex;margin:calc(var(--fb-u)*.8) -4px 0}
.fb-lights button{width:calc(var(--fb-u)*1.65 + 8px);min-width:32px;height:32px;padding:0 4px;border:0;background:none;cursor:pointer}
.fb-lights button::before{content:"";display:block;height:6px;border-radius:9px;background:rgba(21,17,15,.22);transition:background-color .15s}
.fb-lights button:hover::before{background:rgba(21,17,15,.5)}.fb-lights button[aria-pressed=true]::before{background:var(--fb-ink)}
.fb-share,.fb-next{position:absolute;bottom:calc(var(--fb-u)*2);display:grid;place-items:center;width:max(44px,calc(var(--fb-u)*3.7));aspect-ratio:1;border-radius:999px;color:inherit;transition:background-color .15s}
.fb-share{left:max(12px,calc(var(--fb-u)*2.3))}.fb-next{left:50%;transform:translateX(-50%);border:1px solid rgba(21,17,15,.4)}
.fb-share:hover,.fb-next:hover{background:rgba(255,250,245,.7)}
@media (max-width:1000px){.fb-nav>nav,.fb-version{display:none}.fb-menu{display:block}.fb-index{display:none}.fb-side{justify-content:flex-end;width:auto}.fb-veil{background:linear-gradient(90deg,rgba(251,238,228,.86),rgba(251,238,228,.6) 46%,rgba(251,238,228,0) 70%)}}
@media (max-width:640px){.fb-main{flex-direction:column;padding-top:36px}.fb-title{font-size:clamp(44px,13vw,60px)}.fb-side{width:auto}.fb-veil{background:linear-gradient(180deg,rgba(251,238,228,.5),rgba(251,238,228,.66) 30%,rgba(251,238,228,.72) 62%,rgba(251,238,228,.2))}}
@media (max-width:400px){.fb-nav .fb-btn{display:none}}
/* On very wide screens the scene keeps its framing in the middle, and its sides fade into the background. */
@media (min-aspect-ratio:2/1) and (min-height:640px){.fb-bg,.fb-veil{left:50%;right:auto;width:calc(clamp(640px,100svh,1400px)*1.78);transform:translateX(-50%)}.fb-bg div{background:none!important}.fb-bg canvas,.fb-veil{-webkit-mask-image:linear-gradient(90deg,#0000,#000 18%,#000 82%,#0000);mask-image:linear-gradient(90deg,#0000,#000 18%,#000 82%,#0000)}}
@media (max-width:1000px){.fb-nav,.fb-main{padding-inline:max(20px,3vw)}.fb-nav{gap:10px}.fb-brand{margin-right:auto}.fb-nav .fb-btn+.fb-btn{margin-left:0}}
@media (prefers-reduced-motion:reduce){.fb-hero :is(a,button,svg){transition:none}.fb-btn:hover,.fb-btn:hover svg{transform:none!important}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

const ArrowUp = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8.5 7H17v8.5" /></svg>
);

const LIGHTS: Light[] = [
  { name: "Amber", light: "#FFB21E", ink: "#8F5A1C" },
  { name: "Rose", light: "#FF5470", ink: "#A93650" },
  { name: "Violet", light: "#8E6CFF", ink: "#5F45B8" },
  { name: "Aqua", light: "#22BEB4", ink: "#17706B" },
];

export default function FibreHero({
  brand = "FILAMIR",
  version = "v0.1b",
  links = [{ label: "Home", href: "#" }, { label: "Plans", href: "#plans" }, { label: "Services", href: "#services" }, { label: "Contact", href: "#contact" }],
  current = "Home",
  action = { label: "Get started", href: "#start" },
  title = ["Where AI", "merges"],
  accent = "with",
  titleEnd = ["your", "vision."],
  lede = "Filamir is where your boldest ideas meet their full potential. We give you the tools not just to see the future, but to build it.",
  cta = { label: "Get started", href: "#start" },
  secondary = { label: "Explore plans", href: "#plans" },
  lights = LIGHTS,
  next = "#next",
  scene,
}: FibreHeroProps) {
  const [at, setAt] = useState(0);
  const now = lights[at % lights.length] ?? LIGHTS[0];
  return (
    <section className="fb-hero" aria-labelledby="fb-title" style={{ "--fb-accent": now.ink } as CSSProperties}>
      <style>{CSS}</style>
      <div className="fb-bg"><LightFibres className="fb-scene" safeArea={{ x: 1, y: 16, w: 30, h: 68 }} light={now.light} {...scene} /></div>
      <div className="fb-veil" aria-hidden="true" />

      <header className="fb-nav">
        <a className="fb-brand" href="#">
          <svg width="42" height="42" viewBox="-21 -21 42 42" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">{Array.from({ length: 20 }, (_, i) => <path key={i} d="M0 6.5V19" transform={`rotate(${i * 18})`} />)}</svg>
          {brand}
        </a>
        {version && <p className="fb-version"><span>{version}</span></p>}
        <nav aria-label="Main">
          <ul className="fb-links">
            {links.map((l) => <li key={l.label}><a href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</a></li>)}
          </ul>
        </nav>
        <a className="fb-btn fb-dark" href={action.href}>{action.label}<ArrowUp /></a>
        <details className="fb-menu">
          <summary aria-label="Menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg></summary>
          <ul>{links.map((l) => <li key={l.label}><a href={l.href}>{l.label}</a></li>)}</ul>
        </details>
      </header>

      <div className="fb-main">
        <div>
          <h1 className="fb-title" id="fb-title">
            <span>{title[0]} </span>
            <span>{title[1]} </span>
            <em>{accent} </em>
            <span><i aria-hidden="true">{"//"}</i>{titleEnd[0]} </span>
            <span>{titleEnd[1]}</span>
          </h1>
          <p className="fb-lede">{lede}</p>
          <div className="fb-actions">
            <a className="fb-btn fb-dark" href={cta.href}>{cta.label}<Arrow /></a>
            {secondary && <a className="fb-btn fb-line" href={secondary.href}>{secondary.label}</a>}
          </div>
        </div>

        <div className="fb-side">
          <ul className="fb-index" aria-label="On this site">
            {links.map((l) => <li key={l.label}><a href={l.href}>{l.label}{l.label === current ? <b style={{ background: now.light }} /> : <ArrowUp />}</a></li>)}
          </ul>
          {lights.length > 1 && (
            <div className="fb-lights">
              <p aria-hidden="true">( {String.fromCharCode(65 + at)} )</p>
              <p aria-live="polite">{String(at + 1).padStart(3, "0")} / {String(lights.length).padStart(3, "0")}</p>
              <div role="group" aria-label="Light">
                {lights.map((l, i) => <button key={l.name} type="button" aria-label={l.name} aria-pressed={i === at} onClick={() => setAt(i)} />)}
              </div>
            </div>
          )}
        </div>
      </div>

      <a className="fb-share" href="#share" aria-label="Share">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true"><path d="m8 10.8 8-4.6M8 13.2l8 4.6" /><g fill="currentColor" stroke="none"><circle cx="5.5" cy="12" r="3.2" /><circle cx="18.5" cy="5" r="3.2" /><circle cx="18.5" cy="19" r="3.2" /></g></svg>
      </a>
      <a className="fb-next" href={next} aria-label="Scroll to the next section">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </a>
    </section>
  );
}
