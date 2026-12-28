"use client";
// AsciiUI · Ramen hero · https://asciiui.site/templates/ramen-hero
// MIT licence. Free for personal and commercial use. No credit needed.

import { useState } from "react";
import RamenBowl, { type RamenBowlProps } from "../pieces/ramen-bowl";

// A full hero section for a restaurant, a food brand or a product with flavours: a steaming logo, navigation, a ticket
// that counts what you add, a heavy condensed name, a price, a row of six small bowls, a list of toppings and a pager,
// around the Ramen bowl scene. Picking a bowl changes the scene and every line. Plain CSS in a <style> tag (every
// class starts with "rm-"), so it needs no CSS framework. Change the words and links with props; the colours are CSS
// variables on .rm-hero.

type Link = { label: string; href: string };
/** A bowl: its name (the word on the wall too), its words and price, its broth, and how many of each topping. */
type Bowl = { name: string; time: string; platform: number; line: string; text: string; price: string; notes: string; broth: string; aboard: number[] };

export type RamenHeroProps = {
  brand?: string;
  /** Navigation links; the one whose label matches current is underlined. */
  links?: Link[];
  current?: string;
  /** The pill that counts the bowls added. */
  ticket?: Link;
  bowls?: Bowl[];
  /** Which bowl to show first, counted from 0. */
  start?: number;
  /** Each topping and the most of it a bowl can carry. */
  toppings?: [string, number][];
  add?: string;
  /** Props for the scene behind: steam, word, broth, paper colour. */
  scene?: Partial<RamenBowlProps>;
};

