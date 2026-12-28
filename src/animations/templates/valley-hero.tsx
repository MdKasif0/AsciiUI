import MistyValley, { type MistyValleyProps } from "../pieces/misty-valley";
// AsciiUI · Valley hero · https://asciiui.site/templates/valley-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section for a product that saves people time: navigation with a login button, a badge, a serif headline
// with two icon tiles between its words and a brush-underlined green second line, a lede, two actions, three benefits
// and a row of customer logos, over the Misty valley scene. Plain CSS in a <style> tag (every class starts with
// "vh-"), so it needs no CSS framework. Change the words and links with props; the colours are CSS variables on .vh-
// hero.

type Link = { label: string; href: string };
type Benefit = { icon: keyof typeof ICONS; label: string };

export type ValleyHeroProps = {
  brand?: string;
  links?: Link[];
  /** The button at the right of the navigation. */
  action?: Link;
  badge?: string;
  /** The first line, in two parts: a tile follows each of them. */
  title?: [string, string];
  /** The second line, in green italics over a brush stroke. */
  accent?: string;
  lede?: string;
  cta?: Link;
  /** The outlined button; null hides it. */
  secondary?: Link | null;
  /** Three read best. Leave empty to hide them. */
  benefits?: Benefit[];
  trust?: string;
  /** Your customers' names, each beside a placeholder mark. Leave empty to hide the row. */
  logos?: string[];
  /** Props for the scene behind: wind, mist, sky colour. */
  scene?: Partial<MistyValleyProps>;
};

