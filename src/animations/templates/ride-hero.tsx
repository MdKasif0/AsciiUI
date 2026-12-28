import StudioBike, { type StudioBikeProps } from "../pieces/studio-bike";
// AsciiUI · Ride hero · https://asciiui.site/templates/ride-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section for an electric bike or any hardware launch: a logo, links and a bright button, then a headline,
// a pitch and two actions at the top left and three spec cards at the top right, over the Studio bike scene. Plain CSS
// in a <style> tag (every class starts with "rh-"), so it needs no CSS framework. Change the words, numbers and links
// with props; the colours are CSS variables on .rh-hero.

type Link = { label: string; href: string };
type Spec = { value: string; unit?: string; label: string };

export type RideHeroProps = {
  brand?: string;
  /** Navigation links; the one whose label matches current is shown as the current page. */
  links?: Link[];
  current?: string;
  /** The bright button at the right of the navigation. */
  action?: Link;
  eyebrow?: string;
  /** The headline, one string per line; the last line is shown in the accent colour. */
  title?: string[];
  lede?: string;
  cta?: Link;
  secondary?: Link | null;
  /** The cards at the right, three reads best. Use your own figures. */
  specs?: Spec[];
  /** Props for the scene behind: wheel spin, glow, shade colour. */
  scene?: Partial<StudioBikeProps>;
};

