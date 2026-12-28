"use client";
// AsciiUI · Spectrum hero · https://asciiui.site/templates/spectrum-hero
// MIT licence. Free for personal and commercial use. No credit needed.

import { useState } from "react";
import GlassTiles, { type GlassTilesProps } from "../pieces/glass-tiles";

// A full hero section for a design system, a brand tool or any colourful product: navigation with a drop-down menu and
// a light and dark switch, an outlined badge, a large headline whose last word runs from red to orange, a lede, two
// actions and three facts, over the Glass tiles scene. Plain CSS in a <style> tag (every class starts with "sp-"), so
// it needs no CSS framework. Change the words and links with props; the colours are CSS variables on .sp-hero.

type Link = { label: string; href: string };
/** A link with a menu shows it on hover and on keyboard focus. */
type NavLink = Link & { menu?: Link[] };
type Fact = { icon: keyof typeof ICONS; label: string };

export type SpectrumHeroProps = {
  brand?: string;
  links?: NavLink[];
  login?: Link;
  /** The filled button at the right of the navigation. */
  start?: Link;
  badge?: string;
  /** The headline, up to the coloured word. */
  title?: string;
  accent?: string;
  lede?: string;
  cta?: Link;
  /** The outlined play button; null hides it. */
  secondary?: Link | null;
  /** Three fit. Leave empty to hide them. */
  facts?: Fact[];
  /** Start in the dark. The sun button switches either way. */
  night?: boolean;
  /** Props for the scene behind: lift, paper colour. */
  scene?: Partial<GlassTilesProps>;
};

