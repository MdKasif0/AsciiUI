import DuneEclipse, { type DuneEclipseProps } from "../pieces/dune-eclipse";
// AsciiUI · Eclipse hero · https://asciiui.site/templates/eclipse-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section for an AI platform, an infrastructure product or a launch: a bolt logo, navigation with a pill
// on the current page, a trust line, a two-line headline whose last word glows peach, a lede, two actions and four
// numbers with icons, inside the dark planet of the Dune eclipse scene. Plain CSS in a <style> tag (every class starts
// with "ec-"), so it needs no CSS framework. Change the words and links with props; the colours are CSS variables on
// .ec-hero.

type Link = { label: string; href: string };
type Stat = { icon: keyof typeof ICONS; value: string; label: string };

export type EclipseHeroProps = {
  brand?: string;
  /** Navigation links; the one whose label matches current is shown in a pill. */
  links?: Link[];
  current?: string;
  login?: Link;
  /** The line beside the round marks, with its number lit: a sample, so use your own or pass null. */
  trust?: [string, string, string] | null;
  /** The headline, up to the peach word. */
  title?: string;
  accent?: string;
  lede?: string;
  /** Also the button at the right of the navigation. */
  cta?: Link;
  /** The outlined play button; null hides it. */
  secondary?: Link | null;
  /** Four fit. The figures are samples: put in your own, or leave empty. */
  stats?: Stat[];
  /** Props for the scene behind: light, wind, glow colour, night colour. */
  scene?: Partial<DuneEclipseProps>;
};

