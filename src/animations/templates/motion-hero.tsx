import NeonCoupe, { type NeonCoupeProps } from "../pieces/neon-coupe";
// AsciiUI · Motion hero · https://asciiui.site/templates/motion-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section for a car or any performance product: a logo, links and a bright button, a centred eyebrow and
// a huge two-line headline, then two actions and a row of three specs along the bottom, over the Neon coupe scene.
// Plain CSS in a <style> tag (every class starts with "mo-"), so it needs no CSS framework. Change the words, numbers
// and links with props; the colours are CSS variables on .mo-hero.

type Link = { label: string; href: string };
type Spec = { value: string; label: string };

export type MotionHeroProps = {
  brand?: string;
  /** Navigation links; the one whose label matches current is shown as the current page. */
  links?: Link[];
  current?: string;
  /** The bright button at the right of the navigation. */
  action?: Link;
  eyebrow?: string;
  /** The headline, one string per line; the last line is outlined. */
  title?: string[];
  cta?: Link;
  secondary?: Link | null;
  /** The specs at the bottom right, three reads best. Use your own figures. */
  specs?: Spec[];
  /** Props for the scene behind: light trails, smoke, shade colour. */
  scene?: Partial<NeonCoupeProps>;
};

const CSS = `
.mo-hero{--mo-shade:#070807;--mo-ink:#F4F5F0;--mo-ink-2:rgba(244,245,240,.66);--mo-lime:#D4FF3A;--mo-display:"Arial Narrow","Helvetica Neue Condensed",ui-sans-serif,system-ui,sans-serif;--mo-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,980px);display:flex;flex-direction:column;background:var(--mo-shade);color:var(--mo-ink);font-family:var(--mo-sans)}
.mo-hero>*{position:relative;z-index:1}
.mo-bg{position:absolute;inset:0;z-index:auto}.mo-scene{height:100%}
.mo-bg button[aria-label$=" animation"]{z-index:2!important;background:rgba(7,8,7,.7)!important;color:#fff!important;border:1px solid rgba(255,255,255,.2)!important;border-radius:999px!important;padding:5px 12px!important}
.mo-veil{position:absolute;inset:0;z-index:auto;pointer-events:none;background:radial-gradient(ellipse 46% 24% at 50% 24%,rgba(7,8,7,.78),rgba(7,8,7,0) 90%),linear-gradient(0deg,rgba(7,8,7,.75),rgba(7,8,7,0) 20%)}
.mo-nav{display:flex;align-items:center;gap:24px;width:100%;max-width:1480px;margin:0 auto;padding:22px clamp(20px,4vw,64px) 0;box-sizing:border-box}
.mo-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-family:var(--mo-display);font-size:26px;font-weight:800;font-style:italic;letter-spacing:.06em;text-transform:uppercase;text-decoration:none}
.mo-brand i{width:22px;height:10px;background:var(--mo-lime);transform:skewX(-24deg)}
.mo-nav>nav{flex:1;display:flex;justify-content:center}
.mo-links{display:flex;gap:28px;margin:0;padding:0;list-style:none}
.mo-links a{display:inline-flex;align-items:center;height:40px;color:var(--mo-ink-2);font-size:14px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;text-decoration:none;transition:color .15s}
.mo-links a:hover,.mo-links a[aria-current=page]{color:#fff}
.mo-links a[aria-current=page]{box-shadow:inset 0 -2px 0 var(--mo-lime)}
.mo-btn{display:inline-flex;align-items:center;gap:10px;height:48px;padding:0 26px;background:var(--mo-lime);color:#0C1004;font-size:15px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;text-decoration:none;white-space:nowrap;clip-path:polygon(10px 0,100% 0,calc(100% - 10px) 100%,0 100%);transition:background-color .15s}
.mo-btn:hover{background:#E4FF70}
.mo-btn svg{transition:transform .15s}.mo-btn:hover svg{transform:translateX(3px)}
.mo-ghost{display:inline-flex;align-items:center;height:48px;padding:0 26px;border:1.5px solid rgba(244,245,240,.4);color:inherit;font-size:15px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;text-decoration:none;transition:background-color .15s}
.mo-ghost:hover{background:rgba(255,255,255,.08)}
.mo-main{pointer-events:none}.mo-main>*{pointer-events:auto}
.mo-main{flex:1;display:flex;flex-direction:column;width:100%;max-width:1480px;margin:0 auto;padding:clamp(24px,5vh,56px) clamp(20px,4vw,64px) 36px;box-sizing:border-box}
.mo-head{text-align:center}
.mo-eyebrow{margin:0 0 12px;font-size:14px;font-weight:700;letter-spacing:.32em;text-transform:uppercase;color:var(--mo-lime)}
.mo-title{margin:0;font-family:var(--mo-display);font-weight:800;font-style:italic;font-size:clamp(48px,8.4vw,136px);line-height:.88;letter-spacing:-.01em;text-transform:uppercase}
.mo-title span{display:block}
.mo-title span:last-child{color:transparent;-webkit-text-stroke:2px var(--mo-ink)}
.mo-foot{display:flex;align-items:flex-end;justify-content:space-between;gap:32px;margin-top:auto}
.mo-actions{display:flex;flex-wrap:wrap;gap:12px}
.mo-specs{display:flex;gap:clamp(20px,3vw,48px);margin:0;padding:0;list-style:none}
.mo-specs li{padding-left:14px;border-left:2px solid var(--mo-lime)}
.mo-specs b{display:block;font-family:var(--mo-display);font-size:clamp(26px,2.4vw,36px);font-weight:800;font-style:italic}
.mo-specs span{font-size:13px;letter-spacing:.1em;text-transform:uppercase;color:var(--mo-ink-2)}
.mo-hero a:focus-visible{outline:2px solid var(--mo-lime);outline-offset:3px}
@media (max-width:1000px){.mo-links{display:none}.mo-nav>nav{flex:0}.mo-nav{justify-content:space-between}.mo-foot{flex-direction:column-reverse;align-items:flex-start}}
@media (max-width:640px){.mo-nav .mo-btn{display:none}.mo-btn,.mo-ghost{height:44px;padding:0 18px;font-size:13px}.mo-specs{gap:16px}.mo-specs span{font-size:11px}.mo-title{font-size:clamp(44px,14vw,64px)}}
@media (prefers-reduced-motion:reduce){.mo-btn,.mo-btn svg,.mo-ghost,.mo-links a{transition:none}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

export default function MotionHero({
  brand = "Acme",
  links = [{ label: "Models", href: "#models" }, { label: "Performance", href: "#performance" }, { label: "Design", href: "#design" }, { label: "Owners", href: "#owners" }],
  current = "Models",
  action = { label: "Book a drive", href: "#drive" },
  eyebrow = "The new GT",
  title = ["Precision", "in motion"],
  cta = { label: "Configure yours", href: "#configure" },
  secondary = { label: "Watch the film", href: "#film" },
  specs = [{ value: "2.9 s", label: "0–100 km/h" }, { value: "720 hp", label: "Twin motors" }, { value: "330 km/h", label: "Top speed" }],
  scene,
}: MotionHeroProps) {
  return (
    <section className="mo-hero" aria-labelledby="mo-title">
      <style>{CSS}</style>
      <div className="mo-bg"><NeonCoupe className="mo-scene" safeArea={{ x: 14, y: 10, w: 72, h: 32 }} {...scene} /></div>
      <div className="mo-veil" aria-hidden="true" />

      <header className="mo-nav">
        <a className="mo-brand" href="#"><i aria-hidden="true" />{brand}</a>
        <nav aria-label="Main">
          <ul className="mo-links">
            {links.map((l) => (
              <li key={l.label}><a href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</a></li>
            ))}
          </ul>
        </nav>
        <a className="mo-btn" href={action.href}>{action.label}</a>
      </header>

      <div className="mo-main">
        <div className="mo-head">
          <p className="mo-eyebrow">{eyebrow}</p>
          <h1 className="mo-title" id="mo-title">{title.map((line) => <span key={line}>{line}</span>)}</h1>
        </div>
        <div className="mo-foot">
          <div className="mo-actions">
            <a className="mo-btn" href={cta.href}>{cta.label}<Arrow /></a>
            {secondary && <a className="mo-ghost" href={secondary.href}>{secondary.label}</a>}
          </div>
          <ul className="mo-specs">
            {specs.map((s) => <li key={s.label}><b>{s.value}</b><span>{s.label}</span></li>)}
          </ul>
        </div>
      </div>
    </section>
  );
}
