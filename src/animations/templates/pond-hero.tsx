"use client";
// AsciiUI · Pond hero · https://asciiui.site/templates/pond-hero
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties } from "react";
import LilyPond, { type LilyPondProps } from "../pieces/lily-pond";

// A full hero section for an archive, a studio or a quiet shop: a lotus logo, lower-case navigation, a giant wordmark,
// a glass radio card that plays, an italic serif headline, a text and a button, over the Lily pond scene. Plain CSS in
// a <style> tag (every class starts with "pd-"), so it needs no CSS framework. Change the words and links with props;
// the colours are CSS variables on .pd-hero.

type Link = { label: string; href: string };
/** A track. With src it plays that file; without, the browser makes the sound of a pond. */
type Track = { name: string; seconds: number; src?: string };

export type PondHeroProps = {
  brand?: string;
  /** The giant word over the water. Defaults to the brand. */
  wordmark?: string;
  /** Navigation links; the one whose label matches current has a dot under it. */
  links?: Link[];
  current?: string;
  /** The search icon; null hides it. */
  search?: Link | null;
  /** The radio card; null hides it. */
  radio?: { title: string; text: string } | null;
  tracks?: Track[];
  title?: string;
  lede?: string;
  cta?: Link;
  /** Props for the scene behind: ripple, sun, koi colour, water colour. */
  scene?: Partial<LilyPondProps>;
};

