import SmashBurger, { type SmashBurgerProps } from "../pieces/smash-burger";
// AsciiUI · Kitchen hero · https://asciiui.site/templates/kitchen-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section for a restaurant or food brand: a logo, links and an order button, an eyebrow, a huge bold
// headline, a pitch, two actions and a row of three facts, over the Smash burger scene. Plain CSS in a <style> tag
// (every class starts with "kh-"), so it needs no CSS framework. Change the words and links with props; the colours
// are CSS variables on .kh-hero.

type Link = { label: string; href: string };
type Fact = { title: string; text: string };

export type KitchenHeroProps = {
  brand?: string;
  /** Navigation links; the one whose label matches current is shown as the current page. */
  links?: Link[];
  current?: string;
  /** The button at the right of the navigation. */
  action?: Link;
  eyebrow?: string;
  /** The headline, one string per line; the last line is shown in the accent colour. */
  title?: string[];
  lede?: string;
  cta?: Link;
  secondary?: Link | null;
  /** The facts under the actions, three reads best. Leave empty to hide them. */
  facts?: Fact[];
  /** Props for the scene behind: steam, light rays, backdrop colour. */
  scene?: Partial<SmashBurgerProps>;
};

const CSS = `
.kh-hero{--kh-warm:#4A1A08;--kh-ink:#FFF2DE;--kh-ink-2:rgba(255,242,222,.76);--kh-accent:#FFB43A;--kh-display:"Arial Black","Helvetica Neue",Impact,ui-sans-serif,system-ui,sans-serif;--kh-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,980px);display:flex;flex-direction:column;background:var(--kh-warm);color:var(--kh-ink);font-family:var(--kh-sans)}
.kh-hero>*{position:relative;z-index:1}
.kh-bg{position:absolute;inset:0;z-index:auto}.kh-scene{height:100%}
.kh-bg button[aria-label$=" animation"]{z-index:2!important;background:rgba(74,26,8,.7)!important;color:#fff!important;border:1px solid rgba(255,242,222,.26)!important;border-radius:999px!important;padding:5px 12px!important}
.kh-veil{position:absolute;inset:0;z-index:auto;pointer-events:none;background:radial-gradient(ellipse 44% 60% at 18% 52%,rgba(60,20,6,.86),rgba(60,20,6,0) 92%),linear-gradient(180deg,rgba(60,20,6,.55),rgba(60,20,6,0) 14%)}
.kh-nav{display:flex;align-items:center;gap:24px;width:100%;max-width:1440px;margin:0 auto;padding:22px clamp(20px,4vw,64px) 0;box-sizing:border-box}
.kh-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-family:var(--kh-display);font-size:28px;letter-spacing:.04em;text-transform:uppercase;text-decoration:none}
.kh-brand svg{color:var(--kh-accent)}
.kh-nav>nav{flex:1;display:flex;justify-content:center}
.kh-links{display:flex;gap:6px;margin:0;padding:0;list-style:none}
.kh-links a{display:inline-flex;align-items:center;height:40px;padding:0 16px;border-radius:999px;color:var(--kh-ink-2);font-size:16px;font-weight:600;text-decoration:none;transition:background-color .15s,color .15s}
.kh-links a:hover{color:#fff;background:rgba(255,242,222,.1)}
.kh-links a[aria-current=page]{color:#3A1404;background:var(--kh-ink)}
.kh-btn{display:inline-flex;align-items:center;gap:10px;height:50px;padding:0 26px;border-radius:999px;background:var(--kh-accent);color:#3A1404;font-size:16px;font-weight:800;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s}
.kh-btn:hover{transform:translateY(-1px);background:#FFC860}
.kh-btn svg{transition:transform .15s}.kh-btn:hover svg{transform:translateX(3px)}
.kh-ghost{display:inline-flex;align-items:center;height:50px;padding:0 26px;border-radius:999px;border:2px solid rgba(255,242,222,.6);color:inherit;font-size:16px;font-weight:700;text-decoration:none;transition:background-color .15s}
.kh-ghost:hover{background:rgba(255,242,222,.1)}
.kh-main{pointer-events:none}.kh-main>*{pointer-events:auto}
.kh-main{flex:1;display:flex;align-items:center;width:100%;max-width:1440px;margin:0 auto;padding:32px clamp(20px,4vw,64px) 48px;box-sizing:border-box}
.kh-copy{max-width:720px}
.kh-eyebrow{display:inline-flex;align-items:center;gap:10px;margin:0 0 18px;font-size:14px;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:var(--kh-accent)}
.kh-title{margin:0;font-family:var(--kh-display);font-weight:900;font-size:clamp(50px,7vw,116px);line-height:.9;letter-spacing:-.02em;text-transform:uppercase}
.kh-title span{display:block}.kh-title span:last-child{color:var(--kh-accent)}
.kh-lede{max-width:25em;margin:24px 0 0;font-size:clamp(16px,1.3vw,19px);line-height:1.55;color:var(--kh-ink-2)}
.kh-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:30px}
.kh-facts{display:flex;flex-wrap:wrap;gap:12px 32px;margin:36px 0 0;padding:20px 0 0;list-style:none;border-top:1px solid rgba(255,242,222,.2)}
.kh-facts b{display:block;font-size:15px}
.kh-facts span{font-size:14px;color:var(--kh-ink-2)}
.kh-hero a:focus-visible{outline:2px solid var(--kh-accent);outline-offset:3px}
@media (max-width:1000px){.kh-links{display:none}.kh-nav>nav{flex:0}.kh-nav{justify-content:space-between}}
@media (max-width:640px){.kh-veil{background:linear-gradient(180deg,rgba(60,20,6,.35),rgba(60,20,6,.76) 32%,rgba(60,20,6,.62))}.kh-nav .kh-btn{display:none}.kh-btn,.kh-ghost{height:46px;padding:0 20px;font-size:15px}.kh-title{font-size:clamp(46px,14vw,64px)}}
@media (prefers-reduced-motion:reduce){.kh-btn,.kh-btn svg,.kh-ghost,.kh-links a{transition:none}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

export default function KitchenHero({
  brand = "Acme",
  links = [{ label: "Menu", href: "#menu" }, { label: "Locations", href: "#locations" }, { label: "Catering", href: "#catering" }, { label: "About", href: "#about" }],
  current = "Menu",
  action = { label: "Order now", href: "#order" },
  eyebrow = "Smashed to order",
  title = ["Love at", "first bite."],
  lede = "Fresh beef smashed thin on a hot griddle, melted cheese and a soft toasted bun. Simple, honest and made the moment you order.",
  cta = { label: "Order now", href: "#order" },
  secondary = { label: "See the menu", href: "#menu" },
  facts = [
    { title: "Fresh, never frozen", text: "Beef ground in house daily" },
    { title: "Open late", text: "Every day until 11 pm" },
    { title: "Pickup or delivery", text: "Hot to your door" },
  ],
  scene,
}: KitchenHeroProps) {
  return (
    <section className="kh-hero" aria-labelledby="kh-title">
      <style>{CSS}</style>
      <div className="kh-bg"><SmashBurger className="kh-scene" safeArea={{ x: 3, y: 16, w: 44, h: 76 }} {...scene} /></div>
      <div className="kh-veil" aria-hidden="true" />

      <header className="kh-nav">
        <a className="kh-brand" href="#">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 10a9 6 0 0 1 18 0Z" /><rect x="2" y="12" width="20" height="2.5" rx="1.2" /><path d="M3 17h18a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3Z" /></svg>
          {brand}
        </a>
        <nav aria-label="Main">
          <ul className="kh-links">
            {links.map((l) => (
              <li key={l.label}><a href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</a></li>
            ))}
          </ul>
        </nav>
        <a className="kh-btn" href={action.href}>{action.label}</a>
      </header>

      <div className="kh-main">
        <div className="kh-copy">
          <p className="kh-eyebrow">{eyebrow}</p>
          <h1 className="kh-title" id="kh-title">{title.map((line) => <span key={line}>{line}</span>)}</h1>
          <p className="kh-lede">{lede}</p>
          <div className="kh-actions">
            <a className="kh-btn" href={cta.href}>{cta.label}<Arrow /></a>
            {secondary && <a className="kh-ghost" href={secondary.href}>{secondary.label}</a>}
          </div>
          {facts.length > 0 && (
            <ul className="kh-facts">
              {facts.map((f) => <li key={f.title}><b>{f.title}</b><span>{f.text}</span></li>)}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