const CSS = `
.vh-hero{--vh-paper:#F4F8F6;--vh-ink:#10281D;--vh-ink-2:#3B4F45;--vh-accent:#1C4A33;--vh-leaf:#7CC465;--vh-line:rgba(16,40,29,.24);--vh-serif:"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;--vh-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--vh-u:clamp(9px,min(1vw,1.6svh),22px);
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,1400px);display:flex;flex-direction:column;background:var(--vh-paper);color:var(--vh-ink);font-family:var(--vh-sans);-webkit-font-smoothing:antialiased}
.vh-hero *{box-sizing:border-box}
/* The scene, its veil, the words, then its Pause button: the button stays in reach, and the pointer reaches the scene between the words. */
.vh-hero>*{position:relative;z-index:1}
.vh-bg,.vh-veil{position:absolute;inset:0;z-index:auto}.vh-scene{height:100%}
.vh-bg button[aria-label$=" animation"]{background:rgba(14,40,26,.7)!important;color:#fff!important;border:1px solid rgba(255,255,255,.3)!important;z-index:2!important;border-radius:999px!important;padding:5px 12px!important}
.vh-veil{pointer-events:none;background:radial-gradient(ellipse 46% 46% at 50% 40%,rgba(246,249,248,.86),rgba(246,249,248,0) 96%),linear-gradient(0deg,rgba(8,34,20,.82),rgba(8,34,20,0) 21%)}
.vh-main{pointer-events:none}.vh-main>*{pointer-events:auto}
.vh-nav{z-index:3;display:flex;align-items:center;width:100%;max-width:calc(var(--vh-u)*100);margin:0 auto;padding:calc(var(--vh-u)*1.5) max(20px,calc(var(--vh-u)*18.5)) 0}
.vh-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-weight:700;text-decoration:none;white-space:nowrap}
.vh-links,.vh-menu ul{margin:0;padding:0;list-style:none}
.vh-links{display:flex;align-items:center}
.vh-links a{display:inline-flex;align-items:center;gap:7px;color:inherit;text-decoration:none;white-space:nowrap;transition:color .15s,background-color .15s}
.vh-btn{display:inline-flex;align-items:center;justify-content:center;gap:11px;height:max(46px,calc(var(--vh-u)*3.8));padding:0 calc(var(--vh-u)*2);border:1px solid transparent;border-radius:999px;font-size:max(15px,calc(var(--vh-u)*1.2));font-weight:600;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s,border-color .15s}
.vh-btn:hover{transform:translateY(-1px)}
.vh-btn svg{flex:none;transition:transform .15s}.vh-btn:hover svg:last-child:not(:first-child){transform:translateX(3px)}
.vh-menu{display:none;position:relative}
.vh-menu summary{display:grid;place-items:center;width:44px;height:44px;border:1px solid var(--vh-line);border-radius:999px;list-style:none;cursor:pointer}
.vh-menu summary::-webkit-details-marker{display:none}
.vh-menu ul{position:absolute;right:0;top:52px;z-index:2;min-width:200px;padding:8px;border:1px solid var(--vh-line);border-radius:16px;background:var(--vh-paper)}
.vh-menu li a{display:block;padding:12px 14px;border-radius:10px;color:inherit;font-size:16px;font-weight:600;text-decoration:none}
.vh-hero :is(a,button,summary,input,select):focus-visible{outline:2px solid var(--vh-accent);outline-offset:3px}
.vh-brand{font-size:max(22px,calc(var(--vh-u)*2));letter-spacing:-.03em}
.vh-nav>nav{flex:1;display:flex;margin-left:calc(var(--vh-u)*2.6);padding-left:calc(var(--vh-u)*2.8);border-left:1px solid var(--vh-line)}
.vh-links{gap:calc(var(--vh-u)*2.6)}
.vh-links a{height:32px;font-size:max(14px,calc(var(--vh-u)*1.12));font-weight:500}.vh-links a:hover{color:#3F8A4C}
.vh-nav .vh-btn{height:max(40px,calc(var(--vh-u)*2.9));padding:0 calc(var(--vh-u)*1.4);font-size:max(14px,calc(var(--vh-u)*1.08))}
.vh-line{border-color:rgba(16,40,29,.62);color:inherit;background:rgba(255,255,255,.34)}.vh-line:hover{background:rgba(255,255,255,.8)}
.vh-main{flex:1;display:flex;flex-direction:column;align-items:center;width:100%;padding:calc(var(--vh-u)*3) 20px calc(var(--vh-u)*3);text-align:center}
.vh-badge{display:inline-flex;align-items:center;gap:12px;height:max(38px,calc(var(--vh-u)*2.8));margin:0;padding:0 calc(var(--vh-u)*1.3);border-radius:999px;background:rgba(205,230,196,.86);font-size:max(14px,calc(var(--vh-u)*1.1));font-weight:600}
.vh-title{margin:calc(var(--vh-u)*1.7) 0 0;font-family:var(--vh-serif);font-weight:500;font-size:calc(var(--vh-u)*6);line-height:1.13;letter-spacing:-.03em}
.vh-title>span{display:flex;align-items:center;justify-content:center;gap:.24em}
.vh-tile{display:grid;place-items:center;width:1.06em;height:.98em;border-radius:.24em;background:var(--vh-leaf);color:#0F2B1D}.vh-tile svg{width:.58em;height:.58em}
.vh-tile:last-child{background:#0F2B20;color:#fff}
.vh-title em{position:relative;display:inline-block;color:var(--vh-accent)}
.vh-title em svg{position:absolute;left:34%;bottom:-.17em;width:58%;height:.17em;color:var(--vh-leaf)}
.vh-lede{max-width:41em;margin:calc(var(--vh-u)*2.5) 0 0;font-size:max(16px,calc(var(--vh-u)*1.36));line-height:1.55;color:var(--vh-ink-2);text-wrap:pretty}
.vh-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:calc(var(--vh-u)*1.5);margin-top:calc(var(--vh-u)*1.9)}
.vh-solid{min-width:calc(var(--vh-u)*15.4);background:#124229;color:#fff}.vh-solid:hover{background:#0B3420}
.vh-benefits{display:flex;flex-wrap:wrap;justify-content:center;margin:calc(var(--vh-u)*2.1) 0 0;padding:0;list-style:none;font-size:max(14px,calc(var(--vh-u)*1.08));font-weight:500}
.vh-benefits li{display:flex;align-items:center;gap:12px;padding:4px calc(var(--vh-u)*2.1)}
.vh-benefits li+li{border-left:1px solid var(--vh-line)}
.vh-trust{width:min(100%,max(620px,calc(var(--vh-u)*51)));margin-top:auto;padding-top:32px;color:#fff}
.vh-trust p{display:flex;align-items:center;gap:calc(var(--vh-u)*1.4);margin:0;font-size:max(12px,calc(var(--vh-u)*.92));font-weight:600;letter-spacing:.09em;text-transform:uppercase}
.vh-trust p::before,.vh-trust p::after{content:"";flex:1;height:1px;background:rgba(255,255,255,.5)}
.vh-logos{display:flex;flex-wrap:wrap;justify-content:center;gap:10px calc(var(--vh-u)*3.6);margin:calc(var(--vh-u)*1.3) 0 0;padding:0;list-style:none}
.vh-logos li{display:flex;align-items:center;gap:9px;font-size:max(16px,calc(var(--vh-u)*1.36));font-weight:700;letter-spacing:-.02em}
@media (max-width:1000px){.vh-nav>nav{display:none}.vh-lede{max-width:26em;text-wrap:balance}.vh-menu{display:block}}
@media (max-width:640px){.vh-title{font-size:clamp(38px,11.4vw,52px);line-height:1.1}.vh-title>span{flex-wrap:wrap;gap:.12em .22em}.vh-lede{margin-top:26px}.vh-benefits{display:none}.vh-main{padding-bottom:48px}.vh-logos{gap:8px 22px}.vh-logos li{font-size:15px}.vh-veil{background:linear-gradient(180deg,rgba(246,249,248,.4),rgba(246,249,248,.8) 22%,rgba(246,249,248,.7) 48%,rgba(246,249,248,0) 66%),linear-gradient(0deg,rgba(8,34,20,.86),rgba(8,34,20,0) 26%)}}
@media (max-width:1000px){.vh-nav,.vh-main{padding-inline:max(20px,3vw)}.vh-nav{gap:10px}.vh-brand{margin-right:auto}.vh-nav .vh-btn+.vh-btn{margin-left:0}}
@media (prefers-reduced-motion:reduce){.vh-hero :is(a,button,svg){transition:none}.vh-btn:hover,.vh-btn:hover svg{transform:none!important}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

const Spark = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 1.5c1 6.2 3.8 9.4 10.5 10.5C15.8 13.1 13 16.3 12 22.5 11 16.3 8.2 13.1 1.5 12 8.2 10.9 11 7.7 12 1.5Z" /></svg>
);

/** Placeholder marks for the logos: swap them for your customers' own. */
const MARKS = ["M12 2.6 20 7.3v9.4L12 21.4 4 16.7V7.3ZM12 8v8M8.4 10v4M15.6 10v4", "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM7 13.4l2.6-5 2.8 7.6 2-4.6h2.6", "M21 3.4 3.4 10.6l6 2.3L12 20.4ZM21 3.4 9.4 12.9", "M4 18.4a8 8 0 0 1 16 0M8 18.4a4 4 0 0 1 8 0M12 6.4V4"];
const Mark = ({ n }: { n: number }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={MARKS[n % MARKS.length]} /></svg>
);

/** 24 × 24 line icons. Add your own paths and use them by name. */
const ICONS = {
  bolt: "M13 2 4 14h7l-1 8 9-12h-7Z",
  layers: "m12 3 9 5-9 5-9-5ZM3 12.5l9 5 9-5M3 17l9 5 9-5",
  shield: "M12 3l8 3v6c0 4.6-3.2 7.8-8 9-4.8-1.2-8-4.4-8-9V6Zm-3.4 9 2.4 2.4 4.6-4.8",
  flow: "M9.5 3.5h5v5h-5ZM3.5 15.5h5v5h-5ZM15.5 15.5h5v5h-5ZM12 8.5v3.5M6 15.5V12h12v3.5",
  phone: "M6.5 3.5 10 4l1 4.4-2 1.6a12 12 0 0 0 5 5l1.6-2 4.4 1 .5 3.5c-.2 1.6-1.6 2.8-3.2 2.6C9.5 19.4 4.6 14.5 3.9 6.7 3.7 5.1 4.9 3.7 6.5 3.5Z",
};
const Icon = ({ name, size = 22 }: { name: keyof typeof ICONS; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>
);

export default function ValleyHero({
  brand = "Ringvale",
  links = [{ label: "Product", href: "#product" }, { label: "Features", href: "#features" }, { label: "Pricing", href: "#pricing" }, { label: "Solutions", href: "#solutions" }],
  action = { label: "Log in", href: "#login" },
  badge = "AI-powered call automation",
  title = ["Automate", "sales calls"],
  accent = "with smart AI.",
  lede = "Ringvale sorts every message, marks the ones that matter and drafts the replies, so your team spends less time in the call log.",
  cta = { label: "Get started", href: "#start" },
  secondary = { label: "See how it works", href: "#how" },
  benefits = [{ icon: "bolt", label: "Faster responses" }, { icon: "layers", label: "Sorted for you" }, { icon: "shield", label: "Private by default" }],
  trust = "Trusted by modern teams",
  logos = ["Tolvane", "Brightfen", "Okerra", "Pellmont"],
  scene,
}: ValleyHeroProps) {
  return (
    <section className="vh-hero" aria-labelledby="vh-title">
      <style>{CSS}</style>
      <div className="vh-bg"><MistyValley className="vh-scene" safeArea={{ x: 24, y: 14, w: 52, h: 50 }} {...scene} /></div>
      <div className="vh-veil" aria-hidden="true" />

      <header className="vh-nav">
        <a className="vh-brand" href="#">{brand}</a>
        <nav aria-label="Main">
          <ul className="vh-links">{links.map((l) => <li key={l.label}><a href={l.href}>{l.label}</a></li>)}</ul>
        </nav>
        <a className="vh-btn vh-line" href={action.href}>{action.label}<Arrow /></a>
        <details className="vh-menu">
          <summary aria-label="Menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg></summary>
          <ul>{links.map((l) => <li key={l.label}><a href={l.href}>{l.label}</a></li>)}</ul>
        </details>
      </header>

      <div className="vh-main">
        <p className="vh-badge"><Spark />{badge}</p>
        <h1 className="vh-title" id="vh-title">
          <span>
            {title[0]} <i className="vh-tile"><Icon name="flow" /></i> {title[1]} <i className="vh-tile"><Icon name="phone" /></i>
          </span>{" "}
          <em>
            {accent}
            <svg viewBox="0 0 300 16" preserveAspectRatio="none" fill="currentColor" aria-hidden="true"><path d="M2 13C70 4 190 1 298 6c-60 0-120 1-176 6 40-3 90-3 118-1C170 9 80 11 2 13Z" /></svg>
          </em>
        </h1>
        <p className="vh-lede">{lede}</p>
        <div className="vh-actions">
          <a className="vh-btn vh-solid" href={cta.href}>{cta.label}<Arrow /></a>
          {secondary && (
            <a className="vh-btn vh-line" href={secondary.href}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 3.5v17L20.5 12Z" /></svg>
              {secondary.label}
            </a>
          )}
        </div>
        {benefits.length > 0 && <ul className="vh-benefits">{benefits.map((b) => <li key={b.label}><Icon name={b.icon} />{b.label}</li>)}</ul>}
        {logos.length > 0 && (
          <div className="vh-trust">
            <p>{trust}</p>
            <ul className="vh-logos">{logos.map((name, i) => <li key={name}><Mark n={i} />{name}</li>)}</ul>
          </div>
        )}
      </div>
    </section>
  );
}