const CSS = `
.pd-hero{--pd-paper:#04190F;--pd-ink:#FFF3DC;--pd-ink-2:#E3E0CB;--pd-accent:#FFF3DC;--pd-leaf:#5E9A1E;--pd-line:rgba(255,243,220,.3);--pd-serif:"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;--pd-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--pd-u:clamp(9px,min(1vw,1.6svh),22px);
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,1400px);display:flex;flex-direction:column;background:var(--pd-paper);color:var(--pd-ink);font-family:var(--pd-sans);-webkit-font-smoothing:antialiased}
.pd-hero *{box-sizing:border-box}
/* The scene, its veil, the words, then its Pause button: the button stays in reach, and the pointer reaches the scene between the words. */
.pd-hero>*{position:relative;z-index:1}
.pd-bg,.pd-veil{position:absolute;inset:0;z-index:auto}.pd-scene{height:100%}
.pd-bg button[aria-label$=" animation"]{background:rgba(4,25,15,.7)!important;color:#FFF3DC!important;border:1px solid rgba(255,243,220,.34)!important;z-index:2!important;border-radius:999px!important;padding:5px 12px!important}
.pd-veil{pointer-events:none;background:linear-gradient(180deg,rgba(2,14,9,.66),rgba(2,14,9,0) 15%),radial-gradient(ellipse 34% 56% at 11% 84%,rgba(2,16,10,.86),rgba(2,16,10,0))}
.pd-main{pointer-events:none}.pd-main>*{pointer-events:auto}
.pd-nav{z-index:3;display:flex;align-items:center;width:100%;max-width:calc(var(--pd-u)*100);margin:0 auto;padding:calc(var(--pd-u)*1.5) max(20px,calc(var(--pd-u)*6.1)) 0}
.pd-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-weight:700;text-decoration:none;white-space:nowrap}
.pd-links,.pd-menu ul{margin:0;padding:0;list-style:none}
.pd-links{display:flex;align-items:center}
.pd-links a{display:inline-flex;align-items:center;gap:7px;color:inherit;text-decoration:none;white-space:nowrap;transition:color .15s,background-color .15s}
.pd-btn{display:inline-flex;align-items:center;justify-content:center;gap:11px;height:max(46px,calc(var(--pd-u)*3.8));padding:0 calc(var(--pd-u)*2);border:1px solid transparent;border-radius:999px;font-size:max(15px,calc(var(--pd-u)*1.2));font-weight:600;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s,border-color .15s}
.pd-btn:hover{transform:translateY(-1px)}
.pd-btn svg{flex:none;transition:transform .15s}.pd-btn:hover svg:last-child:not(:first-child){transform:translateX(3px)}
.pd-menu{display:none;position:relative}
.pd-menu summary{display:grid;place-items:center;width:44px;height:44px;border:1px solid var(--pd-line);border-radius:999px;list-style:none;cursor:pointer}
.pd-menu summary::-webkit-details-marker{display:none}
.pd-menu ul{position:absolute;right:0;top:52px;z-index:2;min-width:200px;padding:8px;border:1px solid var(--pd-line);border-radius:16px;background:var(--pd-paper)}
.pd-menu li a{display:block;padding:12px 14px;border-radius:10px;color:inherit;font-size:16px;font-weight:600;text-decoration:none}
.pd-hero :is(a,button,summary,input,select):focus-visible{outline:2px solid var(--pd-accent);outline-offset:3px}
.pd-nav{padding-top:calc(var(--pd-u)*1.6)}
.pd-brand{gap:16px;font-family:var(--pd-serif);font-size:max(26px,calc(var(--pd-u)*2.5));font-style:italic;font-weight:500;letter-spacing:-.02em}
.pd-nav>nav{flex:1;display:flex;justify-content:center;margin-left:calc(var(--pd-u)*4);border-left:1px solid var(--pd-line)}
.pd-links{gap:calc(var(--pd-u)*2.9)}
.pd-links a{position:relative;height:40px;font-size:max(16px,calc(var(--pd-u)*1.3))}
.pd-links a::after{content:"";position:absolute;left:50%;bottom:-1px;width:7px;height:7px;margin-left:-3.5px;border-radius:9px;background:currentColor;opacity:0;transition:opacity .15s}
.pd-links a:hover::after{opacity:.5}.pd-links a[aria-current=page]::after{opacity:1}
.pd-icon{display:grid;place-items:center;width:44px;height:44px;margin-right:12px;border-radius:999px;color:inherit;transition:background-color .15s}
.pd-menu{display:block;margin-right:-10px}.pd-menu summary{border-color:transparent;transition:background-color .15s}
.pd-icon:hover,.pd-menu summary:hover{background:rgba(255,243,220,.14)}
.pd-word{position:absolute;left:54.5%;bottom:calc(var(--pd-u)*25.2);margin:0;transform:translateX(-50%);font-family:var(--pd-serif);font-weight:500;font-size:calc(var(--pd-u)*17);line-height:.74;letter-spacing:-.045em;color:#FFF0D6;white-space:nowrap;pointer-events:none}
.pd-main{flex:1;display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-end;width:100%;max-width:calc(var(--pd-u)*100);margin:0 auto;padding:calc(var(--pd-u)*4) max(20px,calc(var(--pd-u)*6.2)) calc(var(--pd-u)*4.6)}
.pd-radio{width:min(100%,max(310px,calc(var(--pd-u)*21.6)));margin-left:calc(var(--pd-u)*-1.2);padding:calc(var(--pd-u)*1.2);border:1px solid rgba(214,236,196,.4);border-radius:20px;background:linear-gradient(140deg,rgba(84,122,82,.5),rgba(22,60,42,.46));-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.pd-radio header{display:flex;align-items:center;gap:calc(var(--pd-u)*1)}
.pd-radio header p{flex:1;margin:0;min-width:0}
.pd-radio em{display:block;font-family:var(--pd-serif);font-size:max(20px,calc(var(--pd-u)*1.5));line-height:1.1}
.pd-radio header span{display:block;margin-top:3px;font-size:max(11.5px,calc(var(--pd-u)*.8));line-height:1.3;color:var(--pd-ink-2)}
.pd-eq{flex:none}.pd-eq path{transform-origin:18px 18px}
.pd-radio[data-on] .pd-eq path{animation:pd-eq 1.1s ease-in-out infinite alternate}
.pd-radio[data-on] .pd-eq path:nth-of-type(2n){animation-delay:-.45s;animation-duration:.8s}.pd-radio[data-on] .pd-eq path:nth-of-type(3n){animation-delay:-.8s;animation-duration:1.4s}
@keyframes pd-eq{from{transform:scaleY(.45)}to{transform:scaleY(1.35)}}
.pd-radio button{display:grid;flex:none;place-items:center;width:40px;height:40px;padding:0;border:0;border-radius:999px;background:none;color:inherit;cursor:pointer;transition:background-color .15s}
.pd-radio button:hover{background:rgba(255,243,220,.14)}.pd-radio button[aria-pressed=true]{background:rgba(255,243,220,.2)}.pd-radio button[aria-label=Like][aria-pressed=true] svg{fill:currentColor}
.pd-radio header button{margin:-6px -8px -6px 0}
.pd-radio input{-webkit-appearance:none;appearance:none;display:block;width:100%;height:20px;margin:calc(var(--pd-u)*.6) 0 0;background:none;cursor:pointer}
.pd-radio input::-webkit-slider-runnable-track{height:3px;border-radius:9px;background:linear-gradient(90deg,var(--pd-ink) var(--pd-at),rgba(255,243,220,.36) var(--pd-at))}
.pd-radio input::-moz-range-track{height:3px;border-radius:9px;background:linear-gradient(90deg,var(--pd-ink) var(--pd-at),rgba(255,243,220,.36) var(--pd-at))}
.pd-radio input::-webkit-slider-thumb{-webkit-appearance:none;width:11px;height:11px;margin-top:-4px;border-radius:9px;background:var(--pd-ink)}
.pd-radio input::-moz-range-thumb{width:11px;height:11px;border:0;border-radius:9px;background:var(--pd-ink)}
.pd-time{display:flex;justify-content:space-between;margin:2px 0 0;font-size:max(12px,calc(var(--pd-u)*.86));font-variant-numeric:tabular-nums}
.pd-keys{display:flex;align-items:center;justify-content:space-between;margin:calc(var(--pd-u)*.3) -8px 0}
.pd-radio .pd-play{width:max(48px,calc(var(--pd-u)*3.2));height:max(48px,calc(var(--pd-u)*3.2));background:var(--pd-ink);color:#123522}.pd-radio .pd-play:hover{background:#fff}
.pd-title{max-width:5.6em;margin:calc(var(--pd-u)*2.2) 0 0;font-family:var(--pd-serif);font-style:italic;font-weight:500;font-size:calc(var(--pd-u)*3.9);line-height:.95;letter-spacing:-.025em}
.pd-lede{max-width:19em;margin:calc(var(--pd-u)*1) 0 0;font-size:max(16px,calc(var(--pd-u)*1.3));line-height:1.42;color:var(--pd-ink-2);text-wrap:pretty}
.pd-cream{height:max(48px,calc(var(--pd-u)*3.4));margin-top:calc(var(--pd-u)*1.7);background:var(--pd-ink);color:#123522}.pd-cream:hover{background:#fff}
@media (max-width:1199px) and (orientation:landscape){.pd-word{left:63%;font-size:calc(var(--pd-u)*15.5)}}
@media (max-width:1000px){.pd-nav>nav{display:none}.pd-word{bottom:auto;top:max(110px,14svh);left:50%;font-size:min(27vw,210px)}}
@media (max-width:640px){.pd-main{padding-top:calc(36vw + 90px);padding-bottom:84px}.pd-radio{margin-left:0}.pd-title{font-size:46px}.pd-veil{background:linear-gradient(180deg,rgba(2,14,9,.6),rgba(2,14,9,0) 14%,rgba(2,14,9,0) 44%,rgba(2,16,10,.74) 72%,rgba(2,16,10,.86))}}
@media (prefers-reduced-motion:reduce){.pd-radio[data-on] .pd-eq path{animation:none}}
@media (max-width:1000px) and (orientation:landscape){.pd-word{left:69%;top:auto;bottom:calc(var(--pd-u)*25.2);font-size:17vw}}
@media (max-width:1000px){.pd-nav,.pd-main{padding-inline:max(20px,3vw)}.pd-nav{gap:10px}.pd-brand{margin-right:auto}.pd-nav .pd-btn+.pd-btn{margin-left:0}}
@media (prefers-reduced-motion:reduce){.pd-hero :is(a,button,svg){transition:none}.pd-btn:hover,.pd-btn:hover svg{transform:none!important}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

/** 24 × 24 line icons. Add your own paths and use them by name. */
const ICONS = {
  search: "M10.8 17.6a6.8 6.8 0 1 0 0-13.6 6.8 6.8 0 0 0 0 13.6ZM16 16l4.6 4.6",
  heart: "M12 20S4 15.2 4 9.6A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8 2.6C20 15.2 12 20 12 20Z",
  shuffle: "M3 7h3.5C11.5 7 12.5 17 17.5 17H21M18 14l3 3-3 3M3 17h3.5c1.7 0 2.9-1.1 3.9-2.7M13.6 9.7C14.6 8.1 15.8 7 17.5 7H21M18 4l3 3-3 3",
  prev: "M18.5 5.5v13L9 12ZM5.5 5.5v13",
  next: "M5.5 5.5v13L15 12ZM18.5 5.5v13",
  repeat: "M17 3l3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4",
};
const Icon = ({ name, size = 22 }: { name: keyof typeof ICONS; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>
);

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** A pond with no recording: soft noise that laps like water, and drops that ring. Returns the way to stop it. */
function pond(track: number) {
  const ctx = new AudioContext(), out = ctx.createGain(), low = ctx.createBiquadFilter(), water = ctx.createBufferSource();
  const size = ctx.sampleRate * 6, buffer = ctx.createBuffer(1, size, ctx.sampleRate), data = buffer.getChannelData(0);
  let seed = 7 + track, v = 0;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < size; i++) { v = (v + (rand() * 2 - 1) * 0.02) / 1.02; data[i] = v * 3 * Math.sin((Math.PI * i) / size); }
  low.frequency.value = [520, 1500, 360][track % 3];
  water.buffer = buffer; water.loop = true; water.connect(low).connect(out).connect(ctx.destination); water.start();
  const drop = () => {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + rand() * 0.3, f = [523, 587, 659, 784, 880, 1047][Math.floor(rand() * 6)] / [1, 0.5, 2][track % 3];
    o.frequency.setValueAtTime(f * 1.04, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.06);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
    o.connect(g).connect(out); o.start(t); o.stop(t + 1.9);
  };
  const id = setInterval(() => { if (rand() < 0.7) drop(); }, [900, 240, 1300][track % 3]);
  out.gain.value = 0; out.gain.setTargetAtTime(0.45, ctx.currentTime, 0.4);
  return () => { clearInterval(id); out.gain.setTargetAtTime(0, ctx.currentTime, 0.1); setTimeout(() => ctx.close(), 600); };
}

/** The radio: play, seek, skip, shuffle, repeat and like. Nothing sounds until play is pressed. */
function Radio({ title, text, tracks }: { title: string; text: string; tracks: Track[] }) {
  const [n, setN] = useState(0), [at, setAt] = useState(42), [on, setOn] = useState(false);
  const [liked, setLiked] = useState(false), [shuffle, setShuffle] = useState(false), [repeat, setRepeat] = useState(false);
  const audio = useRef<HTMLAudioElement>(null), track = tracks[n], count = tracks.length;
  const go = (by: number) => { setN((n + by + count) % count); setAt(0); };
  const end = () => (repeat ? setAt(0) : go(shuffle && count > 2 ? 2 : 1));
  const seek = (s: number) => { setAt(s); if (audio.current) audio.current.currentTime = s; };
  useEffect(() => {
    if (!on) return;
    if (!track.src) return pond(n);
    const el = audio.current;
    void el?.play();
    return () => el?.pause();
  }, [on, n, track.src]);
  // Without a file there is no audio clock, so the card counts the seconds itself.
  useEffect(() => {
    if (!on || track.src) return;
    const id = setTimeout(() => (at + 1 < track.seconds ? setAt(at + 1) : end()), 1000);
    return () => clearTimeout(id);
  });
  return (
    <section className="pd-radio" aria-label={title} data-on={on || undefined}>
      {track.src && <audio ref={audio} src={track.src} preload="none" onTimeUpdate={(e) => setAt(e.currentTarget.currentTime)} onEnded={end} />}
      <header>
        <svg className="pd-eq" width="36" height="36" viewBox="0 0 36 36" stroke="var(--pd-ink)" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="18" cy="18" r="18" fill="var(--pd-leaf)" stroke="none" />{[4, 8, 13, 9, 5].map((h, i) => <path key={i} d={`M${10 + i * 4} ${18 - h / 2}v${h}`} />)}</svg>
        <p><em>{title}</em><span aria-live="polite">{on ? `Now playing: ${track.name}` : text}</span></p>
        <button type="button" aria-label="Like" aria-pressed={liked} onClick={() => setLiked(!liked)}><Icon name="heart" /></button>
      </header>
      <input type="range" min={0} max={track.seconds} step={1} value={at} aria-label="Position" aria-valuetext={`${clock(at)} of ${clock(track.seconds)}`} onChange={(e) => seek(+e.target.value)} style={{ "--pd-at": `${(at / track.seconds) * 100}%` } as CSSProperties} />
      <p className="pd-time"><span>{clock(at)}</span><span>{clock(track.seconds)}</span></p>
      <div className="pd-keys">
        <button type="button" aria-label="Shuffle" aria-pressed={shuffle} onClick={() => setShuffle(!shuffle)}><Icon name="shuffle" size={20} /></button>
        <button type="button" aria-label="Previous track" onClick={() => go(-1)}><Icon name="prev" /></button>
        <button type="button" className="pd-play" aria-label={on ? "Pause the radio" : "Play the radio"} onClick={() => setOn(!on)}><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={on ? "M7 5h3.4v14H7ZM13.6 5H17v14h-3.4Z" : "M8 4.8v14.4L19.5 12Z"} /></svg></button>
        <button type="button" aria-label="Next track" onClick={() => go(1)}><Icon name="next" /></button>
        <button type="button" aria-label="Repeat" aria-pressed={repeat} onClick={() => setRepeat(!repeat)}><Icon name="repeat" size={20} /></button>
      </div>
    </section>
  );
}

export default function PondHero({
  brand = "nuphar",
  wordmark = brand,
  links = [
    { label: "home", href: "#" }, { label: "shallows", href: "#shallows" }, { label: "sunk", href: "#sunk" }, { label: "specimens", href: "#specimens" },
    { label: "the jar", href: "#jar" }, { label: "about", href: "#about" }, { label: "contact", href: "#contact" },
  ],
  current = "home",
  search = { label: "Search", href: "#search" },
  radio = { title: "Pond radio", text: "Ambient sounds from the pond and beyond." },
  tracks = [{ name: "The shallows", seconds: 207 }, { name: "Rain on lilies", seconds: 184 }, { name: "Silver evening", seconds: 232 }],
  title = "the shallow end",
  lede = "A small archive of sunlight, silt and things that drift.",
  cta = { label: "Enter the archive", href: "#archive" },
  scene,
}: PondHeroProps) {
  return (
    <section className="pd-hero" aria-labelledby="pd-title">
      <style>{CSS}</style>
      <div className="pd-bg"><LilyPond className="pd-scene" {...scene} /></div>
      <div className="pd-veil" aria-hidden="true" />

      <header className="pd-nav">
        <a className="pd-brand" href="#">
          <svg width="46" height="34" viewBox="0 0 46 34" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true"><path fill="#E9A92E" stroke="#F6C860" d="M23 3c5 5 7 10.5 7 16.5 0 4-2.5 7.5-7 9.5-4.5-2-7-5.5-7-9.5C16 13.5 18 8 23 3Z" /><path d="M14.5 10C10 11.5 7.5 13 6 15c1.5 8 8 13.5 17 14 9-.5 15.5-6 17-14-1.5-2-4-3.5-8.5-5M6.5 19.5C4 19.5 2.5 20 1 21c3 6.5 11 10.5 22 10.5S42 27.5 45 21c-1.5-1-3-1.5-5.5-1.5" /></svg>
          {brand}
        </a>
        <nav aria-label="Main">
          <ul className="pd-links">
            {links.map((l) => <li key={l.label}><a href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</a></li>)}
          </ul>
        </nav>
        {search && <a className="pd-icon" href={search.href} aria-label={search.label}><Icon name="search" size={24} /></a>}
        <details className="pd-menu">
          <summary aria-label="Menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg></summary>
          <ul>{links.map((l) => <li key={l.label}><a href={l.href}>{l.label}</a></li>)}</ul>
        </details>
      </header>

      <p className="pd-word" aria-hidden="true">{wordmark}</p>

      <div className="pd-main">
        {radio && tracks.length > 0 && <Radio {...radio} tracks={tracks} />}
        <h1 className="pd-title" id="pd-title">{title}</h1>
        <p className="pd-lede">{lede}</p>
        <a className="pd-btn pd-cream" href={cta.href}>{cta.label}<Arrow /></a>
      </div>
    </section>
  );
}
