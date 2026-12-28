import LoneTree, { type LoneTreeProps } from "../pieces/lone-tree";
// AsciiUI · Writer hero · https://asciiui.site/templates/writer-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section for a writing tool, a reader or any calm product: a pill logo with a star, navigation with two
// buttons, an outlined badge, a large headline with one orange word, a lede, two actions, map coordinates with thin
// crosses and a row of logos, over the Lone tree scene. Plain CSS in a <style> tag (every class starts with "wr-"), so
// it needs no CSS framework. Change the words and links with props; the colours are CSS variables on .wr-hero.

type Link = { label: string; href: string };

export type WriterHeroProps = {
  brand?: string;
  links?: Link[];
  login?: Link;
  /** The filled button at the right of the navigation. */
  start?: Link;
  badge?: string;
  /** The headline, up to the orange word. */
  title?: string;
  accent?: string;
  titleEnd?: string;
  lede?: string;
  cta?: Link;
  /** The outlined play button; null hides it. */
  secondary?: Link | null;
  /** Two marks beside the headline, such as coordinates; null hides them. */
  place?: [string, string] | null;
  /** Names beside the placeholder marks. Leave empty to hide the row. */
  logos?: string[];
  /** Props for the scene behind: wind, paper colour. */
  scene?: Partial<LoneTreeProps>;
};

