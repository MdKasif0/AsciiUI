"use client";
// AsciiUI · Pup hero · https://asciiui.site/templates/pup-hero
// MIT licence. Free for personal and commercial use. No credit needed.

import { useState, type CSSProperties } from "react";
import GrumpyPup, { type GrumpyPupProps } from "../pieces/grumpy-pup";

// A full hero section for a game, an app or a brand with a character: pill navigation around a centred logo, a badge,
// a three-line heavy headline, a text, two actions, a crowd of small portraits, three cards and a slider that sets how
// grumpy the pup is, over the Grumpy pup scene. Plain CSS in a <style> tag (every class starts with "pu-"), so it
// needs no CSS framework. Change the words and links with props; the colours are CSS variables on .pu-hero.

type Link = { label: string; href: string };
type Card = { title: string; href: string; picture: "pup" | "side" | "bone" };

export type PupHeroProps = {
  brand?: string;
  /** Links on the left; the one whose label matches current is filled. */
  links?: Link[];
  current?: string;
  /** Links on the right. */
  more?: Link[];
  /** The search icon; null hides it. */
  search?: Link | null;
  badge?: string;
  /** The headline, one string per line; the yellow line comes after them. */
  title?: string[];
  accent?: string;
  lede?: string;
  cta?: Link;
  /** The round play button; null hides it. */
  secondary?: Link | null;
  /** How grumpy he starts, from 0 (a smirk) to 1 (fury). */
  grump?: number;
  /** The two ends of the slider. */
  moods?: [string, string];
  /** The number after the portraits: a sample, so use your own or leave it empty. */
  crowd?: string;
  news?: { title: string; text: string };
  /** Three fit. Leave empty to hide them. */
  cards?: Card[];
  /** Props for the scene behind: grump, room colour. */
  scene?: Partial<GrumpyPupProps>;
};

