import IslandGrove, { type IslandGroveProps } from "../pieces/island-grove";
// AsciiUI · Grove hero · https://asciiui.site/templates/grove-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section for a platform that wants to feel calm and solid: navigation with drop-down menus, a leaf badge,
// a heavy headline that ends in green over a drawn stroke, a lede, two actions, three features and customer logos on
// the water, over the Island grove scene. Plain CSS in a <style> tag (every class starts with "gr-"), so it needs no
// CSS framework. Change the words and links with props; the colours are CSS variables on .gr-hero.

type Link = { label: string; href: string };
/** A link with a menu shows it on hover and on keyboard focus. */
type NavLink = Link & { menu?: Link[] };
/** Two short lines beside an icon. */
type Feature = { icon: keyof typeof ICONS; lines: [string, string] };

export type GroveHeroProps = {
  brand?: string;
  links?: NavLink[];
  login?: Link;
  /** The filled button at the right of the navigation. */
  demo?: Link;
  badge?: string;
  /** The headline, one string per line; the green line comes after them. */
  title?: string[];
  accent?: string;
  lede?: string;
  cta?: Link;
  /** The outlined button; null hides it. */
  secondary?: Link | null;
  /** Three read best. Leave empty to hide them. */
  features?: Feature[];
  trust?: string;
  /** Your customers' names, each beside a placeholder mark. Leave empty to hide the row. */
  logos?: string[];
  /** Props for the scene behind: wind, ripple, sky colour. */
  scene?: Partial<IslandGroveProps>;
};