const CSS = `
.sp-hero{--sp-paper:#FDF7F2;--sp-ink:#191616;--sp-ink-2:#66605E;--sp-accent:#C2410C;--sp-line:rgba(25,22,22,.18);--sp-fill:#1A1717;--sp-on-fill:#FFF9F4;--sp-glass:rgba(255,253,251,.62);--sp-haze:rgba(253,247,242,.86);--sp-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--sp-u:clamp(9px,min(1vw,1.6svh),22px);
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,1400px);display:flex;flex-direction:column;background:var(--sp-paper);color:var(--sp-ink);font-family:var(--sp-sans);-webkit-font-smoothing:antialiased}
.sp-hero *{box-sizing:border-box}
/* The scene, its veil, the words, then its Pause button: the button stays in reach, and the pointer reaches the scene between the words. */
.sp-hero>*{position:relative;z-index:1}
.sp-bg,.sp-veil{position:absolute;inset:0;z-index:auto}.sp-scene{height:100%}
.sp-bg button[aria-label$=" animation"]{background:rgba(25,22,22,.78)!important;color:#FDF7F2!important;border:1px solid rgba(253,247,242,.34)!important;z-index:2!important;border-radius:999px!important;padding:5px 12px!important}
.sp-veil{pointer-events:none;background:radial-gradient(ellipse 48% 44% at 50% 34%,var(--sp-haze),transparent 98%)}
.sp-main{pointer-events:none}.sp-main>*{pointer-events:auto}
.sp-nav{z-index:3;display:flex;align-items:center;width:100%;max-width:calc(var(--sp-u)*100);margin:0 auto;padding:calc(var(--sp-u)*1.5) max(20px,calc(var(--sp-u)*4.3)) 0}
.sp-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-weight:700;text-decoration:none;white-space:nowrap}
.sp-links,.sp-menu ul{margin:0;padding:0;list-style:none}
.sp-links{display:flex;align-items:center}
.sp-links a{display:inline-flex;align-items:center;gap:7px;color:inherit;text-decoration:none;white-space:nowrap;transition:color .15s,background-color .15s}
.sp-btn{display:inline-flex;align-items:center;justify-content:center;gap:11px;height:max(46px,calc(var(--sp-u)*3.8));padding:0 calc(var(--sp-u)*2);border:1px solid transparent;border-radius:999px;font-size:max(15px,calc(var(--sp-u)*1.2));font-weight:600;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s,border-color .15s}
.sp-btn:hover{transform:translateY(-1px)}
.sp-btn svg{flex:none;transition:transform .15s}.sp-btn:hover svg:last-child:not(:first-child){transform:translateX(3px)}
.sp-menu{display:none;position:relative}
.sp-menu summary{display:grid;place-items:center;width:44px;height:44px;border:1px solid var(--sp-line);border-radius:999px;list-style:none;cursor:pointer}
.sp-menu summary::-webkit-details-marker{display:none}
.sp-menu ul{position:absolute;right:0;top:52px;z-index:2;min-width:200px;padding:8px;border:1px solid var(--sp-line);border-radius:16px;background:var(--sp-paper)}
.sp-menu li a{display:block;padding:12px 14px;border-radius:10px;color:inherit;font-size:16px;font-weight:600;text-decoration:none}
.sp-hero :is(a,button,summary,input,select):focus-visible{outline:2px solid var(--sp-accent);outline-offset:3px}
.sp-links li{position:relative}
.sp-links ul{position:absolute;left:50%;top:calc(100% + 8px);z-index:2;min-width:190px;margin:0;padding:8px;list-style:none;border:1px solid var(--sp-line);border-radius:16px;background:var(--sp-paper);opacity:0;visibility:hidden;transform:translate(-50%,-4px);transition:opacity .15s,transform .15s,visibility .15s}
.sp-links ul::before{content:"";position:absolute;inset:-14px 0 100%}
.sp-links li:hover>ul,.sp-links li:focus-within>ul{opacity:1;visibility:visible;transform:translate(-50%,0);transition:opacity .15s,transform .15s}
.sp-links ul a{display:block;height:auto;padding:11px 14px;border-radius:10px;font-size:15px}
.sp-links li>a svg{transition:transform .15s}.sp-links li:hover>a svg{transform:rotate(180deg)}
.sp-hero[data-dark]{--sp-paper:#120E18;--sp-ink:#FBF4EF;--sp-ink-2:#C2B8C2;--sp-accent:#FF9A5C;--sp-line:rgba(251,244,239,.26);--sp-fill:#FBF4EF;--sp-on-fill:#1A1418;--sp-glass:rgba(36,29,45,.7);--sp-haze:rgba(18,14,24,.84)}
.sp-brand{gap:12px;font-size:max(21px,calc(var(--sp-u)*1.75));letter-spacing:-.035em}
.sp-nav>nav{flex:1;margin-left:calc(var(--sp-u)*3.1);padding-left:calc(var(--sp-u)*3.1);border-left:1px solid var(--sp-line)}
.sp-links{gap:calc(var(--sp-u)*2.5)}
.sp-links a{height:max(32px,calc(var(--sp-u)*2.3));font-size:max(15px,calc(var(--sp-u)*1.18));font-weight:500}.sp-links a:hover{color:var(--sp-accent)}
.sp-nav .sp-btn{height:max(44px,calc(var(--sp-u)*3.1));padding:0 calc(var(--sp-u)*1.5);font-weight:500}.sp-nav .sp-btn+.sp-btn{margin-left:calc(var(--sp-u)*.9)}
.sp-theme{display:grid;flex:none;place-items:center;width:max(44px,calc(var(--sp-u)*3.1));aspect-ratio:1;margin-right:calc(var(--sp-u)*.9);border:1px solid var(--sp-line);border-radius:999px;background:var(--sp-glass);color:inherit;cursor:pointer;transition:background-color .15s,border-color .15s}
.sp-theme:hover{border-color:var(--sp-ink)}.sp-theme svg{animation:sp-turn .35s ease-out}
@keyframes sp-turn{from{transform:rotate(-70deg) scale(.6);opacity:0}}
.sp-line{border-color:var(--sp-line);color:inherit;background:var(--sp-glass)}.sp-line:hover{border-color:var(--sp-ink)}
.sp-dark{background:var(--sp-fill);color:var(--sp-on-fill)}.sp-dark:hover{opacity:.88}
.sp-main{flex:1;display:flex;flex-direction:column;align-items:center;width:100%;padding:calc(var(--sp-u)*2.6) 20px calc(var(--sp-u)*25);text-align:center}
.sp-badge{display:inline-flex;align-items:center;gap:12px;height:max(38px,calc(var(--sp-u)*2.7));margin:0;padding:0 calc(var(--sp-u)*1.6) 0 calc(var(--sp-u)*1.2);border:1px solid #D88C5A;border-radius:999px;background:var(--sp-glass);font-size:max(14.5px,calc(var(--sp-u)*1.12));font-weight:500;letter-spacing:-.01em}
.sp-badge i{display:grid;place-items:center;width:1.5em;height:1.5em;border-radius:99px;background:#E0A070;color:#3A1C0C}.sp-badge svg{width:1.05em;height:1.05em}
.sp-title{max-width:9.8em;margin:calc(var(--sp-u)*1.6) 0 0;font-weight:700;font-size:calc(var(--sp-u)*5.6);line-height:1.04;letter-spacing:-.042em;text-wrap:balance}
.sp-title em{padding:0 .04em .1em 0;font-style:normal;background:linear-gradient(94deg,#CF1B2C,#E2481E 52%,#CF6A12);-webkit-background-clip:text;background-clip:text;color:transparent}
.sp-hero[data-dark] .sp-title em{background-image:linear-gradient(94deg,#FF5A62,#FF7E48 52%,#FFB45A)}
.sp-lede{max-width:28.5em;margin:calc(var(--sp-u)*.9) 0 0;font-size:max(17px,calc(var(--sp-u)*1.58));line-height:1.36;letter-spacing:-.012em;color:var(--sp-ink-2);text-wrap:balance}
.sp-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:calc(var(--sp-u)*1.5);margin-top:calc(var(--sp-u)*1.9)}
.sp-actions .sp-btn{height:max(52px,calc(var(--sp-u)*4.1));padding:0 calc(var(--sp-u)*2.5);font-size:max(17px,calc(var(--sp-u)*1.36));letter-spacing:-.01em}
.sp-facts{display:flex;margin:calc(var(--sp-u)*1.7) 0 0;padding:0;list-style:none}
.sp-facts li{display:flex;align-items:center;gap:12px;padding:0 calc(var(--sp-u)*2.2);font-size:max(15px,calc(var(--sp-u)*1.2));color:var(--sp-ink-2);white-space:nowrap}
.sp-facts li+li{border-left:1px solid var(--sp-line)}.sp-facts svg{flex:none;color:var(--sp-ink)}
@media (max-width:1000px){.sp-nav>nav,.sp-nav .sp-line{display:none}.sp-menu{display:block}}
@media (max-width:760px){.sp-facts{flex-direction:column;align-items:flex-start;gap:12px}.sp-facts li{padding:0;border:0!important}}
@media (max-width:640px){.sp-title{font-size:clamp(40px,12.4vw,56px)}.sp-main{padding-bottom:300px}.sp-nav .sp-btn{display:none}}
@media (prefers-reduced-motion:reduce){.sp-theme svg{animation:none}}
@media (max-width:1000px){.sp-nav,.sp-main{padding-inline:max(20px,3vw)}.sp-nav{gap:10px}.sp-brand{margin-right:auto}.sp-nav .sp-btn+.sp-btn{margin-left:0}}
@media (prefers-reduced-motion:reduce){.sp-hero :is(a,button,svg){transition:none}.sp-btn:hover,.sp-btn:hover svg{transform:none!important}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

const Play = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9.4" /><path d="M10.2 8.5v7l5.6-3.5Z" fill="currentColor" stroke="none" /></svg>
);

const Down = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 9 7 7 7-7" /></svg>
);

const Spark = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 1.5c1 6.2 3.8 9.4 10.5 10.5C15.8 13.1 13 16.3 12 22.5 11 16.3 8.2 13.1 1.5 12 8.2 10.9 11 7.7 12 1.5Z" /></svg>
);

/** 24 × 24 line icons. Add your own paths and use them by name. */
const ICONS = {
  calendar: "M4 6.5h16V20H4ZM4 11h16M8.5 3.5v4M15.5 3.5v4",
  card: "M3 6h18v12.5H3ZM3 10h18M6.5 15h3",
  people: "M9 11a3.2 3.2 0 1 0 0-6.4A3.2 3.2 0 0 0 9 11ZM2.8 19.5c.3-3.6 2.4-5.3 6.2-5.3s5.9 1.7 6.2 5.3M15.5 4.9a3.2 3.2 0 0 1 0 5.9M17.6 14.6c2.2.6 3.4 2.2 3.6 4.9",
  sun: "M12 16.2a4.2 4.2 0 1 0 0-8.4 4.2 4.2 0 0 0 0 8.4ZM12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3 7 7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7",
  moon: "M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z",
};
const Icon = ({ name, size = 22 }: { name: keyof typeof ICONS; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>
);

export default function SpectrumHero({
  brand = "Swatchen",
  links = [
    { label: "Product", href: "#product", menu: [{ label: "Colours", href: "#colours" }, { label: "Type", href: "#type" }, { label: "Components", href: "#components" }] },
    { label: "Showcase", href: "#showcase" },
    { label: "Pricing", href: "#pricing" },
    { label: "Journal", href: "#journal" },
  ],
  login = { label: "Sign in", href: "#login" },
  start = { label: "Get started", href: "#start" },
  badge = "Design • Build • Scale on-brand",
  title = "Bring every brand shade into",
  accent = "harmony",
  lede = "Swatchen keeps your colours, type and components in one living system, so every team builds on-brand.",
  cta = { label: "Start your system", href: "#start" },
  secondary = { label: "Explore a live brand", href: "#demo" },
  facts = [
    { icon: "calendar", label: "Free for 14 days" },
    { icon: "card", label: "No credit card needed" },
    { icon: "people", label: "For individuals and teams" },
  ],
  night = false,
  scene,
}: SpectrumHeroProps) {
  const [dark, setDark] = useState(night);
  return (
    <section className="sp-hero" aria-labelledby="sp-title" data-dark={dark || undefined}>
      <style>{CSS}</style>
      <div className="sp-bg"><GlassTiles className="sp-scene" safeArea={{ x: 20, y: 10, w: 60, h: 46 }} paperColor={dark ? "#120E18" : "#FDF7F2"} {...scene} /></div>
      <div className="sp-veil" aria-hidden="true" />

      <header className="sp-nav">
        <a className="sp-brand" href="#">
          <svg width="36" height="36" viewBox="0 0 36 36" fill="currentColor" aria-hidden="true"><path d="M22 0h3a11 11 0 0 1 11 11v5C32 10 22 11 22 0ZM14 0h4.5c0 14 17.5 11 17.5 23v2a11 11 0 0 1-11 11h-2.5C22.5 22 8 21 8 7c0-4 2-7 6-7ZM4.5 5C4 20 18 23 18.5 36H11A11 11 0 0 1 0 25V13c0-3 1.5-6 4.5-8Z" /></svg>
          {brand}
        </a>
        <nav aria-label="Main">
          <ul className="sp-links">
            {links.map((l) => (
              <li key={l.label}>
                <a href={l.href}>{l.label}{l.menu && <Down />}</a>
                {l.menu && <ul>{l.menu.map((m) => <li key={m.label}><a href={m.href}>{m.label}</a></li>)}</ul>}
              </li>
            ))}
          </ul>
        </nav>
        <button type="button" className="sp-theme" aria-label={dark ? "Switch to light" : "Switch to dark"} onClick={() => setDark(!dark)}><Icon key={dark ? "moon" : "sun"} name={dark ? "moon" : "sun"} /></button>
        <a className="sp-btn sp-line" href={login.href}>{login.label}</a>
        <a className="sp-btn sp-dark" href={start.href}>{start.label}<Arrow /></a>
        <details className="sp-menu">
          <summary aria-label="Menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg></summary>
          <ul>{links.map((l) => <li key={l.label}><a href={l.href}>{l.label}</a></li>)}</ul>
        </details>
      </header>

      <div className="sp-main">
        <p className="sp-badge"><i><Spark /></i>{badge}</p>
        <h1 className="sp-title" id="sp-title">{title} <em>{accent}</em></h1>
        <p className="sp-lede">{lede}</p>
        <div className="sp-actions">
          <a className="sp-btn sp-dark" href={cta.href}>{cta.label}<Arrow /></a>
          {secondary && <a className="sp-btn sp-line" href={secondary.href}><Play />{secondary.label}</a>}
        </div>
        {facts.length > 0 && <ul className="sp-facts">{facts.map((f) => <li key={f.label}><Icon name={f.icon} size={24} />{f.label}</li>)}</ul>}
      </div>
    </section>
  );
}