const CSS = `
.pu-hero{--pu-paper:#4A0B0B;--pu-ink:#FFEBD3;--pu-ink-2:#F0C6B2;--pu-accent:#FFC43D;--pu-cream:#FFE6BF;--pu-dark:#2A0E0A;--pu-line:rgba(255,205,186,.36);--pu-display:"Arial Black",ui-sans-serif,system-ui,"Segoe UI Black",Impact,sans-serif;--pu-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--pu-u:clamp(9px,min(1vw,1.6svh),22px);
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,1400px);display:flex;flex-direction:column;background:var(--pu-paper);color:var(--pu-ink);font-family:var(--pu-sans);-webkit-font-smoothing:antialiased}
.pu-hero *{box-sizing:border-box}
/* The scene, its veil, the words, then its Pause button: the button stays in reach, and the pointer reaches the scene between the words. */
.pu-hero>*{position:relative;z-index:1}
.pu-bg,.pu-veil{position:absolute;inset:0;z-index:auto}.pu-scene{height:100%}
.pu-bg button[aria-label$=" animation"]{background:rgba(42,14,10,.72)!important;color:#FFEBD3!important;border:1px solid rgba(255,235,211,.34)!important;z-index:2!important;border-radius:999px!important;padding:5px 12px!important}
.pu-veil{pointer-events:none;background:radial-gradient(ellipse 36% 62% at 6% 52%,rgba(52,6,8,.7),rgba(52,6,8,0)),radial-gradient(ellipse 30% 60% at 100% 62%,rgba(52,6,8,.6),rgba(52,6,8,0))}
.pu-main{pointer-events:none}.pu-main>*{pointer-events:auto}
.pu-nav{z-index:3;display:flex;align-items:center;width:100%;max-width:calc(var(--pu-u)*100);margin:0 auto;padding:calc(var(--pu-u)*1.5) max(20px,calc(var(--pu-u)*3.6)) 0}
.pu-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-weight:700;text-decoration:none;white-space:nowrap}
.pu-links,.pu-menu ul{margin:0;padding:0;list-style:none}
.pu-links{display:flex;align-items:center}
.pu-links a{display:inline-flex;align-items:center;gap:7px;color:inherit;text-decoration:none;white-space:nowrap;transition:color .15s,background-color .15s}
.pu-btn{display:inline-flex;align-items:center;justify-content:center;gap:11px;height:max(46px,calc(var(--pu-u)*3.8));padding:0 calc(var(--pu-u)*2);border:1px solid transparent;border-radius:999px;font-size:max(15px,calc(var(--pu-u)*1.2));font-weight:600;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s,border-color .15s}
.pu-btn:hover{transform:translateY(-1px)}
.pu-btn svg{flex:none;transition:transform .15s}.pu-btn:hover svg:last-child:not(:first-child){transform:translateX(3px)}
.pu-menu{display:none;position:relative}
.pu-menu summary{display:grid;place-items:center;width:44px;height:44px;border:1px solid var(--pu-line);border-radius:999px;list-style:none;cursor:pointer}
.pu-menu summary::-webkit-details-marker{display:none}
.pu-menu ul{position:absolute;right:0;top:52px;z-index:2;min-width:200px;padding:8px;border:1px solid var(--pu-line);border-radius:16px;background:var(--pu-paper)}
.pu-menu li a{display:block;padding:12px 14px;border-radius:10px;color:inherit;font-size:16px;font-weight:600;text-decoration:none}
.pu-hero :is(a,button,summary,input,select):focus-visible{outline:2px solid var(--pu-accent);outline-offset:3px}
.pu-nav,.pu-main{max-width:calc(var(--pu-u)*124)}
.pu-nav{justify-content:space-between;gap:12px;padding-top:calc(var(--pu-u)*1.6)}
.pu-group{display:flex;align-items:center;gap:calc(var(--pu-u)*.8)}
.pu-group>ul{display:flex;gap:calc(var(--pu-u)*.8);margin:0;padding:0;list-style:none}
.pu-group>ul a{display:inline-flex;align-items:center;height:max(40px,calc(var(--pu-u)*2.8));padding:0 calc(var(--pu-u)*1.45);border-radius:999px;background:rgba(255,206,186,.17);color:inherit;font-size:max(15px,calc(var(--pu-u)*1.2));font-weight:700;text-decoration:none;transition:background-color .15s}
.pu-group>ul a:hover{background:rgba(255,206,186,.3)}.pu-group>ul a[aria-current=page]{background:var(--pu-cream);color:var(--pu-dark)}
.pu-icon{display:grid;place-items:center;width:44px;height:44px;border-radius:999px;color:inherit;transition:background-color .15s}.pu-icon:hover{background:rgba(255,206,186,.2)}
.pu-face{display:block;flex:none;width:max(44px,calc(var(--pu-u)*3.2));aspect-ratio:1;overflow:hidden;border:2px solid var(--pu-ink);border-radius:999px;background:radial-gradient(circle at 40% 28%,#C83E30,#5A0E0E)}
.pu-face svg{display:block;width:100%;height:100%;transform:translateY(5%)}
.pu-brand{position:absolute;left:50%;gap:12px;transform:translateX(-50%);font-size:max(26px,calc(var(--pu-u)*2.4));font-weight:800;letter-spacing:-.03em}.pu-brand svg{color:var(--pu-accent)}
.pu-main{flex:1;display:flex;justify-content:space-between;gap:24px;width:100%;margin:0 auto;padding:calc(var(--pu-u)*7.4) max(20px,calc(var(--pu-u)*3.6)) max(42px,calc(var(--pu-u)*2.9))}
.pu-left,.pu-right{display:flex;flex-direction:column;justify-content:flex-end;gap:calc(var(--pu-u)*2.2)}.pu-right{align-items:flex-end;justify-content:space-between;padding-top:calc(var(--pu-u)*6.6)}
.pu-badge{display:flex;align-items:center;gap:calc(var(--pu-u)*.9);margin:0;font-size:max(13px,calc(var(--pu-u)*1.08));font-weight:700;letter-spacing:.09em;text-transform:uppercase}
.pu-badge i{display:grid;place-items:center;width:max(28px,calc(var(--pu-u)*1.9));aspect-ratio:1;border-radius:99px;background:var(--pu-accent);color:var(--pu-dark)}
.pu-title{margin:calc(var(--pu-u)*1.5) 0 0;font-family:var(--pu-display);font-weight:900;font-size:calc(var(--pu-u)*5.5);line-height:.92;letter-spacing:-.055em;text-transform:uppercase}
.pu-title span,.pu-title em{display:block;font-style:normal}.pu-title em{color:var(--pu-accent)}
.pu-lede{max-width:25.5em;margin:calc(var(--pu-u)*1.5) 0 0;font-size:max(16px,calc(var(--pu-u)*1.22));line-height:1.48;color:var(--pu-ink-2);text-wrap:pretty}
.pu-actions{display:flex;align-items:center;gap:calc(var(--pu-u)*1.7);margin-top:calc(var(--pu-u)*2.1)}
.pu-cream{height:max(54px,calc(var(--pu-u)*4.2));padding:0 calc(var(--pu-u)*2.6);background:var(--pu-cream);color:var(--pu-dark);font-size:max(17px,calc(var(--pu-u)*1.4));font-weight:700}.pu-cream:hover{background:#FFF4DF}
.pu-watch{display:flex;align-items:center;gap:calc(var(--pu-u)*1.1);color:inherit;font-size:max(15px,calc(var(--pu-u)*1.1));font-weight:700;line-height:1.25;text-decoration:none}
.pu-watch i{display:grid;place-items:center;width:max(48px,calc(var(--pu-u)*3.4));aspect-ratio:1;border:1.5px solid var(--pu-ink);border-radius:99px;transition:background-color .15s}.pu-watch:hover i{background:rgba(255,206,186,.24)}
.pu-watch span{max-width:4em}
.pu-mood{width:calc(var(--pu-u)*25.5);max-width:100%}
.pu-mood input{-webkit-appearance:none;appearance:none;display:block;width:100%;height:28px;margin:0;background:none;cursor:grab}.pu-mood input:active{cursor:grabbing}
.pu-mood input::-webkit-slider-runnable-track{height:2px;background:linear-gradient(90deg,var(--pu-cream) var(--pu-at),rgba(255,205,186,.42) var(--pu-at))}
.pu-mood input::-moz-range-track{height:2px;background:linear-gradient(90deg,var(--pu-cream) var(--pu-at),rgba(255,205,186,.42) var(--pu-at))}
.pu-mood input::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;margin-top:-7px;border-radius:99px;background:#FFF4DF;box-shadow:0 0 0 5px rgba(255,216,160,.22),0 0 18px 4px rgba(255,196,110,.6);transition:box-shadow .15s}
.pu-mood input::-moz-range-thumb{width:16px;height:16px;border:0;border-radius:99px;background:#FFF4DF;box-shadow:0 0 0 5px rgba(255,216,160,.22),0 0 18px 4px rgba(255,196,110,.6)}
.pu-mood input:hover::-webkit-slider-thumb{box-shadow:0 0 0 8px rgba(255,216,160,.26),0 0 22px 6px rgba(255,196,110,.7)}
.pu-mood p{display:flex;justify-content:space-between;margin:2px 0 0;font-size:max(13px,calc(var(--pu-u)*.92));letter-spacing:.03em;color:var(--pu-ink-2)}
.pu-news{width:max(200px,calc(var(--pu-u)*17.7))}
.pu-crowd{display:flex;align-items:center}.pu-crowd .pu-face{border-color:var(--pu-cream)}.pu-crowd .pu-face+.pu-face,.pu-crowd b{margin-left:min(calc(var(--pu-u)*-.7),calc(var(--pu-u)*.9 - 22px))}
.pu-crowd b{display:grid;place-items:center;height:max(44px,calc(var(--pu-u)*3.2));min-width:max(44px,calc(var(--pu-u)*3.2));padding:0 7px;border-radius:99px;background:var(--pu-accent);color:var(--pu-dark);font-size:max(14px,calc(var(--pu-u)*1.02))}
.pu-news h2{margin:calc(var(--pu-u)*1.1) 0 0;font-size:max(20px,calc(var(--pu-u)*1.75));font-weight:800;line-height:1.05;letter-spacing:-.02em}
.pu-news p{margin:calc(var(--pu-u)*.7) 0 0;font-size:max(15px,calc(var(--pu-u)*1.16));color:var(--pu-ink-2)}
.pu-news hr{width:56px;height:2px;margin:calc(var(--pu-u)*1.7) 0 0;border:0;background:var(--pu-accent)}
.pu-cards{display:flex;gap:calc(var(--pu-u)*1);margin:0;padding:0;list-style:none}
.pu-cards a{position:relative;display:flex;flex-direction:column;justify-content:space-between;width:calc(var(--pu-u)*12.4);height:calc(var(--pu-u)*13.2);padding:calc(var(--pu-u)*1.2);overflow:hidden;border:1px solid var(--pu-line);border-radius:22px;background:linear-gradient(150deg,rgba(214,72,58,.42),rgba(70,8,10,.62));color:inherit;text-decoration:none;transition:border-color .15s,transform .15s}
.pu-cards li:last-child a{width:calc(var(--pu-u)*9.8)}.pu-cards a:hover{border-color:rgba(255,226,206,.8);transform:translateY(-3px)}
.pu-cards b{max-width:6.2em;font-size:max(14px,calc(var(--pu-u)*1.14));font-weight:800;line-height:1.06;letter-spacing:-.01em}
.pu-cards li:nth-child(2) b{max-width:7em}
.pu-cards span{position:relative;display:inline-flex;align-items:center;align-self:flex-start;gap:6px;height:max(30px,calc(var(--pu-u)*2.3));padding:0 calc(var(--pu-u)*.95);border-radius:99px;background:var(--pu-cream);color:var(--pu-dark);font-size:max(13px,calc(var(--pu-u)*1.02));font-weight:700}
.pu-cards a>svg{position:absolute;right:-20%;bottom:-4%;width:78%;transition:transform .2s}.pu-cards li:nth-child(2) a>svg{right:-42%}.pu-cards li:last-child a>svg{right:6%;bottom:33%;width:62%}
.pu-cards a:hover>svg{transform:rotate(-3deg) scale(1.04)}
@media (max-width:1199px) and (orientation:landscape){.pu-lede{max-width:14.2em}}
@media (max-width:1000px){.pu-group>ul,.pu-right,.pu-group>.pu-icon:last-of-type{display:none}.pu-menu{display:block}}
@media (max-width:640px),(max-width:1000px) and (orientation:portrait){.pu-main{padding-block:26px 46px}.pu-title{font-size:clamp(60px,9vw,84px)}.pu-left{justify-content:space-between}.pu-actions{gap:18px}.pu-mood{width:min(100%,320px);margin-top:310px}.pu-veil{background:linear-gradient(180deg,rgba(52,6,8,.5),rgba(52,6,8,.36) 44%,rgba(52,6,8,0) 58%)}}
@media (prefers-reduced-motion:reduce){.pu-cards a:hover,.pu-cards a:hover>svg{transform:none}}
/* On a small screen held sideways there is only one column of words, so the scene moves over to make room. */
@media (max-width:1000px) and (orientation:landscape){.pu-bg{left:15%}.pu-bg div{background:none!important}.pu-bg canvas{-webkit-mask-image:linear-gradient(90deg,#0000,#000 16%);mask-image:linear-gradient(90deg,#0000,#000 16%)}}
/* On very wide screens the scene keeps its framing in the middle, and its sides fade into the background. */
@media (min-aspect-ratio:2/1) and (min-height:640px){.pu-bg,.pu-veil{left:50%;right:auto;width:calc(clamp(640px,100svh,1400px)*1.78);transform:translateX(-50%)}.pu-bg div{background:none!important}.pu-bg canvas,.pu-veil{-webkit-mask-image:linear-gradient(90deg,#0000,#000 18%,#000 82%,#0000);mask-image:linear-gradient(90deg,#0000,#000 18%,#000 82%,#0000)}}
@media (max-width:1000px){.pu-nav,.pu-main{padding-inline:max(20px,3vw)}.pu-nav{gap:10px}.pu-brand{margin-right:auto}.pu-nav .pu-btn+.pu-btn{margin-left:0}}
@media (max-width:480px){.pu-brand{gap:7px;font-size:21px}.pu-brand svg{width:22px;height:22px}}
@media (prefers-reduced-motion:reduce){.pu-hero :is(a,button,svg){transition:none}.pu-btn:hover,.pu-btn:hover svg{transform:none!important}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

/** 24 × 24 line icons. Add your own paths and use them by name. */
const ICONS = {
  search: "M10.8 17.6a6.8 6.8 0 1 0 0-13.6 6.8 6.8 0 0 0 0 13.6ZM16 16l4.6 4.6",
  dots: "M5 5h.01M12 5h.01M19 5h.01M5 12h.01M12 12h.01M19 12h.01M5 19h.01M12 19h.01M19 19h.01",
};
const Icon = ({ name, size = 22 }: { name: keyof typeof ICONS; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>
);

const Paw = ({ size = 36 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" fill="currentColor" aria-hidden="true"><path d="M18 17c5 0 10.5 6 10.5 11 0 3.5-2.5 5-5.5 5-2 0-3-1-5-1s-3 1-5 1c-3 0-5.5-1.5-5.5-5C7.5 23 13 17 18 17Z" /><ellipse cx="4.8" cy="15.5" rx="3.6" ry="4.8" transform="rotate(-22 4.8 15.5)" /><ellipse cx="12.5" cy="8" rx="3.8" ry="5.2" transform="rotate(-6 12.5 8)" /><ellipse cx="23.5" cy="8" rx="3.8" ry="5.2" transform="rotate(6 23.5 8)" /><ellipse cx="31.2" cy="15.5" rx="3.6" ry="4.8" transform="rotate(22 31.2 15.5)" /></svg>
);

/** The pup in small, for the avatar, the crowd and the cards. Original art, so it can ship with your site. */
const Pup = ({ fur = "#F7E3C9", patch = "#C47C3A", look = 0 }: { fur?: string; patch?: string; look?: number }) => (
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <path fill="#9E1618" d="M16 101c2-15 15-22 34-22s32 7 34 22Z" /><path fill="#D42A26" d="M33 80c9-6 25-6 34 0l3 10c-11 6-29 6-40 0Z" />
    <path stroke="#8E1416" strokeWidth="1.4" d="M37 80v11M43 78v13M50 77v14M57 78v13M63 80v11" />
    <path fill={patch} d="M31 20C12 13 3 33 6 55c1 14 13 20 20 11 6-8 2-26 9-38Z" /><path fill={patch} d="M69 20c19-7 28 13 25 35-1 14-13 20-20 11-6-8-2-26-9-38Z" />
    <path fill="#3A1408" opacity=".22" d="M31 26c-8 9-9 22-8 36 1 5 1 6 3 4 6-8 2-26 9-38ZM69 26c8 9 9 22 8 36-1 5-1 6-3 4-6-8-2-26-9-38Z" />
    <path fill={fur} d="M50 15c24 0 34 14 34 33S71 81 50 81 16 67 16 48s10-33 34-33Z" />
    <path fill={patch} d="M57 15.4C76 17 84 30 84 48c0 5-7 9-15 8-11-1-17-9-16-20 .5-9 6-12 4-20.6Z" />
    <path fill="#4A1C0C" opacity=".13" d="M16 50c1 18 13 31 34 31s33-13 34-31c-3 13-15 21-34 21S19 63 16 50Z" />
    <path fill="#FFF8EE" d="M25 43l19 5c-1 7-5 10-10 10s-9-5-9-15ZM75 43l-19 5c1 7 5 10 10 10s9-5 9-15Z" />
    <g fill="#2A0E0A"><circle cx={36.5 + look} cy="50" r="5.2" /><circle cx={63.5 + look} cy="50" r="5.2" /></g>
    <path fill="none" stroke="#2A0E0A" strokeWidth="2.6" strokeLinecap="round" d="M24 42.5 45 48M76 42.5 55 48M42 71c3-5 13-5 16 0" />
    <path fill="#3A1410" d="M43 58c2-3 12-3 14 0 1 4-4 7-7 7s-8-3-7-7Z" /><g fill="#FFF"><circle cx={35 + look} cy="48.5" r="1.5" /><circle cx={62 + look} cy="48.5" r="1.5" /><ellipse cx="48" cy="58.6" rx="2.4" ry="1.1" opacity=".7" /></g>
  </svg>
);
const Bone = () => (
  <svg viewBox="0 0 100 100" aria-hidden="true"><g transform="rotate(-26 50 50)"><path fill="#A9692A" d="M27 45c-8-9-22 1-14 10-8 9 6 19 14 10h46c8 9 22-1 14-10 8-9-6-19-14-10Z" /><path fill="#EDB463" d="M27 41c-8-9-22 1-14 10-8 9 6 19 14 10h46c8 9 22-1 14-10 8-9-6-19-14-10Z" /><path fill="none" stroke="#FFDFA2" strokeWidth="2.4" strokeLinecap="round" d="M16 42c3-3 7-2 9 2h48c3-4 6-5 9-3" /><g fill="#B5752F"><circle cx="40" cy="51" r="1.9" /><circle cx="50" cy="51" r="1.9" /><circle cx="60" cy="51" r="1.9" /></g></g></svg>
);
const CROWD = [["#F7E3C9", "#C47C3A", 0], ["#EFD6BA", "#8A4A22", 3], ["#F9EBD6", "#D9A25A", -3], ["#F4E8D8", "#B79B82", 2], ["#FFF3E2", "#E6C49C", -2]] as const;

export default function PupHero({
  brand = "Grumpkin",
  links = [{ label: "Home", href: "#" }, { label: "Story", href: "#story" }, { label: "Squad", href: "#squad" }],
  current = "Home",
  more = [{ label: "Missions", href: "#missions" }, { label: "Playground", href: "#playground" }],
  search = { label: "Search", href: "#search" },
  badge = "A serious dog's game",
  title = ["Sit.", "Stay."],
  accent = "Judge.",
  lede = "Meet Biscuit, a very small pup with a very large grudge. He stares down squirrels, doorbells and your questionable life choices.",
  cta = { label: "Start now", href: "#start" },
  secondary = { label: "Watch him", href: "#watch" },
  grump = 0.8,
  moods = ["01 Unmoved", "02 Outraged"],
  crowd = "+12k",
  news = { title: "The Grumpkin mission starts now", text: "No tail wagging around." },
  cards = [
    { title: "Face the grumpy trials", href: "#trials", picture: "pup" },
    { title: "The most judged pup has arrived", href: "#arrived", picture: "side" },
    { title: "Treat economy", href: "#treats", picture: "bone" },
  ],
  scene,
}: PupHeroProps) {
  const [mood, setMood] = useState(Math.round(grump * 100));
  return (
    <section className="pu-hero" aria-labelledby="pu-title">
      <style>{CSS}</style>
      <div className="pu-bg"><GrumpyPup className="pu-scene" grump={mood / 100} {...scene} /></div>
      <div className="pu-veil" aria-hidden="true" />

      <header className="pu-nav">
        <nav className="pu-group" aria-label="Main">
          <span className="pu-face"><Pup /></span>
          <ul>{links.map((l) => <li key={l.label}><a href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</a></li>)}</ul>
        </nav>
        <a className="pu-brand" href="#"><Paw />{brand}</a>
        <nav className="pu-group" aria-label="More">
          <ul>{more.map((l) => <li key={l.label}><a href={l.href}>{l.label}</a></li>)}</ul>
          {search && <a className="pu-icon" href={search.href} aria-label={search.label}><Icon name="search" size={28} /></a>}
          <a className="pu-icon" href="#all" aria-label="Everything"><svg width="28" height="28" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" aria-hidden="true"><path d={ICONS.dots} /></svg></a>
          <details className="pu-menu">
            <summary aria-label="Menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg></summary>
            <ul>{[...links, ...more].map((l) => <li key={l.label}><a href={l.href}>{l.label}</a></li>)}</ul>
          </details>
        </nav>
      </header>

      <div className="pu-main">
        <div className="pu-left">
          <div>
            <p className="pu-badge"><i><Paw size={19} /></i>{badge}</p>
            <h1 className="pu-title" id="pu-title">
              {title.map((line) => <span key={line}>{line}{" "}</span>)}
              <em>{accent}</em>
            </h1>
            <p className="pu-lede">{lede}</p>
            <div className="pu-actions">
              <a className="pu-btn pu-cream" href={cta.href}>{cta.label}<Arrow /></a>
              {secondary && <a className="pu-watch" href={secondary.href}><i><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7.5 4.5v15L20 12Z" /></svg></i><span>{secondary.label}</span></a>}
            </div>
          </div>
          <div className="pu-mood">
            <input type="range" min={0} max={100} value={mood} aria-label="How grumpy he is" aria-valuetext={`${mood}% grumpy`} onChange={(e) => setMood(+e.target.value)} style={{ "--pu-at": `${mood}%` } as CSSProperties} />
            <p aria-hidden="true"><span>{moods[0]}</span><span>{moods[1]}</span></p>
          </div>
        </div>

        <div className="pu-right">
          <div className="pu-news">
            <div className="pu-crowd">
              {CROWD.map(([fur, patch, look]) => <span key={patch} className="pu-face"><Pup fur={fur} patch={patch} look={look} /></span>)}
              {crowd && <b>{crowd}</b>}
            </div>
            <h2>{news.title}</h2>
            <p>{news.text}</p>
            <hr />
          </div>
          {cards.length > 0 && (
            <ul className="pu-cards">
              {cards.map((c) => <li key={c.title}><a href={c.href}><b>{c.title}</b>{c.picture === "bone" ? <Bone /> : <Pup look={c.picture === "side" ? -4 : 0} />}<span>Go<Arrow /></span></a></li>)}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
