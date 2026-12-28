import CityPark, { type CityParkProps } from "../pieces/city-park";
// AsciiUI · Park hero · https://asciiui.site/templates/park-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section for a customer, community or marketing product: navigation with a button and a round menu, an
// outlined badge, a light headline whose last word is ringed in hand-drawn gold, a lede, two actions, three benefits
// and a row of customer logos, over the City park scene. Plain CSS in a <style> tag (every class starts with "pk-"),
// so it needs no CSS framework. Change the words and links with props; the colours are CSS variables on .pk-hero.

type Link = { label: string; href: string };
type Benefit = { icon: keyof typeof ICONS; label: string };

export type ParkHeroProps = {
  brand?: string;
  links?: Link[];
  /** Extra links in the round menu. On a phone it holds the main links too. */
  more?: Link[];
  /** The button at the right of the navigation. */
  action?: Link;
  badge?: string;
  /** The headline, one string per line; the ringed word follows the last one. */
  title?: string[];
  accent?: string;
  lede?: string;
  cta?: Link;
  /** The round play link; null hides it. */
  demo?: Link | null;
  /** Three read best. Leave empty to hide them. */
  benefits?: Benefit[];
  /** Your customers' names, each beside a placeholder mark. Leave empty to hide the row. */
  logos?: string[];
  /** Props for the scene behind: wind, fountain, sky colour. */
  scene?: Partial<CityParkProps>;
};

