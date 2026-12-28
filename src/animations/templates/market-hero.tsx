import LotusCamera, { type LotusCameraProps } from "../pieces/lotus-camera";
// AsciiUI · Market hero · https://asciiui.site/templates/market-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section for an art marketplace: a logo, links, a search button and a connect button, an eyebrow, a big
// rounded headline, a pitch, two actions, a row of three stats and the currencies it takes, over the Lotus camera
// scene. Plain CSS in a <style> tag (every class starts with "mk-"), so it needs no CSS framework. Change the words,
// numbers and links with props; the colours are CSS variables on .mk-hero.

type Link = { label: string; href: string };
type Stat = { value: string; label: string };

export type MarketHeroProps = {
  brand?: string;
  /** Navigation links; the one whose label matches current is shown as the current page. */
  links?: Link[];
  current?: string;
  searchHref?: string;
  /** The button at the right of the navigation. */
  action?: Link;
  eyebrow?: string;
  /** The headline; the part after the line break is shown in the accent colour. */
  title?: [string, string];
  lede?: string;
  cta?: Link;
  secondary?: Link | null;
  /** Your own numbers, three reads best. Leave empty to hide the row. */
  stats?: Stat[];
  /** The label before the currencies, and their short names. Leave the list empty to hide them. */
  payLabel?: string;
  currencies?: string[];
  /** Props for the scene behind: petals, sunlight, paper colour. */
  scene?: Partial<LotusCameraProps>;
};