const CSS = `
.rm-hero{--rm-paper:#F3D9BC;--rm-ink:#3A1809;--rm-ink-2:#6E472F;--rm-accent:#7A2E10;--rm-line:rgba(58,24,9,.26);--rm-condensed:"Helvetica Neue",Bahnschrift,"Roboto Condensed","Arial Narrow",Impact,Arial,sans-serif;--rm-serif:"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;--rm-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--rm-mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace;--rm-u:clamp(9px,min(1vw,1.6svh),22px);
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,1400px);display:flex;flex-direction:column;background:var(--rm-paper);color:var(--rm-ink);font-family:var(--rm-sans);-webkit-font-smoothing:antialiased}
.rm-hero *{box-sizing:border-box}
/* The scene, its veil, the words, then its Pause button: the button stays in reach, and the pointer reaches the scene between the words. */
.rm-hero>*{position:relative;z-index:1}
.rm-bg,.rm-veil{position:absolute;inset:0;z-index:auto}.rm-scene{height:100%}
.rm-bg button[aria-label$=" animation"]{background:rgba(58,24,9,.78)!important;color:#FBEBD8!important;border:1px solid rgba(251,235,216,.34)!important;z-index:2!important;border-radius:999px!important;padding:5px 12px!important}
.rm-veil{pointer-events:none;background:radial-gradient(ellipse 27% 62% at 10% 56%,rgba(243,217,188,.86),rgba(243,217,188,0)),radial-gradient(ellipse 18% 40% at 92% 56%,rgba(243,217,188,.8),rgba(243,217,188,0))}
.rm-main{pointer-events:none}.rm-main>*{pointer-events:auto}
.rm-nav{z-index:3;display:flex;align-items:center;width:100%;max-width:calc(var(--rm-u)*100);margin:0 auto;padding:calc(var(--rm-u)*1.5) max(20px,calc(var(--rm-u)*4.8)) 0}
.rm-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-weight:700;text-decoration:none;white-space:nowrap}
.rm-links,.rm-menu ul{margin:0;padding:0;list-style:none}
.rm-links{display:flex;align-items:center}
.rm-links a{display:inline-flex;align-items:center;gap:7px;color:inherit;text-decoration:none;white-space:nowrap;transition:color .15s,background-color .15s}
.rm-btn{display:inline-flex;align-items:center;justify-content:center;gap:11px;height:max(46px,calc(var(--rm-u)*3.8));padding:0 calc(var(--rm-u)*2);border:1px solid transparent;border-radius:999px;font-size:max(15px,calc(var(--rm-u)*1.2));font-weight:600;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s,border-color .15s}
.rm-btn:hover{transform:translateY(-1px)}
.rm-btn svg{flex:none;transition:transform .15s}.rm-btn:hover svg:last-child:not(:first-child){transform:translateX(3px)}
.rm-menu{display:none;position:relative}
.rm-menu summary{display:grid;place-items:center;width:44px;height:44px;border:1px solid var(--rm-line);border-radius:999px;list-style:none;cursor:pointer}
.rm-menu summary::-webkit-details-marker{display:none}
.rm-menu ul{position:absolute;right:0;top:52px;z-index:2;min-width:200px;padding:8px;border:1px solid var(--rm-line);border-radius:16px;background:var(--rm-paper)}
.rm-menu li a{display:block;padding:12px 14px;border-radius:10px;color:inherit;font-size:16px;font-weight:600;text-decoration:none}
.rm-hero :is(a,button,summary,input,select):focus-visible{outline:2px solid var(--rm-accent);outline-offset:3px}
.rm-nav{padding-top:calc(var(--rm-u)*1.5)}
.rm-nav,.rm-main{max-width:calc(var(--rm-u)*112)}
.rm-brand{gap:calc(var(--rm-u)*1.2);font-family:var(--rm-condensed);font-stretch:condensed;font-size:max(28px,calc(var(--rm-u)*2.7));font-weight:800;letter-spacing:.01em}
.rm-nav>nav{flex:1;display:flex;justify-content:center}
.rm-links{gap:calc(var(--rm-u)*3.2)}
.rm-links a{position:relative;height:44px;font-size:max(15.5px,calc(var(--rm-u)*1.24));font-weight:500}
.rm-links a::after{content:"";position:absolute;left:0;right:0;bottom:1px;height:2px;background:currentColor;transform:scaleX(0);transition:transform .15s}
.rm-links a:hover::after{transform:scaleX(.5)}.rm-links a[aria-current=page]{font-weight:700}.rm-links a[aria-current=page]::after{transform:none}
.rm-ticket{display:inline-flex;align-items:center;gap:calc(var(--rm-u)*1);height:max(46px,calc(var(--rm-u)*3.7));padding:0 calc(var(--rm-u)*.9) 0 calc(var(--rm-u)*1.6);border:1px solid var(--rm-ink);border-radius:999px;color:inherit;font-size:max(16px,calc(var(--rm-u)*1.3));font-weight:700;text-decoration:none;transition:background-color .15s}
.rm-ticket:hover{background:rgba(255,246,234,.6)}.rm-ticket b{display:grid;place-items:center;min-width:max(32px,calc(var(--rm-u)*2.4));height:max(32px,calc(var(--rm-u)*2.4));padding:0 6px;border-radius:99px;background:var(--rm-ink);color:#FFF1E0;font:700 .92em/1 var(--rm-mono)}
.rm-main{flex:1;display:flex;align-items:flex-end;justify-content:space-between;gap:24px;width:100%;margin:0 auto;padding:calc(var(--rm-u)*2) max(20px,calc(var(--rm-u)*4.8)) calc(var(--rm-u)*2.4)}
.rm-left{padding-left:calc(var(--rm-u)*1.2)}
.rm-leaves{margin:0;font-size:max(12.5px,calc(var(--rm-u)*1.02));font-weight:500;letter-spacing:.09em;text-transform:uppercase;color:var(--rm-accent)}
.rm-title{margin:calc(var(--rm-u)*1.2) 0 0;font-family:var(--rm-condensed);font-stretch:condensed;font-weight:900;font-size:calc(var(--rm-u)*8.6);line-height:.8;letter-spacing:-.025em;text-transform:uppercase}
.rm-line{max-width:9.4em;min-height:2em;margin:calc(var(--rm-u)*1.7) 0 0;font-family:var(--rm-serif);font-size:max(25px,calc(var(--rm-u)*2.3));font-style:italic;line-height:1;letter-spacing:-.02em}
.rm-text{max-width:19em;min-height:5.2em;margin:calc(var(--rm-u)*1) 0 0;font-size:max(15.5px,calc(var(--rm-u)*1.18));line-height:1.32;text-wrap:pretty}
.rm-price{display:flex;align-items:center;gap:calc(var(--rm-u)*1.5);margin:calc(var(--rm-u)*1.1) 0 0}
.rm-price b{font-family:var(--rm-condensed);font-stretch:condensed;font-weight:900;font-size:calc(var(--rm-u)*3.6);line-height:1;letter-spacing:-.02em}
.rm-price span{max-width:11em;font:max(12.5px,calc(var(--rm-u)*.96))/1.4 var(--rm-mono);letter-spacing:.06em;text-transform:uppercase;color:var(--rm-accent)}
.rm-actions{display:flex;align-items:center;gap:calc(var(--rm-u)*1.2);margin-top:calc(var(--rm-u)*1.2)}
.rm-dark{width:calc(var(--rm-u)*17.6);min-width:220px;border:0;background:linear-gradient(#481F0D,#34140A);color:#FFF1E0;font-family:inherit;font-size:max(17px,calc(var(--rm-u)*1.34));cursor:pointer}.rm-dark:hover{background:#5A2A14}
.rm-save,.rm-pager button{display:grid;flex:none;place-items:center;width:max(46px,calc(var(--rm-u)*3.6));aspect-ratio:1;padding:0;border:1px solid var(--rm-ink);border-radius:999px;background:none;color:inherit;cursor:pointer;transition:background-color .15s}
.rm-save:hover,.rm-pager button:hover{background:rgba(255,246,234,.7)}.rm-save[aria-pressed=true] svg{fill:currentColor}
.rm-bowls{display:flex;gap:calc(var(--rm-u)*.55);margin:calc(var(--rm-u)*1.8) 0 0 calc(var(--rm-u)*-1.3);padding:0;list-style:none}
.rm-bowls button{display:grid;justify-items:center;gap:6px;width:calc(var(--rm-u)*4.8);padding:0;border:0;background:none;color:inherit;cursor:pointer}
.rm-bowls svg{display:block;width:calc(var(--rm-u)*4.3);height:auto;transition:transform .15s}.rm-bowls button:hover svg{transform:translateY(-3px)}
.rm-bowls span{padding:3px 9px;border:1px solid transparent;border-radius:99px;font:max(12.5px,calc(var(--rm-u)*.96))/1.2 var(--rm-mono)}
.rm-bowls button[aria-pressed=true] span{border-color:#A6712E;font-weight:700}
.rm-right{flex:none;width:calc(var(--rm-u)*15.9);min-width:220px}
.rm-aboard{display:flex;justify-content:space-between;margin:0;padding-bottom:calc(var(--rm-u)*.9);border-bottom:1px solid var(--rm-line);font:700 max(15px,calc(var(--rm-u)*1.2))/1.2 var(--rm-mono);letter-spacing:.09em;text-transform:uppercase}
.rm-list{margin:calc(var(--rm-u)*1.2) 0 calc(var(--rm-u)*9.6);padding:0;list-style:none;font-size:max(15px,calc(var(--rm-u)*1.12))}
.rm-list li{display:flex;align-items:center;height:calc(var(--rm-u)*2.05);min-height:27px}
.rm-list i{display:flex;gap:3px;width:calc(var(--rm-u)*3.6);min-width:44px}
.rm-list i b{width:max(12px,calc(var(--rm-u)*.84));aspect-ratio:1;border:1.4px solid rgba(58,24,9,.4);border-radius:99px;transition:background-color .2s}.rm-list i b[data-on]{border-color:var(--rm-ink);background:var(--rm-ink)}
.rm-list em{margin-left:auto;font-style:normal;color:var(--rm-ink-2)}.rm-list li[data-off]{color:#75553D}
.rm-pager{display:flex;align-items:center;justify-content:flex-end;gap:calc(var(--rm-u)*1);margin:0 0 max(calc(var(--rm-u)*.6),calc(42px - var(--rm-u)*2.4))}
.rm-pager p{margin:0 calc(var(--rm-u)*.6) 0 0;font:max(14px,calc(var(--rm-u)*1.1))/1 var(--rm-mono);letter-spacing:.06em;white-space:nowrap}
.rm-pager button:first-of-type svg{transform:scaleX(-1)}
@media (max-width:1199px) and (orientation:landscape){.rm-main{padding-inline:32px}.rm-left{padding-left:0}.rm-text{max-width:16em}.rm-right{width:206px;min-width:0}.rm-bowls{gap:0;margin-left:-6px}.rm-bowls button{width:auto;min-width:46px}.rm-bowls span{padding:3px 5px;font-size:11.5px}}
@media (max-width:1000px){.rm-nav>nav,.rm-right{display:none}.rm-menu{display:block}}
@media (max-width:640px),(max-width:1000px) and (orientation:portrait){.rm-main{padding-block:26px 24px;align-items:flex-start}.rm-left{width:100%;padding-left:0}.rm-title{font-size:88px}.rm-price b{font-size:46px}.rm-text{min-height:0;max-width:none}.rm-line{min-height:0}.rm-bowls{margin:16px 0 380px;gap:2px;justify-content:space-between}.rm-bowls button{width:auto;flex:1}.rm-bowls svg{width:52px}.rm-bowls span{padding:3px 5px;font-size:11.5px}.rm-veil{background:linear-gradient(180deg,rgba(243,217,188,.84) 42%,rgba(243,217,188,0) 56%)}}
/* On a small screen held sideways there is only one column of words, so the scene moves over to make room. */
@media (max-width:1000px) and (orientation:landscape){.rm-bg{left:15%}.rm-bg div{background:none!important}.rm-bg canvas{-webkit-mask-image:linear-gradient(90deg,#0000,#000 16%);mask-image:linear-gradient(90deg,#0000,#000 16%)}}
/* On very wide screens the scene keeps its framing in the middle, and its sides fade into the background. */
@media (min-aspect-ratio:2/1) and (min-height:640px){.rm-bg,.rm-veil{left:50%;right:auto;width:calc(clamp(640px,100svh,1400px)*1.78);transform:translateX(-50%)}.rm-bg div{background:none!important}.rm-bg canvas,.rm-veil{-webkit-mask-image:linear-gradient(90deg,#0000,#000 18%,#000 82%,#0000);mask-image:linear-gradient(90deg,#0000,#000 18%,#000 82%,#0000)}}
@media (max-width:1000px){.rm-nav,.rm-main{padding-inline:max(20px,3vw)}.rm-nav{gap:10px}.rm-brand{margin-right:auto}.rm-nav .rm-btn+.rm-btn{margin-left:0}}
@media (max-width:480px){.rm-brand{font-size:23px}.rm-brand svg{width:34px;height:34px}}
@media (max-width:380px){.rm-brand{font-size:20px}.rm-brand svg{width:26px;height:26px}}
@media (prefers-reduced-motion:reduce){.rm-hero :is(a,button,svg){transition:none}.rm-btn:hover,.rm-btn:hover svg{transform:none!important}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

/** 24 × 24 line icons. Add your own paths and use them by name. */
const ICONS = {
  ticket: "M3 7h18v3.4a1.8 1.8 0 0 0 0 3.2V17H3v-3.4a1.8 1.8 0 0 0 0-3.2ZM9 11.2v1.6M15 11.2v1.6M12 11.2v1.6",
  bookmark: "M6.5 4h11v16.5L12 16.5l-5.5 4Z",
  lock: "M6 10.5h12V20H6Zm2.5 0V8a3.5 3.5 0 0 1 7 0v2.5",
};
const Icon = ({ name, size = 22 }: { name: keyof typeof ICONS; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>
);

const TOPPINGS: [string, number][] = [["Chashu", 2], ["Menma", 2], ["Naruto", 2], ["Nori", 1], ["Scallion", 2], ["Ajitama", 1], ["Spinach", 1], ["Shiraga negi", 1]];
const BOWLS: Bowl[] = [
  { name: "Shio", time: "21:10", platform: 2, line: "The sea, with the lights left on.", text: "Clams and kelp, salted at the very last minute. One slice of chashu, menma, yuzu peel and a soft egg.", price: "¥920", notes: "Clam · Kelp · Sea salt", broth: "#C08A34", aboard: [1, 2, 1, 1, 2, 1, 0, 1] },
  { name: "Shoyu", time: "22:40", platform: 1, line: "Clear enough to read the bowl through.", text: "Chicken and dashi, seasoned with soy aged two summers. Two slices of chashu, naruto, menma, a soft egg and nori.", price: "¥980", notes: "Chicken · Dashi · Aged soy", broth: "#6A2408", aboard: [2, 1, 2, 1, 1, 1, 0, 0] },
  { name: "Yuzu", time: "23:05", platform: 4, line: "Winter, with one window open.", text: "Light chicken stock and a whole yuzu, pressed to order. Chashu, scallion, naruto and a soft egg.", price: "¥990", notes: "Chicken · Yuzu · Light soy", broth: "#CF9A2C", aboard: [1, 1, 1, 1, 2, 1, 1, 0] },
  { name: "Tantan", time: "23:30", platform: 3, line: "Slow heat, and then some more.", text: "Sesame ground by hand and chilli oil steeped overnight. Minced pork, menma, scallion and spinach.", price: "¥1,050", notes: "Sesame · Chilli · Pork", broth: "#B83E16", aboard: [1, 2, 0, 1, 2, 1, 1, 1] },
  { name: "Miso", time: "23:50", platform: 1, line: "A blanket, with noodles in it.", text: "Two misos, one red and one patient, stirred into pork stock. Two slices of chashu, menma and a soft egg.", price: "¥1,020", notes: "Pork · Red miso · Butter", broth: "#96541C", aboard: [2, 2, 1, 1, 1, 1, 0, 1] },
  { name: "Tonkotsu", time: "00:12", platform: 6, line: "Eighteen hours, one last train.", text: "Pork bones at a rolling boil from dawn until the stock turns to cream. Chashu, nori and a soft egg.", price: "¥1,100", notes: "Pork bone · Garlic · Cream", broth: "#D2AE80", aboard: [2, 1, 1, 1, 2, 1, 0, 1] },
];
const two = (n: number) => String(n).padStart(2, "0");

/** A bowl in small: the same toppings, over its own broth. */
const Mini = ({ broth, dark }: { broth: string; dark?: boolean }) => (
  <svg viewBox="0 0 72 52" aria-hidden="true">
    <ellipse cx="36" cy="46" rx="26" ry="5" fill="#7A4A22" opacity=".22" /><path fill="#E9DACA" d="M2 20c1 15 14 27 34 27s33-12 34-27Z" /><path fill="#B9987A" opacity=".4" d="M8 32c5 9 15 15 28 15s23-6 28-15c-8 6-17 8-28 8S16 38 8 32Z" />
    <ellipse cx="36" cy="20" rx="34" ry="15" fill="#FFF7EC" stroke={dark ? "#3A1809" : "#C9B49C"} strokeWidth={dark ? 3 : 1.4} /><ellipse cx="36" cy="21" rx="28" ry="11.4" fill={broth} />
    <path fill="none" stroke="#F4D68C" strokeWidth="2.2" strokeLinecap="round" d="M20 26c8-3 24-3 32 0M24 29c7-2 17-2 24 0M18 23c10-3 26-3 36 0" />
    <path fill="#24342A" d="m38 5 13 1-1 12H37Z" /><ellipse cx="33" cy="15" rx="8.5" ry="5" fill="#D99C7E" /><ellipse cx="33" cy="15" rx="5" ry="2.8" fill="none" stroke="#F8DCCB" strokeWidth="1.4" />
    <ellipse cx="19" cy="20" rx="7" ry="4.8" fill="#FFF9EC" /><ellipse cx="19" cy="19.6" rx="3.8" ry="2.7" fill="#F2871C" />
    <g fill="#5E9E2A"><circle cx="38" cy="21" r="3" /><circle cx="42" cy="22.5" r="2.6" /><circle cx="35" cy="23" r="2.4" /></g><path stroke="#C08A48" strokeWidth="2.8" strokeLinecap="round" d="m47 20 8 4M48 24l6 3" />
    <circle cx="32" cy="27.5" r="3.6" fill="#FFF" /><path fill="none" stroke="#E45A84" strokeWidth="1.2" d="M31 28c0-2 3-2 3 0s-4 2.5-5 0" />
  </svg>
);

export default function RamenHero({
  brand = "SUZUMEN",
  links = [
    { label: "Departures", href: "#" }, { label: "The pull", href: "#pull" }, { label: "18 hours", href: "#hours" },
    { label: "Build a bowl", href: "#build" }, { label: "Last stop", href: "#stop" },
  ],
  current = "Departures",
  ticket = { label: "Ticket", href: "#ticket" },
  bowls = BOWLS,
  start = 1,
  toppings = TOPPINGS,
  add = "Add to ticket",
  scene,
}: RamenHeroProps) {
  const [at, setAt] = useState(start), [count, setCount] = useState(0), [saved, setSaved] = useState(false);
  const bowl = bowls[at], go = (by: number) => setAt((at + by + bowls.length) % bowls.length);
  const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
  return (
    <section className="rm-hero" aria-labelledby="rm-title">
      <style>{CSS}</style>
      <div className="rm-bg"><RamenBowl className="rm-scene" word={bowl.name} broth={bowl.broth} {...scene} /></div>
      <div className="rm-veil" aria-hidden="true" />

      <header className="rm-nav">
        <a className="rm-brand" href="#">
          <svg width="46" height="46" viewBox="0 0 48 48" fill="currentColor" aria-hidden="true"><path d="M1 24h46c0 9-5 16-13 19v3H14v-3C6 40 1 33 1 24Z" /><path fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" d="M17 18c-4-5 4-7 0-13M29 18c-4-5 4-7 0-13" /></svg>
          {brand}
        </a>
        <nav aria-label="Main">
          <ul className="rm-links">
            {links.map((l) => <li key={l.label}><a href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</a></li>)}
          </ul>
        </nav>
        <a className="rm-ticket" href={ticket.href}><Icon name="ticket" size={26} />{ticket.label}<b aria-label={`${count} added`}>{count}</b></a>
        <details className="rm-menu">
          <summary aria-label="Menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg></summary>
          <ul>{links.map((l) => <li key={l.label}><a href={l.href}>{l.label}</a></li>)}</ul>
        </details>
      </header>

      <div className="rm-main">
        <div className="rm-left">
          <p className="rm-leaves">Platform {bowl.platform} &nbsp;·&nbsp; Departs {bowl.time}</p>
          <div aria-live="polite">
            <h1 className="rm-title" id="rm-title">{bowl.name}</h1>
            <p className="rm-line">{bowl.line}</p>
            <p className="rm-text">{bowl.text}</p>
            <p className="rm-price"><b>{bowl.price}</b><span>{bowl.notes.replaceAll(" ·", " ·")}</span></p>
          </div>
          <div className="rm-actions">
            <button type="button" className="rm-btn rm-dark" onClick={() => setCount(count + 1)}>{add}<Arrow /></button>
            <button type="button" className="rm-save" aria-label="Save this bowl" aria-pressed={saved} onClick={() => setSaved(!saved)}><Icon name="bookmark" size={24} /></button>
          </div>
          <ul className="rm-bowls" aria-label="Bowls">
            {bowls.map((b, i) => <li key={b.name}><button type="button" aria-label={`${b.name}, ${b.time}`} aria-pressed={i === at} onClick={() => setAt(i)}><Mini broth={b.broth} dark={i === at} /><span>{b.time}</span></button></li>)}
          </ul>
        </div>

        <div className="rm-right">
          <p className="rm-aboard"><span>Aboard</span><span>{two(sum(bowl.aboard))}/{two(sum(toppings.map((t) => t[1])))}</span></p>
          <ul className="rm-list">
            {toppings.map(([name, most], i) => {
              const n = bowl.aboard[i];
              return <li key={name} data-off={n ? undefined : true}><i>{n ? Array.from({ length: most }, (_, k) => <b key={k} data-on={k < n || undefined} />) : <Icon name="lock" size={17} />}</i>{name}{n > 0 && most > 1 && <em>+{most}</em>}</li>;
            })}
          </ul>
          <div className="rm-pager">
            <p>BOWL <b>{two(at + 1)}</b> / {two(bowls.length)}</p>
            <button type="button" aria-label="Previous bowl" onClick={() => go(-1)}><Arrow /></button>
            <button type="button" aria-label="Next bowl" onClick={() => go(1)}><Arrow /></button>
          </div>
        </div>
      </div>
    </section>
  );
}
