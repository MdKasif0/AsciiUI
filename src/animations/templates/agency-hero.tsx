import ReachingHands, { type ReachingHandsProps } from "../pieces/reaching-hands";
// AsciiUI · Agency hero · https://asciiui.site/templates/agency-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section for a creative studio: a logo, links and a talk button, a centred three-line headline with an
// italic middle line, then a short pitch, two actions and a scroll cue along the bottom, over the Reaching hands scene.
// Plain CSS in a <style> tag (every class starts with "ag-"), so it needs no CSS framework. Change the words and links
// with props; the colours are CSS variables on .ag-hero.

type Link = { label: string; href: string };

export type AgencyHeroProps = {
  brand?: string;
  /** Navigation links; the one whose label matches current is shown as the current page. */
  links?: Link[];
  current?: string;
  /** The button at the right of the navigation. */
  action?: Link;
  /** The small line above the headline. */
  eyebrow?: string;
  /** The headline, one string per line; the middle line is set in italics. */
  title?: string[];
  lede?: string;
  cta?: Link;
  secondary?: Link | null;
  /** The cue at the bottom right. Leave empty to hide it. */
  scrollLabel?: string;
  /** Props for the scene behind: spark, drift, paper colour. */
  scene?: Partial<ReachingHandsProps>;
};