const CSS = `
.ec-hero{--ec-paper:#0A0812;--ec-ink:#FFFBF7;--ec-ink-2:#D3C8D2;--ec-accent:#FFC59E;--ec-line:rgba(255,240,235,.24);--ec-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--ec-u:clamp(9px,min(1vw,1.6svh),22px);
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,1400px);display:flex;flex-direction:column;background:var(--ec-paper);color:var(--ec-ink);font-family:var(--ec-sans);-webkit-font-smoothing:antialiased}
.ec-hero *{box-sizing:border-box}
/* The scene, its veil, the words, then its Pause button: the button stays in reach, and the pointer reaches the scene between the words. */
.ec-hero>*{position:relative;z-index:1}
.ec-bg,.ec-veil{position:absolute;inset:0;z-index:auto}.ec-scene{height:100%}
.ec-bg button[aria-label$=" animation"]{background:rgba(14,10,24,.7)!important;color:#FFFBF7!important;border:1px solid rgba(255,240,235,.34)!important;z-index:2!important;border-radius:999px!important;padding:5px 12px!important}
.ec-veil{pointer-events:none;background:radial-gradient(ellipse 40% 34% at 50% 46%,rgba(12,9,20,.66),rgba(12,9,20,0) 98%),linear-gradient(180deg,rgba(8,6,16,.62),rgba(8,6,16,0) 15%),linear-gradient(0deg,rgba(8,6,14,.9),rgba(8,6,14,.72) 14%,rgba(8,6,14,0) 30%)}
.ec-main{pointer-events:none}.ec-main>*{pointer-events:auto}
.ec-nav{z-index:3;display:flex;align-items:center;width:100%;max-width:calc(var(--ec-u)*100);margin:0 auto;padding:calc(var(--ec-u)*1.5) max(20px,calc(var(--ec-u)*5.4)) 0}
.ec-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-weight:700;text-decoration:none;white-space:nowrap}
.ec-links,.ec-menu ul{margin:0;padding:0;list-style:none}
.ec-links{display:flex;align-items:center}
.ec-links a{display:inline-flex;align-items:center;gap:7px;color:inherit;text-decoration:none;white-space:nowrap;transition:color .15s,background-color .15s}
.ec-btn{display:inline-flex;align-items:center;justify-content:center;gap:11px;height:max(46px,calc(var(--ec-u)*3.8));padding:0 calc(var(--ec-u)*2);border:1px solid transparent;border-radius:999px;font-size:max(15px,calc(var(--ec-u)*1.2));font-weight:600;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s,border-color .15s}
.ec-btn:hover{transform:translateY(-1px)}
.ec-btn svg{flex:none;transition:transform .15s}.ec-btn:hover svg:last-child:not(:first-child){transform:translateX(3px)}
.ec-menu{display:none;position:relative}
.ec-menu summary{display:grid;place-items:center;width:44px;height:44px;border:1px solid var(--ec-line);border-radius:999px;list-style:none;cursor:pointer}
.ec-menu summary::-webkit-details-marker{display:none}
.ec-menu ul{position:absolute;right:0;top:52px;z-index:2;min-width:200px;padding:8px;border:1px solid var(--ec-line);border-radius:16px;background:var(--ec-paper)}
.ec-menu li a{display:block;padding:12px 14px;border-radius:10px;color:inherit;font-size:16px;font-weight:600;text-decoration:none}
.ec-hero :is(a,button,summary,input,select):focus-visible{outline:2px solid var(--ec-accent);outline-offset:3px}
.ec-nav{padding-top:calc(var(--ec-u)*1.8)}
.ec-brand{gap:11px;font-size:max(21px,calc(var(--ec-u)*1.75));font-weight:600;letter-spacing:-.02em}
.ec-nav>nav{flex:1;display:flex;justify-content:center}
.ec-links{gap:calc(var(--ec-u)*.4)}
.ec-links a{height:max(44px,calc(var(--ec-u)*3.4));padding:0 calc(var(--ec-u)*2.2);border-radius:999px;font-size:max(15px,calc(var(--ec-u)*1.24));font-weight:500}
.ec-links a:hover{background:rgba(255,240,235,.08)}.ec-links a[aria-current=page]{background:rgba(255,240,235,.16)}
.ec-nav .ec-btn{height:max(44px,calc(var(--ec-u)*3.4));padding:0 calc(var(--ec-u)*1.7)}.ec-nav .ec-btn+.ec-btn{margin-left:calc(var(--ec-u)*1.3)}
.ec-line{border-color:var(--ec-line);color:inherit;background:rgba(20,15,32,.4)}.ec-line:hover{background:rgba(255,240,235,.14);border-color:rgba(255,240,235,.5)}
.ec-peach{background:linear-gradient(140deg,#FFE0C2,#FFC097);color:#22130E;box-shadow:0 0 calc(var(--ec-u)*1.8) rgba(255,176,130,.38)}.ec-peach:hover{background:linear-gradient(140deg,#FFEBD8,#FFCEAC)}
.ec-main{flex:1;display:flex;flex-direction:column;align-items:center;width:100%;max-width:calc(var(--ec-u)*100);margin:0 auto;padding:calc(var(--ec-u)*8.9) 20px calc(var(--ec-u)*2.6);text-align:center}
.ec-trust{display:flex;align-items:center;gap:calc(var(--ec-u)*.4);height:max(44px,calc(var(--ec-u)*3.5));margin:0;padding:0 calc(var(--ec-u)*1.5) 0 calc(var(--ec-u)*.8);border:1px solid var(--ec-line);border-radius:999px;background:rgba(18,13,28,.62);font-size:max(15px,calc(var(--ec-u)*1.2));color:#E9E0E6;white-space:nowrap}
.ec-trust>span{display:flex;margin-right:calc(var(--ec-u)*.9);padding-right:calc(var(--ec-u)*1.2);border-right:1px solid var(--ec-line)}
.ec-trust i{display:grid;place-items:center;width:max(30px,calc(var(--ec-u)*2.2));aspect-ratio:1;border-radius:99px;background:#FFF9F3;color:#17111F;box-shadow:0 0 0 2px #171122}.ec-trust i+i{margin-left:-3px}.ec-trust i:nth-child(2){background:#2C2440;color:#FFC59E}
.ec-trust i svg{width:62%;height:62%}.ec-trust b{color:var(--ec-accent)}
.ec-title{max-width:10.4em;margin:calc(var(--ec-u)*1.5) 0 0;font-weight:550;font-size:calc(var(--ec-u)*5.8);line-height:.98;letter-spacing:-.022em;text-wrap:balance}
.ec-title em{padding:0 .04em .1em;font-style:normal;background:linear-gradient(100deg,#FFE3C6,#FFBE92);-webkit-background-clip:text;background-clip:text;color:transparent}
.ec-lede{max-width:30em;margin:calc(var(--ec-u)*1.3) 0 0;font-size:max(17px,calc(var(--ec-u)*1.56));line-height:1.36;color:var(--ec-ink-2);text-wrap:balance}
.ec-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:calc(var(--ec-u)*2);margin-top:calc(var(--ec-u)*1.8)}
.ec-actions .ec-btn{height:max(52px,calc(var(--ec-u)*4.1));padding:0 calc(var(--ec-u)*2.9);font-size:max(17px,calc(var(--ec-u)*1.32))}
.ec-stats{display:grid;grid-template-columns:repeat(4,1fr);width:min(100%,calc(var(--ec-u)*82));margin:auto 0 0;padding:0;list-style:none}
.ec-stats li{position:relative;padding:0 8px}
.ec-stats li+li::before{content:"";position:absolute;left:0;top:44%;height:46%;width:1px;background:var(--ec-line)}
.ec-stats i{display:grid;place-items:center;width:max(44px,calc(var(--ec-u)*3.2));aspect-ratio:1;margin:0 auto calc(var(--ec-u)*.8);border:1px solid rgba(255,240,235,.1);border-radius:28%;background:rgba(255,240,235,.1)}
.ec-stats b{display:block;font-size:max(22px,calc(var(--ec-u)*2));font-weight:600;letter-spacing:-.02em;line-height:1.15}
.ec-stats span{display:block;margin-top:4px;font-size:max(14px,calc(var(--ec-u)*1.24));color:#E2D8DF}
@media (max-width:1000px){.ec-nav>nav,.ec-nav .ec-line{display:none}.ec-menu{display:block}.ec-main{padding-bottom:50px}}
@media (max-width:640px){.ec-main{padding-block:6svh 44px}.ec-title{margin-top:20px;font-size:clamp(42px,12.4vw,58px)}.ec-lede{margin-top:clamp(20px,5svh,48px);text-shadow:0 0 3px #0C0914,0 0 14px #0C0914}.ec-actions{gap:12px;margin-top:22px}.ec-actions .ec-btn{padding:0 20px;gap:9px}.ec-stats{padding-top:180px}.ec-stats li{padding:0 2px}.ec-stats i{width:40px;margin-bottom:8px}.ec-stats b{font-size:clamp(17px,5vw,22px)}.ec-stats span{font-size:12.5px;line-height:1.25}}
@media (max-width:1000px){.ec-nav,.ec-main{padding-inline:max(20px,3vw)}.ec-nav{gap:10px}.ec-brand{margin-right:auto}.ec-nav .ec-btn+.ec-btn{margin-left:0}}
@media (prefers-reduced-motion:reduce){.ec-hero :is(a,button,svg){transition:none}.ec-btn:hover,.ec-btn:hover svg{transform:none!important}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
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
  loop: "M8 8.5c4 0 5 7 8.5 7a3.5 3.5 0 0 0 0-7C13 8.5 12 15.5 8 15.5a3.5 3.5 0 0 1 0-7Z",
  grid: "M4 4h6.5v6.5H4ZM13.5 4H20v6.5h-6.5ZM4 13.5h6.5V20H4ZM13.5 13.5H20V20h-6.5Z",
};
const Icon = ({ name, size = 22 }: { name: keyof typeof ICONS; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>
);

export default function EclipseHero({
  brand = "Eclivane",
  links = [{ label: "Home", href: "#" }, { label: "Product", href: "#product" }, { label: "Case studies", href: "#cases" }, { label: "Contact", href: "#contact" }],
  current = "Home",
  login = { label: "Sign in", href: "#login" },
  trust = ["Trusted by", "2000+", "enterprises"],
  title = "Intelligence designed to",
  accent = "evolve",
  lede = "Build applications that reason, adapt and collaborate using a modular AI platform designed for production.",
  cta = { label: "Get started", href: "#start" },
  secondary = { label: "Watch demo", href: "#demo" },
  stats = [
    { icon: "bolt", value: "120ms", label: "Inference time" },
    { icon: "layers", value: "99.99%", label: "Platform uptime" },
    { icon: "loop", value: "24/7", label: "Autonomous runtime" },
    { icon: "grid", value: "2.4M", label: "Context windows" },
  ],
  scene,
}: EclipseHeroProps) {
  return (
    <section className="ec-hero" aria-labelledby="ec-title">
      <style>{CSS}</style>
      <div className="ec-bg"><DuneEclipse className="ec-scene" safeArea={{ x: 22, y: 20, w: 56, h: 48 }} {...scene} /></div>
      <div className="ec-veil" aria-hidden="true" />

      <header className="ec-nav">
        <a className="ec-brand" href="#">
          <svg width="32" height="36" viewBox="0 0 32 36" fill="currentColor" aria-hidden="true"><path d="M21 0c2 0 3 2 2 4l-5 9h9c4 0 6 4 3 7L17 34c-2 2-5 1-5-1 0-1 0-1 1-2l5-9H9c-4 0-6-4-3-7L18 1c1-1 2-1 3-1ZM10 17c-1 1 0 2 1 2h5l5-3H11Z" /></svg>
          {brand}
        </a>
        <nav aria-label="Main">
          <ul className="ec-links">
            {links.map((l) => <li key={l.label}><a href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</a></li>)}
          </ul>
        </nav>
        <a className="ec-btn ec-line" href={login.href}>{login.label}</a>
        <a className="ec-btn ec-peach" href={cta.href}>{cta.label}<Arrow /></a>
        <details className="ec-menu">
          <summary aria-label="Menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg></summary>
          <ul>{links.map((l) => <li key={l.label}><a href={l.href}>{l.label}</a></li>)}</ul>
        </details>
      </header>

      <div className="ec-main">
        {trust && <p className="ec-trust"><span aria-hidden="true">{[0, 1, 2].map((n) => <i key={n}><Mark n={n} /></i>)}</span>{trust[0]} <b>{trust[1]}</b> {trust[2]}</p>}
        <h1 className="ec-title" id="ec-title">{title} <em>{accent}</em></h1>
        <p className="ec-lede">{lede}</p>
        <div className="ec-actions">
          <a className="ec-btn ec-peach" href={cta.href}>{cta.label}<Arrow /></a>
          {secondary && <a className="ec-btn ec-line" href={secondary.href}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M6 4v16l14-8Z" /></svg>{secondary.label}</a>}
        </div>
        {stats.length > 0 && (
          <ul className="ec-stats">
            {stats.map((s) => <li key={s.label}><i><Icon name={s.icon} size={24} /></i><b>{s.value}</b><span>{s.label}</span></li>)}
          </ul>
        )}
      </div>
    </section>
  );
}