const CSS = `
.rh-hero{--rh-shade:#0B0D0B;--rh-ink:#F2F4EE;--rh-ink-2:rgba(242,244,238,.72);--rh-lime:#C8F03C;--rh-card:rgba(20,24,20,.62);--rh-display:ui-sans-serif,"Helvetica Neue",Arial,system-ui,sans-serif;--rh-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,980px);display:flex;flex-direction:column;background:var(--rh-shade);color:var(--rh-ink);font-family:var(--rh-sans)}
.rh-hero>*{position:relative;z-index:1}
.rh-bg{position:absolute;inset:0;z-index:auto}.rh-scene{height:100%}
.rh-bg button[aria-label$=" animation"]{z-index:2!important;background:rgba(11,13,11,.7)!important;color:#fff!important;border:1px solid rgba(255,255,255,.2)!important;border-radius:999px!important;padding:5px 12px!important}
.rh-veil{position:absolute;inset:0;z-index:auto;pointer-events:none;background:radial-gradient(ellipse 40% 40% at 18% 28%,rgba(11,13,11,.82),rgba(11,13,11,0) 90%),linear-gradient(180deg,rgba(11,13,11,.6),rgba(11,13,11,0) 14%)}
.rh-nav{display:flex;align-items:center;gap:24px;width:100%;max-width:1440px;margin:0 auto;padding:22px clamp(20px,4vw,64px) 0;box-sizing:border-box}
.rh-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-family:var(--rh-display);font-size:24px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;text-decoration:none}
.rh-brand i{width:12px;height:12px;border-radius:50%;background:var(--rh-lime);box-shadow:0 0 14px var(--rh-lime)}
.rh-nav>nav{flex:1;display:flex;justify-content:center}
.rh-links{display:flex;gap:6px;margin:0;padding:0;list-style:none}
.rh-links a{display:inline-flex;align-items:center;height:40px;padding:0 16px;border-radius:999px;color:var(--rh-ink-2);font-size:15px;font-weight:500;text-decoration:none;transition:color .15s,background-color .15s}
.rh-links a:hover{color:#fff;background:rgba(255,255,255,.08)}
.rh-links a[aria-current=page]{color:#fff;box-shadow:inset 0 -2px 0 var(--rh-lime);border-radius:0}
.rh-btn{display:inline-flex;align-items:center;gap:10px;height:48px;padding:0 24px;border-radius:999px;background:var(--rh-lime);color:#11160A;font-size:16px;font-weight:700;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s}
.rh-btn:hover{transform:translateY(-1px);background:#D8FF5A}
.rh-btn svg{transition:transform .15s}.rh-btn:hover svg{transform:translateX(3px)}
.rh-ghost{display:inline-flex;align-items:center;height:48px;padding:0 24px;border-radius:999px;border:1.5px solid rgba(242,244,238,.4);color:inherit;font-size:16px;font-weight:600;text-decoration:none;transition:background-color .15s}
.rh-ghost:hover{background:rgba(255,255,255,.08)}
.rh-main{pointer-events:none}.rh-main>*{pointer-events:auto}
.rh-main{flex:1;display:flex;align-items:flex-start;justify-content:space-between;gap:32px;width:100%;max-width:1440px;margin:0 auto;padding:clamp(32px,7vh,72px) clamp(20px,4vw,64px) 40px;box-sizing:border-box}
.rh-copy{max-width:540px}
.rh-eyebrow{margin:0 0 16px;font-size:14px;font-weight:600;letter-spacing:.24em;text-transform:uppercase;color:var(--rh-lime)}
.rh-title{margin:0;font-family:var(--rh-display);font-weight:800;font-size:clamp(42px,5vw,78px);line-height:.98;letter-spacing:-.03em;text-transform:uppercase}
.rh-title span{display:block}.rh-title span:last-child{color:var(--rh-lime)}
.rh-lede{max-width:26em;margin:20px 0 0;font-size:clamp(16px,1.25vw,18px);line-height:1.55;color:var(--rh-ink-2)}
.rh-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:28px}
.rh-specs{display:grid;gap:10px;width:260px;margin:0;padding:0;list-style:none}
.rh-spec{padding:16px 18px;border-radius:16px;background:var(--rh-card);box-shadow:inset 0 0 0 1px rgba(200,240,60,.22);backdrop-filter:blur(10px)}
.rh-spec b{font-family:var(--rh-display);font-size:30px;font-weight:800;letter-spacing:-.02em}
.rh-spec small{margin-left:4px;font-size:15px;color:var(--rh-lime)}
.rh-spec span{display:block;margin-top:2px;font-size:14px;color:var(--rh-ink-2)}
.rh-hero a:focus-visible{outline:2px solid var(--rh-lime);outline-offset:3px}
@media (max-width:1000px){.rh-links{display:none}.rh-nav>nav{flex:0}.rh-nav{justify-content:space-between}.rh-main{flex-direction:column}.rh-specs{grid-template-columns:repeat(3,1fr);width:100%;margin-top:auto}}
@media (max-width:640px){.rh-veil{background:linear-gradient(180deg,rgba(11,13,11,.7),rgba(11,13,11,.5) 50%,rgba(11,13,11,.2))}.rh-nav .rh-btn{display:none}.rh-btn,.rh-ghost{height:44px;padding:0 18px;font-size:15px}.rh-spec{padding:10px 12px}.rh-spec b{font-size:20px}.rh-spec span{font-size:12px}}
@media (prefers-reduced-motion:reduce){.rh-btn,.rh-btn svg,.rh-ghost,.rh-links a{transition:none}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

export default function RideHero({
  brand = "Acme",
  links = [{ label: "Bikes", href: "#bikes" }, { label: "Technology", href: "#tech" }, { label: "Stories", href: "#stories" }, { label: "Support", href: "#support" }],
  current = "Bikes",
  action = { label: "Book a test ride", href: "#ride" },
  eyebrow = "The new urban e-bike",
  title = ["Ride further.", "Charge less."],
  lede = "A carbon frame, a silent mid-drive motor and a battery hidden in the down tube. Built for the city, ready for the hills.",
  cta = { label: "Order yours", href: "#order" },
  secondary = { label: "Compare models", href: "#compare" },
  specs = [
    { value: "120", unit: "km", label: "Range on one charge" },
    { value: "45", unit: "min", label: "To 80% charged" },
    { value: "17", unit: "kg", label: "Full carbon frame" },
  ],
  scene,
}: RideHeroProps) {
  return (
    <section className="rh-hero" aria-labelledby="rh-title">
      <style>{CSS}</style>
      <div className="rh-bg"><StudioBike className="rh-scene" safeArea={{ x: 3, y: 12, w: 38, h: 40 }} {...scene} /></div>
      <div className="rh-veil" aria-hidden="true" />

      <header className="rh-nav">
        <a className="rh-brand" href="#"><i aria-hidden="true" />{brand}</a>
        <nav aria-label="Main">
          <ul className="rh-links">
            {links.map((l) => (
              <li key={l.label}><a href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</a></li>
            ))}
          </ul>
        </nav>
        <a className="rh-btn" href={action.href}>{action.label}</a>
      </header>

      <div className="rh-main">
        <div className="rh-copy">
          <p className="rh-eyebrow">{eyebrow}</p>
          <h1 className="rh-title" id="rh-title">{title.map((line) => <span key={line}>{line}</span>)}</h1>
          <p className="rh-lede">{lede}</p>
          <div className="rh-actions">
            <a className="rh-btn" href={cta.href}>{cta.label}<Arrow /></a>
            {secondary && <a className="rh-ghost" href={secondary.href}>{secondary.label}</a>}
          </div>
        </div>
        <ul className="rh-specs">
          {specs.map((s) => (
            <li className="rh-spec" key={s.label}><b>{s.value}</b>{s.unit && <small>{s.unit}</small>}<span>{s.label}</span></li>
          ))}
        </ul>
      </div>
    </section>
  );
}