const CSS = `
.ag-hero{--ag-paper:#F4EEE8;--ag-ink:#1D1A17;--ag-ink-2:#57514A;--ag-accent:#B8603A;--ag-serif:ui-serif,"Iowan Old Style","Palatino Linotype",Georgia,serif;--ag-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,980px);display:flex;flex-direction:column;background:var(--ag-paper);color:var(--ag-ink);font-family:var(--ag-sans)}
.ag-hero>*{position:relative;z-index:1}
.ag-bg{position:absolute;inset:0;z-index:auto}.ag-scene{height:100%}
.ag-bg button[aria-label$=" animation"]{z-index:2!important;background:rgba(255,255,255,.75)!important;color:var(--ag-ink)!important;border:1px solid rgba(29,26,23,.16)!important;border-radius:999px!important;padding:5px 12px!important}
.ag-bg button[aria-label$=" animation"]{bottom:auto!important;top:96px!important}
@media (max-width:640px){.ag-bg button[aria-label$=" animation"]{top:76px!important}}
.ag-veil{position:absolute;inset:0;z-index:auto;pointer-events:none;background:radial-gradient(ellipse 40% 26% at 50% 24%,rgba(244,238,232,.82),rgba(244,238,232,0) 92%),linear-gradient(0deg,rgba(244,238,232,.9),rgba(244,238,232,0) 24%)}
.ag-nav{display:flex;align-items:center;gap:24px;width:100%;max-width:1440px;margin:0 auto;padding:24px clamp(20px,4vw,64px) 0;box-sizing:border-box}
.ag-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-size:22px;font-weight:700;letter-spacing:-.01em;text-decoration:none}
.ag-logo{display:inline-grid;place-items:center;width:34px;height:34px;border-radius:50%;border:1.5px solid currentColor}
.ag-nav>nav{flex:1;display:flex;justify-content:center}
.ag-links{display:flex;gap:6px;margin:0;padding:0;list-style:none}
.ag-links a{display:inline-flex;align-items:center;height:40px;padding:0 18px;border-radius:999px;color:var(--ag-ink-2);font-size:16px;font-weight:500;text-decoration:none;transition:color .15s,background-color .15s}
.ag-links a:hover{color:var(--ag-ink);background:rgba(29,26,23,.06)}
.ag-links a[aria-current=page]{color:var(--ag-ink);background:rgba(29,26,23,.08)}
.ag-btn{display:inline-flex;align-items:center;gap:10px;height:48px;padding:0 24px;border-radius:999px;background:var(--ag-ink);color:var(--ag-paper);font-size:16px;font-weight:600;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s}
.ag-btn:hover{transform:translateY(-1px);background:#36302A}
.ag-btn svg{transition:transform .15s}.ag-btn:hover svg{transform:translateX(3px)}
.ag-ghost{display:inline-flex;align-items:center;height:48px;padding:0 24px;border-radius:999px;border:1.5px solid rgba(29,26,23,.4);color:inherit;font-size:16px;font-weight:600;text-decoration:none;transition:background-color .15s}
.ag-ghost:hover{background:rgba(29,26,23,.06)}
.ag-main{pointer-events:none}.ag-main>*{pointer-events:auto}
.ag-main{flex:1;display:flex;flex-direction:column;width:100%;max-width:1440px;margin:0 auto;padding:clamp(28px,6vh,72px) clamp(20px,4vw,64px) 32px;box-sizing:border-box}
.ag-head{text-align:center}
.ag-eyebrow{display:inline-flex;align-items:center;gap:10px;margin:0 0 18px;font-size:14px;font-weight:600;letter-spacing:.2em;text-transform:uppercase;color:var(--ag-ink-2)}
.ag-eyebrow::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--ag-accent)}
.ag-title{margin:0;font-weight:700;font-size:clamp(42px,5.8vw,92px);line-height:.98;letter-spacing:-.035em}
.ag-title span{display:block}
.ag-title span:nth-child(2){font-family:var(--ag-serif);font-style:italic;font-weight:400;letter-spacing:-.02em;color:var(--ag-accent)}
.ag-foot{display:flex;align-items:flex-end;justify-content:space-between;gap:32px;margin-top:auto}
.ag-lede{max-width:24em;margin:0;font-size:clamp(16px,1.3vw,19px);line-height:1.5;color:var(--ag-ink-2)}
.ag-actions{display:flex;flex-wrap:wrap;gap:12px}
.ag-scroll{display:inline-flex;align-items:center;gap:10px;font-size:14px;font-weight:600;color:var(--ag-ink-2)}
.ag-scroll i{display:inline-grid;place-items:center;width:40px;height:40px;border-radius:50%;border:1.5px solid rgba(29,26,23,.3);font-style:normal}
.ag-hero a:focus-visible{outline:2px solid var(--ag-ink);outline-offset:3px}
@media (max-width:1000px){.ag-links{display:none}.ag-nav>nav{flex:0}.ag-nav{justify-content:space-between}.ag-foot{flex-direction:column;align-items:flex-start}.ag-scroll{display:none}}
@media (max-width:640px){.ag-veil{background:radial-gradient(ellipse 90% 30% at 50% 22%,rgba(244,238,232,.86),rgba(244,238,232,0)),linear-gradient(0deg,rgba(244,238,232,.95),rgba(244,238,232,0) 44%)}.ag-btn,.ag-ghost{height:44px;padding:0 18px;font-size:15px}.ag-nav .ag-btn{display:none}.ag-title{font-size:clamp(38px,11vw,52px)}}
@media (prefers-reduced-motion:reduce){.ag-btn,.ag-btn svg,.ag-ghost,.ag-links a{transition:none}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

export default function AgencyHero({
  brand = "Acme",
  links = [{ label: "Work", href: "#work" }, { label: "Services", href: "#services" }, { label: "Studio", href: "#studio" }, { label: "Journal", href: "#journal" }],
  current = "Work",
  action = { label: "Let's talk", href: "#contact" },
  eyebrow = "Design and technology studio",
  title = ["Creative", "Digital Agency", "Studio"],
  lede = "We pair human craft with machine precision to build brands, products and sites that feel alive.",
  cta = { label: "Start a project", href: "#contact" },
  secondary = { label: "See our work", href: "#work" },
  scrollLabel = "Scroll",
  scene,
}: AgencyHeroProps) {
  return (
    <section className="ag-hero" aria-labelledby="ag-title">
      <style>{CSS}</style>
      <div className="ag-bg"><ReachingHands className="ag-scene" safeArea={{ x: 20, y: 12, w: 60, h: 28 }} {...scene} /></div>
      <div className="ag-veil" aria-hidden="true" />

      <header className="ag-nav">
        <a className="ag-brand" href="#">
          <span className="ag-logo" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M8 1 15 15H1Z" /></svg></span>
          {brand}
        </a>
        <nav aria-label="Main">
          <ul className="ag-links">
            {links.map((l) => (
              <li key={l.label}><a href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</a></li>
            ))}
          </ul>
        </nav>
        <a className="ag-btn" href={action.href}>{action.label}<Arrow /></a>
      </header>

      <div className="ag-main">
        <div className="ag-head">
          <p className="ag-eyebrow">{eyebrow}</p>
          <h1 className="ag-title" id="ag-title">{title.map((line) => <span key={line}>{line}</span>)}</h1>
        </div>
        <div className="ag-foot">
          <p className="ag-lede">{lede}</p>
          <div className="ag-actions">
            <a className="ag-btn" href={cta.href}>{cta.label}<Arrow /></a>
            {secondary && <a className="ag-ghost" href={secondary.href}>{secondary.label}</a>}
          </div>
          {scrollLabel && <span className="ag-scroll" aria-hidden="true">{scrollLabel}<i>↓</i></span>}
        </div>
      </div>
    </section>
  );
}
