import SodaSplash, { type SodaSplashProps } from "../pieces/soda-splash";
// AsciiUI · Fizz hero · https://asciiui.site/templates/fizz-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section for a drinks or snack brand: a logo, links and a cart button, a huge centred headline at the
// top, three features down the left and two actions at the bottom, over the Soda splash scene. Plain CSS in a <style>
// tag (every class starts with "fz-"), so it needs no CSS framework. Change the words and links with props; the
// colours are CSS variables on .fz-hero.

type Link = { label: string; href: string };
type Feature = { title: string; text: string };

export type FizzHeroProps = {
  brand?: string;
  /** Navigation links; the one whose label matches current is shown as the current page. */
  links?: Link[];
  current?: string;
  cartHref?: string;
  /** The headline; the second part is shown in the accent colour. */
  title?: [string, string];
  /** The line under the actions. */
  lede?: string;
  cta?: Link;
  secondary?: Link | null;
  /** The features down the left, three reads best. */
  features?: Feature[];
  /** Props for the scene behind: fizz, splash, backdrop colour. */
  scene?: Partial<SodaSplashProps>;
};

const CSS = `
.fz-hero{--fz-backdrop:#0A2490;--fz-ink:#FFFFFF;--fz-ink-2:rgba(255,255,255,.78);--fz-accent:#FFD23A;--fz-display:ui-rounded,"SF Pro Rounded","Arial Rounded MT Bold","Nunito",system-ui,sans-serif;--fz-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,980px);display:flex;flex-direction:column;background:var(--fz-backdrop);color:var(--fz-ink);font-family:var(--fz-sans)}
.fz-hero>*{position:relative;z-index:1}
.fz-bg{position:absolute;inset:0;z-index:auto}.fz-scene{height:100%}
.fz-bg button[aria-label$=" animation"]{z-index:2!important;background:rgba(10,36,144,.7)!important;color:#fff!important;border:1px solid rgba(255,255,255,.3)!important;border-radius:999px!important;padding:5px 12px!important}
.fz-veil{position:absolute;inset:0;z-index:auto;pointer-events:none;background:radial-gradient(ellipse 44% 20% at 50% 16%,rgba(10,36,144,.75),rgba(10,36,144,0) 92%),linear-gradient(0deg,rgba(10,36,144,.7),rgba(10,36,144,0) 22%)}
.fz-nav{display:flex;align-items:center;gap:24px;width:100%;max-width:1440px;margin:0 auto;padding:22px clamp(20px,4vw,64px) 0;box-sizing:border-box}
.fz-brand{color:inherit;font-family:var(--fz-display);font-size:30px;font-weight:900;letter-spacing:.02em;text-transform:uppercase;text-decoration:none}
.fz-nav>nav{flex:1;display:flex;justify-content:center}
.fz-links{display:flex;gap:6px;margin:0;padding:0;list-style:none}
.fz-links a{display:inline-flex;align-items:center;height:40px;padding:0 18px;border-radius:999px;color:var(--fz-ink-2);font-size:16px;font-weight:600;text-decoration:none;transition:background-color .15s,color .15s}
.fz-links a:hover{color:#fff;background:rgba(255,255,255,.1)}
.fz-links a[aria-current=page]{color:var(--fz-backdrop);background:#fff}
.fz-cart{display:inline-grid;place-items:center;width:48px;height:48px;border-radius:50%;background:#fff;color:var(--fz-backdrop);transition:transform .15s}
.fz-cart:hover{transform:scale(1.05)}
.fz-main{pointer-events:none}.fz-main>*{pointer-events:auto}
.fz-main{flex:1;display:flex;flex-direction:column;align-items:center;width:100%;max-width:1440px;margin:0 auto;padding:clamp(12px,3vh,36px) clamp(20px,4vw,64px) 36px;box-sizing:border-box;text-align:center}
.fz-title{margin:0;font-family:var(--fz-display);font-weight:900;font-size:clamp(44px,6.6vw,108px);line-height:.95;letter-spacing:-.01em;text-transform:uppercase;text-shadow:0 4px 0 rgba(0,0,0,.18)}
.fz-title span{color:var(--fz-accent)}
.fz-row{display:flex;align-items:center;justify-content:space-between;width:100%;flex:1}
.fz-features{display:grid;gap:22px;max-width:230px;margin:0;padding:0;list-style:none;text-align:left}
.fz-features li{display:grid;grid-template-columns:auto 1fr;gap:2px 12px}
.fz-features i{grid-row:span 2;display:inline-grid;place-items:center;width:38px;height:38px;border-radius:50%;background:rgba(255,255,255,.16);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.5);font-style:normal;font-weight:800}
.fz-features b{font-size:16px}.fz-features span{font-size:14px;line-height:1.4;color:var(--fz-ink-2)}
.fz-foot{display:flex;flex-direction:column;align-items:center;gap:14px}
.fz-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:12px}
.fz-btn{display:inline-flex;align-items:center;gap:10px;height:56px;padding:0 34px;border-radius:999px;background:var(--fz-accent);color:#14204A;font-size:17px;font-weight:800;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s}
.fz-btn:hover{transform:translateY(-2px);background:#FFE070}
.fz-btn svg{transition:transform .15s}.fz-btn:hover svg{transform:translateX(3px)}
.fz-ghost{display:inline-flex;align-items:center;height:56px;padding:0 30px;border-radius:999px;border:2px solid #fff;background:rgba(10,36,144,.62);color:#fff;font-size:17px;font-weight:700;text-decoration:none;transition:background-color .15s}
.fz-ghost:hover{background:rgba(40,70,180,.8)}
.fz-lede{margin:0;font-size:15px;color:var(--fz-ink-2)}
.fz-hero a:focus-visible{outline:3px solid #fff;outline-offset:3px}
@media (max-width:1000px){.fz-links{display:none}.fz-nav>nav{flex:0}.fz-nav{justify-content:space-between}.fz-features{display:none}.fz-row{justify-content:center}}
@media (max-width:640px){.fz-title{font-size:clamp(38px,11vw,54px)}.fz-btn,.fz-ghost{height:48px;padding:0 22px;font-size:15px}}
@media (prefers-reduced-motion:reduce){.fz-btn,.fz-btn svg,.fz-ghost,.fz-cart,.fz-links a{transition:none}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
const ICONS = ["0", "✿", "♻"];

export default function FizzHero({
  brand = "Acme",
  links = [{ label: "Flavours", href: "#flavours" }, { label: "Our story", href: "#story" }, { label: "Stockists", href: "#stockists" }, { label: "Bundles", href: "#bundles" }],
  current = "Flavours",
  cartHref = "#cart",
  title = ["Real fruit.", "Real fizz."],
  lede = "Four sparkling flavours, made with real juice and nothing you can't pronounce.",
  cta = { label: "Shop the range", href: "#shop" },
  secondary = { label: "Find a store", href: "#stores" },
  features = [
    { title: "Zero added sugar", text: "Sweet only from the fruit itself." },
    { title: "Real fruit juice", text: "Pressed strawberry, kiwi, grape and orange." },
    { title: "Recyclable cans", text: "Aluminium, back on the shelf in weeks." },
  ],
  scene,
}: FizzHeroProps) {
  return (
    <section className="fz-hero" aria-labelledby="fz-title">
      <style>{CSS}</style>
      <div className="fz-bg"><SodaSplash className="fz-scene" safeArea={{ x: 15, y: 8, w: 70, h: 22 }} {...scene} /></div>
      <div className="fz-veil" aria-hidden="true" />

      <header className="fz-nav">
        <a className="fz-brand" href="#">{brand}</a>
        <nav aria-label="Main">
          <ul className="fz-links">
            {links.map((l) => (
              <li key={l.label}><a href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</a></li>
            ))}
          </ul>
        </nav>
        <a className="fz-cart" href={cartHref} aria-label="Cart">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 4h2l2.4 11h10.2L20 8H7" /><circle cx="9.5" cy="19.5" r="1.5" /><circle cx="16.5" cy="19.5" r="1.5" /></svg>
        </a>
      </header>

      <div className="fz-main">
        <h1 className="fz-title" id="fz-title">{title[0]} <span>{title[1]}</span></h1>
        <div className="fz-row">
          <ul className="fz-features">
            {features.map((f, n) => <li key={f.title}><i aria-hidden="true">{ICONS[n % ICONS.length]}</i><b>{f.title}</b><span>{f.text}</span></li>)}
          </ul>
        </div>
        <div className="fz-foot">
          <div className="fz-actions">
            <a className="fz-btn" href={cta.href}>{cta.label}<Arrow /></a>
            {secondary && <a className="fz-ghost" href={secondary.href}>{secondary.label}</a>}
          </div>
          <p className="fz-lede">{lede}</p>
        </div>
      </div>
    </section>
  );
}