const CSS = `
.pk-hero{--pk-paper:#FBF4E8;--pk-ink:#FFFFFF;--pk-dark:#0E1B2C;--pk-accent:#F6C044;--pk-line:rgba(255,255,255,.62);--pk-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--pk-u:clamp(9px,min(1vw,1.6svh),22px);
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,1400px);display:flex;flex-direction:column;background:var(--pk-paper);color:var(--pk-ink);font-family:var(--pk-sans);-webkit-font-smoothing:antialiased}
.pk-hero *{box-sizing:border-box}
/* The scene, its veil, the words, then its Pause button: the button stays in reach, and the pointer reaches the scene between the words. */
.pk-hero>*{position:relative;z-index:1}
.pk-bg,.pk-veil{position:absolute;inset:0;z-index:auto}.pk-scene{height:100%}
.pk-bg button[aria-label$=" animation"]{background:rgba(12,28,44,.74)!important;color:#fff!important;border:1px solid rgba(255,255,255,.34)!important;z-index:2!important;border-radius:999px!important;padding:5px 12px!important}
.pk-veil{pointer-events:none;background:radial-gradient(ellipse 58% 56% at 50% 26%,rgba(4,56,122,.74),rgba(4,60,126,.5) 54%,rgba(4,60,126,0)),radial-gradient(ellipse 50% 12% at 50% 98%,rgba(8,30,14,.78) 30%,rgba(8,30,14,0))}
.pk-main{pointer-events:none}.pk-main>*{pointer-events:auto}
.pk-nav{z-index:3;display:flex;align-items:center;width:100%;max-width:calc(var(--pk-u)*100);margin:0 auto;padding:calc(var(--pk-u)*1.5) max(20px,calc(var(--pk-u)*12.8)) 0}
.pk-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-weight:700;text-decoration:none;white-space:nowrap}
.pk-links,.pk-menu ul{margin:0;padding:0;list-style:none}
.pk-links{display:flex;align-items:center}
.pk-links a{display:inline-flex;align-items:center;gap:7px;color:inherit;text-decoration:none;white-space:nowrap;transition:color .15s,background-color .15s}
.pk-btn{display:inline-flex;align-items:center;justify-content:center;gap:11px;height:max(46px,calc(var(--pk-u)*3.8));padding:0 calc(var(--pk-u)*2);border:1px solid transparent;border-radius:999px;font-size:max(15px,calc(var(--pk-u)*1.2));font-weight:600;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s,border-color .15s}
.pk-btn:hover{transform:translateY(-1px)}
.pk-btn svg{flex:none;transition:transform .15s}.pk-btn:hover svg:last-child:not(:first-child){transform:translateX(3px)}
.pk-menu{display:none;position:relative}
.pk-menu summary{display:grid;place-items:center;width:44px;height:44px;border:1px solid var(--pk-line);border-radius:999px;list-style:none;cursor:pointer}
.pk-menu summary::-webkit-details-marker{display:none}
.pk-menu ul{position:absolute;right:0;top:52px;z-index:2;min-width:200px;padding:8px;border:1px solid var(--pk-line);border-radius:16px;background:var(--pk-paper)}
.pk-menu li a{display:block;padding:12px 14px;border-radius:10px;color:inherit;font-size:16px;font-weight:600;text-decoration:none}
.pk-hero :is(a,button,summary,input,select):focus-visible{outline:2px solid var(--pk-accent);outline-offset:3px}
.pk-brand{gap:9px;font-size:max(22px,calc(var(--pk-u)*1.9));font-weight:600;letter-spacing:-.03em}
.pk-nav>nav{flex:1;margin-left:calc(var(--pk-u)*3.4);padding-left:calc(var(--pk-u)*3.4);border-left:1px solid var(--pk-line)}
.pk-links{gap:calc(var(--pk-u)*3.4)}
.pk-links a{height:32px;font-size:max(15px,calc(var(--pk-u)*1.22));font-weight:500}.pk-links a:hover{color:#FFE3A0}
.pk-cream{background:linear-gradient(#FFFDF8,#F6EDDE);color:var(--pk-dark)}.pk-cream:hover{background:#fff}
.pk-nav .pk-btn{height:max(44px,calc(var(--pk-u)*3.5));padding:0 calc(var(--pk-u)*1.7)}
.pk-menu{display:block;margin-left:calc(var(--pk-u)*1.4)}
.pk-menu summary{width:max(44px,calc(var(--pk-u)*3.8));height:max(44px,calc(var(--pk-u)*3.8));transition:background-color .15s}.pk-menu summary:hover{background:rgba(255,255,255,.16)}
.pk-menu ul{color:var(--pk-dark);text-align:left}.pk-menu li a:hover{background:rgba(14,27,44,.07)}.pk-small{display:none}
.pk-main{flex:1;display:flex;flex-direction:column;align-items:center;width:100%;padding:calc(var(--pk-u)*2.5) 20px calc(var(--pk-u)*2);text-align:center}
.pk-badge{display:inline-flex;align-items:center;gap:12px;height:max(38px,calc(var(--pk-u)*2.8));margin:0;padding:0 calc(var(--pk-u)*1.5);border:1px solid rgba(255,255,255,.75);border-radius:999px;font-size:max(14px,calc(var(--pk-u)*1.14));font-weight:500}
.pk-title{margin:calc(var(--pk-u)*1.8) 0 0;font-weight:400;font-size:calc(var(--pk-u)*5.3);line-height:.98;letter-spacing:-.03em}
.pk-title span{display:block}
.pk-title em{position:relative;display:inline-block;margin-left:.32em;font-weight:600}
.pk-title em svg{position:absolute;left:-14%;top:-7%;width:128%;height:122%;overflow:visible;color:var(--pk-accent)}
.pk-lede{max-width:27em;margin:calc(var(--pk-u)*2) 0 0;font-size:max(17px,calc(var(--pk-u)*1.56));line-height:1.42;text-wrap:balance}
.pk-actions{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:16px calc(var(--pk-u)*2.3);margin-top:calc(var(--pk-u)*1.8)}
.pk-actions .pk-btn{height:max(50px,calc(var(--pk-u)*4));padding:0 calc(var(--pk-u)*2.7);font-size:max(16px,calc(var(--pk-u)*1.4))}
.pk-play{display:inline-flex;align-items:center;gap:13px;color:inherit;font-size:max(15px,calc(var(--pk-u)*1.2));font-weight:500;text-decoration:none}
.pk-play i{display:grid;place-items:center;width:max(44px,calc(var(--pk-u)*3.4));aspect-ratio:1;border:1.5px solid #fff;border-radius:999px;transition:background-color .15s}.pk-play:hover i{background:rgba(255,255,255,.22)}
.pk-benefits{display:flex;margin:calc(var(--pk-u)*2) 0 0;padding:0;list-style:none;font-size:max(14px,calc(var(--pk-u)*1.18));font-weight:500}
.pk-benefits li{display:flex;align-items:center;gap:12px;padding:3px calc(var(--pk-u)*2.4)}.pk-benefits li+li{border-left:1px solid var(--pk-line)}
.pk-logos{display:flex;flex-wrap:wrap;justify-content:center;margin:auto 0 0;padding:28px 0 0;list-style:none}
.pk-logos li{display:flex;align-items:center;gap:9px;padding:2px calc(var(--pk-u)*2);font-size:max(16px,calc(var(--pk-u)*1.36));font-weight:700;letter-spacing:-.02em}.pk-logos li+li{border-left:1px solid rgba(255,255,255,.4)}
@media (max-width:1000px){.pk-nav>nav{display:none}.pk-small{display:block}}
@media (max-width:640px){.pk-title{font-size:clamp(38px,11vw,52px);line-height:1.04}.pk-title span{display:inline}.pk-benefits{display:none}.pk-main{padding-bottom:48px}.pk-logos{gap:8px 20px}.pk-logos li{padding:0;border:0!important;font-size:15px}.pk-veil{background:linear-gradient(180deg,rgba(6,56,116,.62),rgba(6,56,116,.5) 44%,rgba(6,56,116,0) 60%),linear-gradient(0deg,rgba(8,30,14,.86),rgba(8,30,14,.68) 13%,rgba(8,30,14,0) 26%)}}
@media (max-width:1000px){.pk-nav,.pk-main{padding-inline:max(20px,3vw)}.pk-nav{gap:10px}.pk-brand{margin-right:auto}.pk-nav .pk-btn+.pk-btn{margin-left:0}}
@media (max-width:380px){.pk-nav .pk-btn{display:none}}
@media (prefers-reduced-motion:reduce){.pk-hero :is(a,button,svg){transition:none}.pk-btn:hover,.pk-btn:hover svg{transform:none!important}}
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
  bars: "M5 20v-6M12 20V9M19 20V4",
};
const Icon = ({ name, size = 22 }: { name: keyof typeof ICONS; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>
);

export default function ParkHero({
  brand = "Kindlane",
  links = [{ label: "Product", href: "#product" }, { label: "Use cases", href: "#cases" }, { label: "Pricing", href: "#pricing" }, { label: "Resources", href: "#resources" }],
  more = [{ label: "About us", href: "#about" }, { label: "Help centre", href: "#help" }, { label: "Contact", href: "#contact" }],
  action = { label: "Get started", href: "#start" },
  badge = "Customer trust platform",
  title = ["Turn happy customers", "into instant"],
  accent = "trust.",
  lede = "Collect testimonials, reviews and case studies in one place.",
  cta = { label: "Get started", href: "#start" },
  demo = { label: "Watch demo", href: "#demo" },
  benefits = [{ icon: "bolt", label: "Collect faster" }, { icon: "layers", label: "Build trust" }, { icon: "bars", label: "Grow your name" }],
  logos = ["Marvessa", "Quillon", "Strandby", "Fennimar"],
  scene,
}: ParkHeroProps) {
  return (
    <section className="pk-hero" aria-labelledby="pk-title">
      <style>{CSS}</style>
      <div className="pk-bg"><CityPark className="pk-scene" {...scene} /></div>
      <div className="pk-veil" aria-hidden="true" />

      <header className="pk-nav">
        <a className="pk-brand" href="#">
          <svg width="34" height="34" viewBox="0 0 34 34" fill="none" stroke="currentColor" strokeWidth="6.6" aria-hidden="true"><circle cx="17" cy="17" r="12.4" /></svg>
          {brand}
        </a>
        <nav aria-label="Main">
          <ul className="pk-links">{links.map((l) => <li key={l.label}><a href={l.href}>{l.label}</a></li>)}</ul>
        </nav>
        <a className="pk-btn pk-cream" href={action.href}>{action.label}<Arrow /></a>
        <details className="pk-menu">
          <summary aria-label="Menu"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M3.5 6.5h17M3.5 12h17M3.5 17.5h17" /></svg></summary>
          <ul>
            {links.map((l) => <li className="pk-small" key={l.label}><a href={l.href}>{l.label}</a></li>)}
            {more.map((l) => <li key={l.label}><a href={l.href}>{l.label}</a></li>)}
          </ul>
        </details>
      </header>

      <div className="pk-main">
        <p className="pk-badge"><Spark />{badge}</p>
        <h1 className="pk-title" id="pk-title">
          {title.map((line, i) => (
            <span key={line}>
              {line}{" "}
              {i === title.length - 1 && (
                <em>
                  {accent}
                  <svg viewBox="0 0 240 96" preserveAspectRatio="none" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden="true"><path strokeWidth="3.6" d="M196 14C136-4 42 4 12 32-14 60 38 90 112 92c70 2 122-16 125-42C239 24 178 6 108 7" /><path strokeWidth="1.8" d="M30 74c30 16 96 22 140 10M224 66c-10 9-22 14-38 18" /></svg>
                </em>
              )}
            </span>
          ))}
        </h1>
        <p className="pk-lede">{lede}</p>
        <div className="pk-actions">
          <a className="pk-btn pk-cream" href={cta.href}>{cta.label}<Arrow /></a>
          {demo && (
            <a className="pk-play" href={demo.href}>
              <i><svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 3.5v17L21 12Z" /></svg></i>
              {demo.label}
            </a>
          )}
        </div>
        {benefits.length > 0 && <ul className="pk-benefits">{benefits.map((b) => <li key={b.label}><Icon name={b.icon} size={24} />{b.label}</li>)}</ul>}
        {logos.length > 0 && <ul className="pk-logos" aria-label="Customers">{logos.map((name, i) => <li key={name}><Mark n={i} />{name}</li>)}</ul>}
      </div>
    </section>
  );
}