const CSS = `
.mk-hero{--mk-paper:#FBEBD2;--mk-ink:#2C1E3A;--mk-ink-2:#6A5A70;--mk-accent:#E2508A;--mk-leaf:#3E8A4A;--mk-card:rgba(255,248,236,.72);--mk-display:ui-rounded,"SF Pro Rounded","Arial Rounded MT Bold","Nunito",system-ui,sans-serif;--mk-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,980px);display:flex;flex-direction:column;background:var(--mk-paper);color:var(--mk-ink);font-family:var(--mk-sans)}
.mk-hero>*{position:relative;z-index:1}
.mk-bg{position:absolute;inset:0;z-index:auto}.mk-scene{height:100%}
.mk-bg button[aria-label$=" animation"]{z-index:2!important;background:rgba(255,255,255,.75)!important;color:var(--mk-ink)!important;border:1px solid rgba(44,30,58,.16)!important;border-radius:999px!important;padding:5px 12px!important}
.mk-veil{position:absolute;inset:0;z-index:auto;pointer-events:none;background:radial-gradient(ellipse 46% 62% at 18% 54%,rgba(251,235,210,.86),rgba(251,235,210,0) 92%)}
.mk-nav{display:flex;align-items:center;gap:20px;width:100%;max-width:1440px;margin:0 auto;padding:22px clamp(20px,4vw,64px) 0;box-sizing:border-box}
.mk-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-family:var(--mk-display);font-size:26px;font-weight:800;text-decoration:none}
.mk-logo{display:inline-grid;place-items:center;width:38px;height:38px;border-radius:12px;background:var(--mk-accent);color:#fff}
.mk-nav>nav{flex:1;display:flex;justify-content:center}
.mk-links{display:flex;gap:4px;margin:0;padding:0;list-style:none}
.mk-links a{display:inline-flex;align-items:center;height:40px;padding:0 16px;border-radius:12px;color:var(--mk-ink-2);font-size:16px;font-weight:600;text-decoration:none;transition:background-color .15s,color .15s}
.mk-links a:hover{color:var(--mk-ink);background:rgba(44,30,58,.06)}
.mk-links a[aria-current=page]{color:var(--mk-ink);background:var(--mk-card)}
.mk-right{display:flex;align-items:center;gap:10px}
.mk-icon{display:inline-grid;place-items:center;width:46px;height:46px;border-radius:14px;background:var(--mk-card);box-shadow:inset 0 0 0 1px rgba(44,30,58,.1);color:inherit;transition:background-color .15s}
.mk-icon:hover{background:#fff}
.mk-btn{display:inline-flex;align-items:center;gap:10px;height:48px;padding:0 24px;border-radius:14px;background:var(--mk-ink);color:#fff;font-size:16px;font-weight:700;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s}
.mk-btn:hover{transform:translateY(-1px);background:#45305A}
.mk-btn.mk-pink{background:var(--mk-accent)}.mk-btn.mk-pink:hover{background:#CC3A74}
.mk-btn svg{transition:transform .15s}.mk-btn:hover svg{transform:translateX(3px)}
.mk-ghost{display:inline-flex;align-items:center;height:48px;padding:0 24px;border-radius:14px;background:var(--mk-card);box-shadow:inset 0 0 0 1.5px rgba(44,30,58,.2);color:inherit;font-size:16px;font-weight:700;text-decoration:none;transition:background-color .15s}
.mk-ghost:hover{background:#fff}
.mk-main{pointer-events:none}.mk-main>*{pointer-events:auto}
.mk-main{flex:1;display:flex;align-items:center;width:100%;max-width:1440px;margin:0 auto;padding:32px clamp(20px,4vw,64px) 48px;box-sizing:border-box}
.mk-copy{max-width:600px}
.mk-eyebrow{display:inline-flex;align-items:center;gap:8px;margin:0 0 18px;font-size:15px;font-weight:700;color:var(--mk-leaf)}
.mk-title{margin:0;font-family:var(--mk-display);font-weight:800;font-size:clamp(44px,5.6vw,86px);line-height:1;letter-spacing:-.02em}
.mk-title span{display:block;color:var(--mk-accent)}
.mk-lede{max-width:27em;margin:22px 0 0;font-size:clamp(16px,1.3vw,19px);line-height:1.55;color:var(--mk-ink-2)}
.mk-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:30px}
.mk-stats{display:flex;flex-wrap:wrap;gap:12px;margin:34px 0 0;padding:0;list-style:none}
.mk-stats li{min-width:120px;padding:14px 18px;border-radius:16px;background:var(--mk-card);box-shadow:inset 0 0 0 1px rgba(44,30,58,.08)}
.mk-stats b{display:block;font-family:var(--mk-display);font-size:26px;font-weight:800}
.mk-stats span{font-size:14px;color:var(--mk-ink-2)}
.mk-pay{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:20px 0 0;padding:0;list-style:none;font-size:14px;font-weight:600;color:var(--mk-ink-2)}
.mk-pay li:not(:first-child){display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 12px 0 6px;border-radius:999px;background:var(--mk-card);color:var(--mk-ink)}
.mk-pay li:not(:first-child)::before{content:"";width:18px;height:18px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff 0 18%,transparent 19%),var(--mk-leaf)}
.mk-hero a:focus-visible{outline:2px solid var(--mk-ink);outline-offset:3px}
@media (max-width:1000px){.mk-links{display:none}.mk-nav>nav{flex:0}.mk-nav{justify-content:space-between}}
@media (max-width:640px){.mk-veil{background:linear-gradient(180deg,rgba(251,235,210,.3),rgba(251,235,210,.74) 30%,rgba(251,235,210,.66))}.mk-nav .mk-btn{display:none}.mk-btn,.mk-ghost{height:44px;padding:0 18px;font-size:15px}.mk-stats li{min-width:0;flex:1;padding:10px 12px}.mk-stats b{font-size:20px}}
@media (prefers-reduced-motion:reduce){.mk-btn,.mk-btn svg,.mk-ghost,.mk-icon,.mk-links a{transition:none}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

export default function MarketHero({
  brand = "Acme",
  links = [{ label: "Explore", href: "#explore" }, { label: "Drops", href: "#drops" }, { label: "Creators", href: "#creators" }, { label: "Stats", href: "#stats" }],
  current = "Explore",
  searchHref = "#search",
  action = { label: "Connect wallet", href: "#connect" },
  eyebrow = "✿ Hand-drawn collectibles",
  title = ["Collect the art", "you fall for"],
  lede = "Discover, collect and trade original illustrated pieces from independent artists, with every sale paying the artist first.",
  cta = { label: "Explore drops", href: "#drops" },
  secondary = { label: "Start creating", href: "#create" },
  stats = [{ value: "12k+", label: "Artworks" }, { value: "3.4k", label: "Artists" }, { value: "28k", label: "Collectors" }],
  payLabel = "Pay with",
  currencies = ["ETH", "SOL", "USDC"],
  scene,
}: MarketHeroProps) {
  return (
    <section className="mk-hero" aria-labelledby="mk-title">
      <style>{CSS}</style>
      <div className="mk-bg"><LotusCamera className="mk-scene" safeArea={{ x: 3, y: 16, w: 42, h: 76 }} {...scene} /></div>
      <div className="mk-veil" aria-hidden="true" />

      <header className="mk-nav">
        <a className="mk-brand" href="#">
          <span className="mk-logo" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3c2 3 2 6 0 9-2-3-2-6 0-9Zm0 9c3-2 6-2 9 0-3 2-6 2-9 0Zm0 0c-3 2-6 2-9 0 3-2 6-2 9 0Zm0 0c2 3 2 6 0 9-2-3-2-6 0-9Z" /></svg></span>
          {brand}
        </a>
        <nav aria-label="Main">
          <ul className="mk-links">
            {links.map((l) => (
              <li key={l.label}><a href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</a></li>
            ))}
          </ul>
        </nav>
        <div className="mk-right">
          <a className="mk-icon" href={searchHref} aria-label="Search">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
          </a>
          <a className="mk-btn" href={action.href}>{action.label}</a>
        </div>
      </header>

      <div className="mk-main">
        <div className="mk-copy">
          <p className="mk-eyebrow">{eyebrow}</p>
          <h1 className="mk-title" id="mk-title">{title[0]}<span>{title[1]}</span></h1>
          <p className="mk-lede">{lede}</p>
          <div className="mk-actions">
            <a className="mk-btn mk-pink" href={cta.href}>{cta.label}<Arrow /></a>
            {secondary && <a className="mk-ghost" href={secondary.href}>{secondary.label}</a>}
          </div>
          {stats.length > 0 && (
            <ul className="mk-stats">
              {stats.map((s) => <li key={s.label}><b>{s.value}</b><span>{s.label}</span></li>)}
            </ul>
          )}
          {currencies.length > 0 && (
            <ul className="mk-pay">
              <li>{payLabel}</li>
              {currencies.map((c) => <li key={c}>{c}</li>)}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