const CSS = `
.gr-hero{--gr-paper:#FCF4E8;--gr-ink:#0C120E;--gr-ink-2:#525A53;--gr-accent:#1F5E22;--gr-line:rgba(12,18,14,.2);--gr-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--gr-u:clamp(9px,min(1vw,1.6svh),22px);
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,1400px);display:flex;flex-direction:column;background:var(--gr-paper);color:var(--gr-ink);font-family:var(--gr-sans);-webkit-font-smoothing:antialiased}
.gr-hero *{box-sizing:border-box}
/* The scene, its veil, the words, then its Pause button: the button stays in reach, and the pointer reaches the scene between the words. */
.gr-hero>*{position:relative;z-index:1}
.gr-bg,.gr-veil{position:absolute;inset:0;z-index:auto}.gr-scene{height:100%}
.gr-bg button[aria-label$=" animation"]{background:rgba(18,32,26,.74)!important;color:#fff!important;border:1px solid rgba(255,255,255,.3)!important;z-index:2!important;border-radius:999px!important;padding:5px 12px!important}
.gr-veil{pointer-events:none;background:radial-gradient(ellipse 50% 66% at 16% 36%,rgba(252,244,232,.8),rgba(252,244,232,0) 98%),linear-gradient(0deg,rgba(18,32,36,.74),rgba(18,32,36,.52) 8%,rgba(18,32,36,0) 20%)}
.gr-main{pointer-events:none}.gr-main>*{pointer-events:auto}
.gr-nav{z-index:3;display:flex;align-items:center;width:100%;max-width:calc(var(--gr-u)*100);margin:0 auto;padding:calc(var(--gr-u)*1.5) max(20px,calc(var(--gr-u)*4.2)) 0}
.gr-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-weight:700;text-decoration:none;white-space:nowrap}
.gr-links,.gr-menu ul{margin:0;padding:0;list-style:none}
.gr-links{display:flex;align-items:center}
.gr-links a{display:inline-flex;align-items:center;gap:7px;color:inherit;text-decoration:none;white-space:nowrap;transition:color .15s,background-color .15s}
.gr-btn{display:inline-flex;align-items:center;justify-content:center;gap:11px;height:max(46px,calc(var(--gr-u)*3.8));padding:0 calc(var(--gr-u)*2);border:1px solid transparent;border-radius:999px;font-size:max(15px,calc(var(--gr-u)*1.2));font-weight:600;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s,border-color .15s}
.gr-btn:hover{transform:translateY(-1px)}
.gr-btn svg{flex:none;transition:transform .15s}.gr-btn:hover svg:last-child:not(:first-child){transform:translateX(3px)}
.gr-menu{display:none;position:relative}
.gr-menu summary{display:grid;place-items:center;width:44px;height:44px;border:1px solid var(--gr-line);border-radius:999px;list-style:none;cursor:pointer}
.gr-menu summary::-webkit-details-marker{display:none}
.gr-menu ul{position:absolute;right:0;top:52px;z-index:2;min-width:200px;padding:8px;border:1px solid var(--gr-line);border-radius:16px;background:var(--gr-paper)}
.gr-menu li a{display:block;padding:12px 14px;border-radius:10px;color:inherit;font-size:16px;font-weight:600;text-decoration:none}
.gr-hero :is(a,button,summary,input,select):focus-visible{outline:2px solid var(--gr-accent);outline-offset:3px}
.gr-links li{position:relative}
.gr-links ul{position:absolute;left:50%;top:calc(100% + 8px);z-index:2;min-width:190px;margin:0;padding:8px;list-style:none;border:1px solid var(--gr-line);border-radius:16px;background:var(--gr-paper);opacity:0;visibility:hidden;transform:translate(-50%,-4px);transition:opacity .15s,transform .15s,visibility .15s}
.gr-links ul::before{content:"";position:absolute;inset:-14px 0 100%}
.gr-links li:hover>ul,.gr-links li:focus-within>ul{opacity:1;visibility:visible;transform:translate(-50%,0);transition:opacity .15s,transform .15s}
.gr-links ul a{display:block;height:auto;padding:11px 14px;border-radius:10px;font-size:15px}
.gr-links li>a svg{transition:transform .15s}.gr-links li:hover>a svg{transform:rotate(180deg)}
.gr-brand{gap:12px;font-size:max(22px,calc(var(--gr-u)*2));letter-spacing:-.03em}
.gr-brand svg{color:var(--gr-accent)}
.gr-nav>nav{flex:1;display:flex;justify-content:center}
.gr-links{gap:calc(var(--gr-u)*3)}
.gr-links a{height:40px;font-size:max(15px,calc(var(--gr-u)*1.2));font-weight:500}.gr-links a:hover{color:#2F7A2C}
.gr-nav .gr-btn{height:max(42px,calc(var(--gr-u)*3.2));padding:0 calc(var(--gr-u)*1.6);font-size:max(14px,calc(var(--gr-u)*1.12))}.gr-nav .gr-btn+.gr-btn{margin-left:12px}
.gr-line{border-color:rgba(12,18,14,.3);color:inherit;background:rgba(255,252,246,.5)}.gr-line:hover{background:#fff}
.gr-dark{background:#1C4F20;color:#fff}.gr-dark:hover{background:#143D18}
.gr-green{background:linear-gradient(100deg,#3B7F1C,#22601F);color:#fff}.gr-green:hover{background:linear-gradient(100deg,#326E17,#1B5119)}
.gr-main{flex:1;display:flex;flex-direction:column;align-items:flex-start;width:100%;max-width:calc(var(--gr-u)*100);margin:0 auto;padding:calc(var(--gr-u)*1.8) max(20px,calc(var(--gr-u)*6.5)) calc(var(--gr-u)*2.4)}
.gr-badge{display:inline-flex;align-items:center;gap:12px;height:max(38px,calc(var(--gr-u)*2.9));margin:0;padding:0 calc(var(--gr-u)*1.5) 0 calc(var(--gr-u)*1.1);border:1px solid rgba(12,18,14,.24);border-radius:999px;background:rgba(255,252,246,.6);font-size:max(14px,calc(var(--gr-u)*1.14));font-weight:500}
.gr-badge svg{color:#4B9A2A}
.gr-title{margin:calc(var(--gr-u)*1.3) 0 0;font-weight:700;font-size:calc(var(--gr-u)*5.7);line-height:.95;letter-spacing:-.04em}
.gr-title span{display:block;width:fit-content}
.gr-title span:last-child{position:relative;padding-bottom:.08em;background:linear-gradient(100deg,#12401A,#2F7A2C);-webkit-background-clip:text;background-clip:text;color:transparent}
.gr-title svg{position:absolute;right:-2%;bottom:-.1em;width:68%;height:.12em;color:#A6D07F}
.gr-lede{max-width:27em;margin:calc(var(--gr-u)*1.8) 0 0;font-size:max(17px,calc(var(--gr-u)*1.46));line-height:1.45;color:var(--gr-ink-2);text-wrap:pretty}
.gr-actions{display:flex;flex-wrap:wrap;gap:calc(var(--gr-u)*1.3);margin-top:calc(var(--gr-u)*1.7)}
.gr-actions .gr-btn{height:max(50px,calc(var(--gr-u)*4));padding:0 calc(var(--gr-u)*2.5);font-size:max(16px,calc(var(--gr-u)*1.32))}
.gr-features{display:flex;margin:calc(var(--gr-u)*1.8) 0 0;padding:0;list-style:none;font-size:max(14px,calc(var(--gr-u)*1.12));font-weight:500;line-height:1.35}
.gr-features li{display:flex;align-items:center;gap:calc(var(--gr-u)*1.2);padding:0 calc(var(--gr-u)*2.2)}
.gr-features li:first-child{padding-left:0}.gr-features li+li{border-left:1px solid var(--gr-line)}
.gr-features svg{width:max(26px,calc(var(--gr-u)*2.2));height:auto}.gr-features span{display:block}
.gr-trust{display:flex;flex-wrap:wrap;align-items:center;gap:12px calc(var(--gr-u)*2.6);margin-top:auto;padding-top:36px;color:#fff;font-size:max(14px,calc(var(--gr-u)*1.1))}
.gr-trust p{margin:0;padding-right:calc(var(--gr-u)*2.1);border-right:1px solid rgba(255,255,255,.5);line-height:2.2}
.gr-logos{display:flex;flex-wrap:wrap;gap:8px calc(var(--gr-u)*2.6);margin:0;padding:0;list-style:none}
.gr-logos li{display:flex;align-items:center;gap:9px;font-size:max(16px,calc(var(--gr-u)*1.36));font-weight:700;letter-spacing:-.02em}
@media (max-width:1199px){.gr-features li{gap:10px;padding:0 13px}}
@media (max-width:1000px){.gr-nav>nav,.gr-nav .gr-line{display:none}.gr-menu{display:block}}
@media (max-width:640px){.gr-title{font-size:clamp(42px,13.8vw,62px)}.gr-actions{gap:10px}.gr-actions .gr-btn{padding:0 18px}.gr-features{display:none}.gr-trust p{border:0;width:100%;padding:0;line-height:1.4}.gr-logos{gap:8px 20px}.gr-logos li{font-size:15px}.gr-veil{background:linear-gradient(180deg,rgba(252,244,232,.72),rgba(252,244,232,.6) 46%,rgba(252,244,232,0) 60%),linear-gradient(0deg,rgba(20,34,36,.86),rgba(20,34,36,0) 22%)}}
@media (max-width:1000px) and (orientation:landscape){.gr-features li:nth-child(3){display:none}.gr-main{padding-bottom:44px}}
/* On very wide screens the section grows taller, so the words stay clear of the scene. */
@media (min-aspect-ratio:2/1) and (min-width:1200px){.gr-hero{min-height:clamp(100svh,50vw,1400px)}}
@media (max-width:1000px){.gr-nav,.gr-main{padding-inline:max(20px,3vw)}.gr-nav{gap:10px}.gr-brand{margin-right:auto}.gr-nav .gr-btn+.gr-btn{margin-left:0}}
@media (prefers-reduced-motion:reduce){.gr-hero :is(a,button,svg){transition:none}.gr-btn:hover,.gr-btn:hover svg{transform:none!important}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

const Down = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 9 7 7 7-7" /></svg>
);

/** Placeholder marks for the logos: swap them for your customers' own. */
const MARKS = ["M12 2.6 20 7.3v9.4L12 21.4 4 16.7V7.3ZM12 8v8M8.4 10v4M15.6 10v4", "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM7 13.4l2.6-5 2.8 7.6 2-4.6h2.6", "M21 3.4 3.4 10.6l6 2.3L12 20.4ZM21 3.4 9.4 12.9", "M4 18.4a8 8 0 0 1 16 0M8 18.4a4 4 0 0 1 8 0M12 6.4V4"];
const Mark = ({ n }: { n: number }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={MARKS[n % MARKS.length]} /></svg>
);

/** 24 × 24 line icons. Add your own paths and use them by name. */
const ICONS = {
  layers: "m12 3 9 5-9 5-9-5ZM3 12.5l9 5 9-5M3 17l9 5 9-5",
  lock: "M6 10.5h12V20H6Zm2.5 0V8a3.5 3.5 0 0 1 7 0v2.5",
  bolt: "M13 2 4 14h7l-1 8 9-12h-7Z",
};
const Icon = ({ name, size = 22 }: { name: keyof typeof ICONS; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>
);

export default function GroveHero({
  brand = "Arborel",
  links = [
    { label: "Platform", href: "#platform", menu: [{ label: "Hosting", href: "#hosting" }, { label: "Training", href: "#training" }, { label: "Security", href: "#security" }] },
    { label: "Models", href: "#models" },
    { label: "Research", href: "#research" },
    { label: "Developers", href: "#developers" },
    { label: "Company", href: "#company" },
  ],
  login = { label: "Sign in", href: "#login" },
  demo = { label: "Book a demo", href: "#demo" },
  badge = "Private AI infrastructure",
  title = ["Grow", "intelligence on"],
  accent = "your own soil.",
  lede = "Arborel gives teams the models, tools and private infrastructure to grow AI from what they already know.",
  cta = { label: "Start building", href: "#start" },
  secondary = { label: "Talk to sales", href: "#sales" },
  features = [{ icon: "layers", lines: ["Your models,", "your data"] }, { icon: "lock", lines: ["Private and secure", "by design"] }, { icon: "bolt", lines: ["Built for", "real teams"] }],
  trust = "Trusted by leading teams",
  logos = ["Nordfen", "Calderwyn", "Hollowick", "Varrowe"],
  scene,
}: GroveHeroProps) {
  return (
    <section className="gr-hero" aria-labelledby="gr-title">
      <style>{CSS}</style>
      <div className="gr-bg"><IslandGrove className="gr-scene" safeArea={{ x: 2, y: 12, w: 44, h: 54 }} {...scene} /></div>
      <div className="gr-veil" aria-hidden="true" />

      <header className="gr-nav">
        <a className="gr-brand" href="#">
          <svg width="38" height="38" viewBox="0 0 38 38" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M19 1a18 18 0 1 0 0 36 18 18 0 0 0 0-36ZM8 12c8.5-1.5 16 1 20.5 7.5-1.5 1.8-3 3-4.7 3.9 1.7 2.2 2.8 4.7 3.2 7.6C21 25 12.5 21 8 12Z" /></svg>
          {brand}
        </a>
        <nav aria-label="Main">
          <ul className="gr-links">
            {links.map((l) => (
              <li key={l.label}>
                <a href={l.href}>{l.label}{l.menu && <Down />}</a>
                {l.menu && <ul>{l.menu.map((m) => <li key={m.label}><a href={m.href}>{m.label}</a></li>)}</ul>}
              </li>
            ))}
          </ul>
        </nav>
        <a className="gr-btn gr-line" href={login.href}>{login.label}</a>
        <a className="gr-btn gr-dark" href={demo.href}>{demo.label}<Arrow /></a>
        <details className="gr-menu">
          <summary aria-label="Menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg></summary>
          <ul>{links.map((l) => <li key={l.label}><a href={l.href}>{l.label}</a></li>)}</ul>
        </details>
      </header>

      <div className="gr-main">
        <p className="gr-badge">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.5 3.5C11 3 4 6.5 3.5 13.5 3.3 17 5.5 20 9 20.5 17 21 21 13.5 20.5 3.5ZM7 18.5 6 17.6C8.5 13.5 11.5 11 15.5 9.2 12.5 11.8 9.5 14.5 7 18.5Z" /></svg>
          {badge}
        </p>
        <h1 className="gr-title" id="gr-title">
          {title.map((line) => <span key={line}>{line}{" "}</span>)}
          <span>
            {accent}
            <svg viewBox="0 0 380 14" preserveAspectRatio="none" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" aria-hidden="true"><path d="M4 9C120 1 270 2 376 10" /></svg>
          </span>
        </h1>
        <p className="gr-lede">{lede}</p>
        <div className="gr-actions">
          <a className="gr-btn gr-green" href={cta.href}>{cta.label}<Arrow /></a>
          {secondary && <a className="gr-btn gr-line" href={secondary.href}>{secondary.label}</a>}
        </div>
        {features.length > 0 && (
          <ul className="gr-features">
            {features.map((f) => <li key={f.icon}><Icon name={f.icon} size={32} /><div><span>{f.lines[0]}{" "}</span><span>{f.lines[1]}</span></div></li>)}
          </ul>
        )}
        {logos.length > 0 && (
          <div className="gr-trust">
            <p>{trust}</p>
            <ul className="gr-logos">{logos.map((name, i) => <li key={name}><Mark n={i} />{name}</li>)}</ul>
          </div>
        )}
      </div>
    </section>
  );
}
