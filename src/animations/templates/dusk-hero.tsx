import LanternIsle, { type LanternIsleProps } from "../pieces/lantern-isle";
// AsciiUI · Dusk hero · https://asciiui.site/templates/dusk-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section: a logo, centred navigation and an outlined action, a centred serif headline with an italic gold
// accent, a spaced tagline, an outlined call to action and a scroll mark, over the Lantern isle scene. Plain CSS in a
// <style> tag (every class starts with "dh-"), so it needs no CSS framework. Change the words and links with props;
// the colours are CSS variables on .dh-hero.

type Link = { label: string; href: string };

export type DuskHeroProps = {
  brand?: string;
  links?: Link[];
  /** The outlined button at the right of the navigation. */
  action?: Link;
  /** The headline: the plain part, then the italic accent. */
  titleLead?: string;
  titleAccent?: string;
  tagline?: string;
  cta?: Link;
  /** Props for the scene behind: lantern glow, stars, sky colour. */
  scene?: Partial<LanternIsleProps>;
};

const CSS = `
.dh-hero{--dh-sky:#0C1226;--dh-ink:#F4EEE2;--dh-ink-2:rgba(244,238,226,.82);--dh-accent:#F2C46A;--dh-serif:ui-serif,"Iowan Old Style","Palatino Linotype",Georgia,"Times New Roman",serif;--dh-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,980px);display:flex;flex-direction:column;background:var(--dh-sky);color:var(--dh-ink);font-family:var(--dh-sans)}
.dh-hero>*{position:relative;z-index:1}
.dh-bg{position:absolute;inset:0;z-index:auto}.dh-scene{height:100%}
.dh-bg button[aria-label$=" animation"]{z-index:2!important;background:rgba(12,18,38,.6)!important;color:#fff!important;border:1px solid rgba(255,255,255,.24)!important;border-radius:999px!important;padding:5px 12px!important}
.dh-veil{position:absolute;inset:0;z-index:auto;pointer-events:none;background:radial-gradient(ellipse 40% 22% at 50% 72%,rgba(12,18,38,.62),rgba(12,18,38,0) 85%),linear-gradient(180deg,rgba(12,18,38,.5),rgba(12,18,38,0) 18%)}
.dh-nav{display:flex;align-items:center;gap:24px;width:100%;max-width:1440px;margin:0 auto;padding:26px clamp(20px,4vw,80px) 0;box-sizing:border-box}
.dh-brand{display:inline-flex;align-items:center;gap:12px;padding:8px 14px;border-radius:10px;background:rgba(12,18,38,.45);color:inherit;font-size:22px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;text-decoration:none}
.dh-brand sup{font-size:9px;margin-left:-6px}
.dh-nav>nav{flex:1;display:flex;justify-content:center}
.dh-links{display:flex;gap:clamp(20px,3.4vw,56px);margin:0;padding:0;list-style:none}
.dh-links a{color:var(--dh-ink-2);font-size:16px;font-weight:500;text-decoration:none;transition:color .15s}
.dh-links a:hover{color:#fff}
.dh-ghost{display:inline-flex;align-items:center;gap:10px;height:50px;padding:0 26px;border-radius:999px;border:1.5px solid rgba(244,238,226,.75);color:var(--dh-ink);font-size:16px;font-weight:600;text-decoration:none;white-space:nowrap;background:rgba(12,18,38,.25);transition:background-color .15s,border-color .15s}
.dh-ghost:hover{background:rgba(244,238,226,.12);border-color:#fff}
.dh-main{pointer-events:none}.dh-main>*{pointer-events:auto}
.dh-main{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;text-align:center;padding:0 20px clamp(60px,10vh,110px)}
.dh-title{margin:0;font-family:var(--dh-serif);font-weight:400;font-size:clamp(40px,5.6vw,88px);line-height:1.08;letter-spacing:-.015em;text-shadow:0 2px 24px rgba(8,10,24,.8)}
.dh-title em{font-style:italic;color:var(--dh-accent)}
.dh-tag{margin:22px 0 0;font-size:clamp(12px,1.15vw,16px);font-weight:500;letter-spacing:.42em;text-transform:uppercase;color:var(--dh-ink);text-shadow:0 1px 10px rgba(8,10,24,.9)}
.dh-cta{margin-top:34px;height:60px;padding:0 40px;font-size:18px}
.dh-cta svg{transition:transform .15s}.dh-cta:hover svg{transform:translateX(3px)}
.dh-scroll{display:block;width:56px;height:2px;margin:clamp(40px,7vh,70px) auto 0;background:rgba(244,238,226,.7)}
.dh-hero a:focus-visible{outline:2px solid var(--dh-accent);outline-offset:4px}
@media (max-width:900px){.dh-links{display:none}.dh-nav>nav{flex:0}.dh-nav{justify-content:space-between}}
@media (max-width:640px){.dh-brand{font-size:18px}.dh-ghost{height:42px;padding:0 16px;font-size:14px}.dh-cta{height:54px;padding:0 28px;font-size:16px}.dh-tag{letter-spacing:.28em}}
@media (prefers-reduced-motion:reduce){.dh-ghost,.dh-cta svg,.dh-links a{transition:none}}
`;

export default function DuskHero({
  brand = "Acme",
  links = [{ label: "Solutions", href: "#solutions" }, { label: "Use Cases", href: "#use-cases" }, { label: "Company", href: "#company" }, { label: "Resources", href: "#resources" }],
  action = { label: "Start Building", href: "#start" },
  titleLead = "A Place Between",
  titleAccent = "Day & Night",
  tagline = "Where ideas rest, grow, and come to life.",
  cta = { label: "Discover the World", href: "#discover" },
  scene,
}: DuskHeroProps) {
  return (
    <section className="dh-hero" aria-labelledby="dh-title">
      <style>{CSS}</style>
      <div className="dh-bg"><LanternIsle className="dh-scene" safeArea={{ x: 22, y: 62, w: 56, h: 26 }} {...scene} /></div>
      <div className="dh-veil" aria-hidden="true" />

      <header className="dh-nav">
        <a className="dh-brand" href="#">
          <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="currentColor" opacity=".55" /><circle cx="22" cy="8" r="6" fill="currentColor" /><circle cx="8" cy="22" r="6" fill="currentColor" /><circle cx="22" cy="22" r="6" fill="currentColor" opacity=".55" /></svg>
          {brand}<sup aria-hidden="true">®</sup>
        </a>
        <nav aria-label="Main">
          <ul className="dh-links">{links.map((l) => <li key={l.label}><a href={l.href}>{l.label}</a></li>)}</ul>
        </nav>
        <a className="dh-ghost" href={action.href}>
          {action.label}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg>
        </a>
      </header>

      <div className="dh-main">
        <h1 className="dh-title" id="dh-title">{titleLead} <em>{titleAccent}</em></h1>
        <p className="dh-tag">{tagline}</p>
        <a className="dh-ghost dh-cta" href={cta.href}>
          {cta.label}
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </a>
        <span className="dh-scroll" aria-hidden="true" />
      </div>
    </section>
  );
}