const CSS = `
.wr-hero{--wr-paper:#FCF3E8;--wr-ink:#121210;--wr-ink-2:#625C55;--wr-accent:#E8590C;--wr-line:rgba(18,18,16,.2);--wr-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--wr-mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace;--wr-u:clamp(9px,min(1vw,1.6svh),22px);
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,1400px);display:flex;flex-direction:column;background:var(--wr-paper);color:var(--wr-ink);font-family:var(--wr-sans);-webkit-font-smoothing:antialiased}
.wr-hero *{box-sizing:border-box}
/* The scene, its veil, the words, then its Pause button: the button stays in reach, and the pointer reaches the scene between the words. */
.wr-hero>*{position:relative;z-index:1}
.wr-bg,.wr-veil{position:absolute;inset:0;z-index:auto}.wr-scene{height:100%}
.wr-bg button[aria-label$=" animation"]{background:rgba(18,18,16,.78)!important;color:#FCF3E8!important;border:1px solid rgba(252,243,232,.34)!important;z-index:2!important;border-radius:999px!important;padding:5px 12px!important}
.wr-veil{pointer-events:none;background:radial-gradient(ellipse 44% 40% at 50% 32%,rgba(252,243,232,.86),rgba(252,243,232,0) 98%)}
.wr-main{pointer-events:none}.wr-main>*{pointer-events:auto}
.wr-nav{z-index:3;display:flex;align-items:center;width:100%;max-width:calc(var(--wr-u)*100);margin:0 auto;padding:calc(var(--wr-u)*1.5) max(20px,calc(var(--wr-u)*4.6)) 0}
.wr-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-weight:700;text-decoration:none;white-space:nowrap}
.wr-links,.wr-menu ul{margin:0;padding:0;list-style:none}
.wr-links{display:flex;align-items:center}
.wr-links a{display:inline-flex;align-items:center;gap:7px;color:inherit;text-decoration:none;white-space:nowrap;transition:color .15s,background-color .15s}
.wr-btn{display:inline-flex;align-items:center;justify-content:center;gap:11px;height:max(46px,calc(var(--wr-u)*3.8));padding:0 calc(var(--wr-u)*2);border:1px solid transparent;border-radius:999px;font-size:max(15px,calc(var(--wr-u)*1.2));font-weight:600;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s,border-color .15s}
.wr-btn:hover{transform:translateY(-1px)}
.wr-btn svg{flex:none;transition:transform .15s}.wr-btn:hover svg:last-child:not(:first-child){transform:translateX(3px)}
.wr-menu{display:none;position:relative}
.wr-menu summary{display:grid;place-items:center;width:44px;height:44px;border:1px solid var(--wr-line);border-radius:999px;list-style:none;cursor:pointer}
.wr-menu summary::-webkit-details-marker{display:none}
.wr-menu ul{position:absolute;right:0;top:52px;z-index:2;min-width:200px;padding:8px;border:1px solid var(--wr-line);border-radius:16px;background:var(--wr-paper)}
.wr-menu li a{display:block;padding:12px 14px;border-radius:10px;color:inherit;font-size:16px;font-weight:600;text-decoration:none}
.wr-hero :is(a,button,summary,input,select):focus-visible{outline:2px solid var(--wr-accent);outline-offset:3px}
.wr-nav{padding-top:calc(var(--wr-u)*1.5)}
.wr-brand{gap:12px;font-size:max(22px,calc(var(--wr-u)*1.9));letter-spacing:-.04em}
.wr-nav>nav{flex:1;display:flex;justify-content:center}
.wr-links{gap:calc(var(--wr-u)*4.4)}
.wr-links a{height:40px;font-size:max(16px,calc(var(--wr-u)*1.26));font-weight:500}.wr-links a:hover{color:#B8420A}
.wr-nav .wr-btn{height:max(44px,calc(var(--wr-u)*3.3));padding:0 calc(var(--wr-u)*1.6)}.wr-nav .wr-btn+.wr-btn{margin-left:calc(var(--wr-u)*1.1)}
.wr-line{border-color:rgba(18,18,16,.5);color:inherit;background:rgba(255,251,246,.4)}.wr-line:hover{background:#fff}.wr-nav .wr-line{border-color:var(--wr-ink)}
.wr-dark{background:#1A1A18;color:#FFFAF2}.wr-dark:hover{background:#3A3936}
.wr-main{position:relative;flex:1;display:flex;flex-direction:column;align-items:center;width:100%;padding:calc(var(--wr-u)*1.8) 20px calc(var(--wr-u)*24);text-align:center}
.wr-badge{display:inline-flex;align-items:center;gap:12px;height:max(40px,calc(var(--wr-u)*3));margin:0;padding:0 calc(var(--wr-u)*1.5);border:1px solid #F0A060;border-radius:999px;background:rgba(255,250,243,.6);font-size:max(15px,calc(var(--wr-u)*1.2));font-weight:500;letter-spacing:-.01em}
.wr-badge svg{width:1.25em;height:1.25em;color:var(--wr-accent)}
.wr-title{max-width:9.6em;margin:calc(var(--wr-u)*1.3) 0 0;font-weight:600;font-size:calc(var(--wr-u)*5.9);line-height:.95;letter-spacing:-.052em;text-wrap:balance}
.wr-title em{font-style:normal;background:linear-gradient(90deg,#EA4F06,#EE7A1A);-webkit-background-clip:text;background-clip:text;color:transparent;padding:0 .04em .08em}
.wr-lede{max-width:22.6em;margin:calc(var(--wr-u)*1.1) 0 0;font-size:max(17px,calc(var(--wr-u)*1.62));font-weight:500;line-height:1.36;letter-spacing:-.015em;color:var(--wr-ink-2)}
.wr-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:calc(var(--wr-u)*1.4);margin-top:calc(var(--wr-u)*1.6)}
.wr-actions .wr-btn{height:max(52px,calc(var(--wr-u)*4.2));padding:0 calc(var(--wr-u)*2.4);font-size:max(17px,calc(var(--wr-u)*1.45));letter-spacing:-.01em}
.wr-place{position:absolute;top:calc(var(--wr-u)*20.6);display:grid;gap:4px;margin:0;font:max(13px,calc(var(--wr-u)*1.08))/1.3 var(--wr-mono);color:#6A645C}
.wr-place svg{width:max(20px,calc(var(--wr-u)*1.6));height:auto;color:#57524B}
.wr-west{left:max(20px,calc((100% - var(--wr-u)*100)/2 + var(--wr-u)*4.8));justify-items:start}.wr-west svg{margin-left:-.7em}
.wr-east{right:max(20px,calc((100% - var(--wr-u)*100)/2 + var(--wr-u)*4.8));justify-items:end}.wr-east svg{margin-right:-.7em}
.wr-logos{position:absolute;right:max(20px,calc((100% - var(--wr-u)*100)/2 + var(--wr-u)*4.8));top:calc(var(--wr-u)*31.6);display:flex;align-items:center;gap:calc(var(--wr-u)*2.2);margin:0;padding:calc(var(--wr-u)*.3) 0 calc(var(--wr-u)*.3) calc(var(--wr-u)*2);border-left:1px solid rgba(18,18,16,.5);list-style:none}
.wr-logos li{display:flex;align-items:center;gap:9px;font-size:max(15px,calc(var(--wr-u)*1.26));font-weight:600;letter-spacing:-.02em;white-space:nowrap}
@media (max-width:1000px){.wr-nav>nav,.wr-nav .wr-line,.wr-place,.wr-logos{display:none}.wr-menu{display:block}}
@media (min-aspect-ratio:17/10){.wr-main{padding-top:calc(var(--wr-u)*.5)}.wr-title{margin-top:calc(var(--wr-u)*.9)}.wr-lede{margin-top:calc(var(--wr-u)*.8)}.wr-actions{margin-top:calc(var(--wr-u)*1.2)}}
@media (max-width:640px){.wr-title{font-size:clamp(44px,13.4vw,60px)}.wr-main{padding-bottom:360px}}
/* On very wide screens the section grows taller, so the words stay clear of the scene. */
@media (min-aspect-ratio:2/1) and (min-width:1200px){.wr-hero{min-height:clamp(100svh,50vw,1400px)}}
@media (max-width:1000px){.wr-nav,.wr-main{padding-inline:max(20px,3vw)}.wr-nav{gap:10px}.wr-brand{margin-right:auto}.wr-nav .wr-btn+.wr-btn{margin-left:0}}
@media (max-width:380px){.wr-nav .wr-btn{display:none}}
@media (prefers-reduced-motion:reduce){.wr-hero :is(a,button,svg){transition:none}.wr-btn:hover,.wr-btn:hover svg{transform:none!important}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

const Play = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9.4" /><path d="M10.2 8.5v7l5.6-3.5Z" fill="currentColor" stroke="none" /></svg>
);

const Spark = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 1.5c1 6.2 3.8 9.4 10.5 10.5C15.8 13.1 13 16.3 12 22.5 11 16.3 8.2 13.1 1.5 12 8.2 10.9 11 7.7 12 1.5Z" /></svg>
);

/** Placeholder marks for the logos: swap them for your customers' own. */
const MARKS = ["M12 2.6 20 7.3v9.4L12 21.4 4 16.7V7.3ZM12 8v8M8.4 10v4M15.6 10v4", "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM7 13.4l2.6-5 2.8 7.6 2-4.6h2.6", "M21 3.4 3.4 10.6l6 2.3L12 20.4ZM21 3.4 9.4 12.9", "M4 18.4a8 8 0 0 1 16 0M8 18.4a4 4 0 0 1 8 0M12 6.4V4"];
const Mark = ({ n }: { n: number }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={MARKS[n % MARKS.length]} /></svg>
);

export default function WriterHero({
  brand = "Quillmere",
  links = [{ label: "Product", href: "#product" }, { label: "Pricing", href: "#pricing" }, { label: "Manifesto", href: "#manifesto" }, { label: "About us", href: "#about" }],
  login = { label: "Sign in", href: "#login" },
  start = { label: "Get started", href: "#start" },
  badge = "The AI workspace for writers",
  title = "The AI",
  accent = "workspace",
  titleEnd = "for one thing at a time.",
  lede = "A quiet AI companion for essays, deep thinking and writing worth a second draft.",
  cta = { label: "Explore Quillmere", href: "#explore" },
  secondary = { label: "Watch overview", href: "#overview" },
  place = ["35.6762° N", "139.6503° E"],
  logos = ["Inkfield", "Paperwren", "Marginel"],
  scene,
}: WriterHeroProps) {
  return (
    <section className="wr-hero" aria-labelledby="wr-title">
      <style>{CSS}</style>
      <div className="wr-bg"><LoneTree className="wr-scene" safeArea={{ x: 20, y: 10, w: 60, h: 37 }} {...scene} /></div>
      <div className="wr-veil" aria-hidden="true" />

      <header className="wr-nav">
        <a className="wr-brand" href="#">
          <svg width="50" height="34" viewBox="0 0 50 34" aria-hidden="true"><rect width="50" height="34" rx="15" fill="currentColor" /><path fill="var(--wr-paper)" d="M25 6c1.2 7.2 3.8 9.8 11 11-7.2 1.2-9.8 3.8-11 11-1.2-7.2-3.8-9.8-11-11 7.2-1.2 9.8-3.8 11-11Z" /></svg>
          {brand}
        </a>
        <nav aria-label="Main">
          <ul className="wr-links">{links.map((l) => <li key={l.label}><a href={l.href}>{l.label}</a></li>)}</ul>
        </nav>
        <a className="wr-btn wr-line" href={login.href}>{login.label}</a>
        <a className="wr-btn wr-dark" href={start.href}>{start.label}<Arrow /></a>
        <details className="wr-menu">
          <summary aria-label="Menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg></summary>
          <ul>{links.map((l) => <li key={l.label}><a href={l.href}>{l.label}</a></li>)}</ul>
        </details>
      </header>

      <div className="wr-main">
        <p className="wr-badge"><Spark />{badge}</p>
        <h1 className="wr-title" id="wr-title">{title} <em>{accent}</em> {titleEnd}</h1>
        <p className="wr-lede">{lede}</p>
        <div className="wr-actions">
          <a className="wr-btn wr-dark" href={cta.href}>{cta.label}<Arrow /></a>
          {secondary && <a className="wr-btn wr-line" href={secondary.href}><Play />{secondary.label}</a>}
        </div>
        {place && place.map((p, i) => <p key={p} className={`wr-place wr-${i ? "east" : "west"}`} aria-hidden="true">{p}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M12 1v22M1 12h22" /></svg></p>)}
        {logos.length > 0 && <ul className="wr-logos" aria-label="Used by">{logos.map((name, i) => <li key={name}><Mark n={i} />{name}</li>)}</ul>}
      </div>
    </section>
  );
}
