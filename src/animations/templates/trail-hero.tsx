import RedwoodTrail, { type RedwoodTrailProps } from "../pieces/redwood-trail";
// AsciiUI · Trail hero · https://asciiui.site/templates/trail-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section: a logo, pill navigation, an outlined action, an eyebrow with dots, a two-line serif headline
// with an italic second line, a lede, a call to action, a Watch button, and a slide counter with arrows, over the
// Redwood trail scene. Plain CSS in a <style> tag (every class starts with "th-"), so it needs no CSS framework.
// Change the words and links with props; the colours are CSS variables on .th-hero.

type Link = { label: string; href: string };

export type TrailHeroProps = {
  brand?: string;
  /** Navigation links; the one whose label matches current is shown as the current page. */
  links?: Link[];
  current?: string;
  action?: Link;
  /** The words above the headline, with dots between them. */
  eyebrow?: string[];
  /** The headline: the first line, then the italic second line. */
  titleLead?: string;
  titleAccent?: string;
  lede?: string;
  cta?: Link;
  /** The round play button beside the call to action. Leave out to hide it. */
  story?: Link | null;
  /** The slide counter and arrows at the bottom: which slide this is, of how many, and where the arrows go. Leave out to hide it. */
  slides?: { current: number; total: number; prev: string; next: string } | null;
  /** Props for the scene behind: sun rays, mist, shade colour. */
  scene?: Partial<RedwoodTrailProps>;
};

const CSS = `
.th-hero{--th-shade:#0E120B;--th-ink:#FFF8EA;--th-ink-2:rgba(255,248,234,.86);--th-cream:#F6E3B8;--th-serif:ui-serif,"Iowan Old Style","Palatino Linotype",Georgia,"Times New Roman",serif;--th-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,980px);display:flex;flex-direction:column;background:var(--th-shade);color:var(--th-ink);font-family:var(--th-sans)}
.th-hero>*{position:relative;z-index:1}
.th-bg{position:absolute;inset:0;z-index:auto}.th-scene{height:100%}
.th-bg button[aria-label$=" animation"]{z-index:2!important;background:rgba(14,18,11,.6)!important;color:#fff!important;border:1px solid rgba(255,255,255,.24)!important;border-radius:999px!important;padding:5px 12px!important}
.th-bg button[aria-label$=" animation"]{right:auto!important;left:8px!important}
.th-veil{position:absolute;inset:0;z-index:auto;pointer-events:none;background:radial-gradient(ellipse 44% 52% at 20% 54%,rgba(14,18,11,.72),rgba(14,18,11,.3) 60%,rgba(14,18,11,0) 90%),linear-gradient(180deg,rgba(14,18,11,.45),rgba(14,18,11,0) 16%)}
.th-main,.th-foot{pointer-events:none}.th-main>*,.th-foot>*{pointer-events:auto}
.th-nav{display:flex;align-items:center;gap:24px;width:100%;max-width:1440px;margin:0 auto;padding:24px clamp(20px,4vw,72px) 0;box-sizing:border-box}
.th-brand{display:inline-flex;align-items:center;gap:12px;color:inherit;font-size:28px;font-weight:500;text-decoration:none}
.th-nav>nav{flex:1;display:flex;justify-content:center}
.th-links{display:flex;gap:6px;margin:0;padding:0;list-style:none}
.th-links a{display:inline-flex;align-items:center;height:42px;padding:0 22px;border-radius:999px;color:var(--th-ink-2);font-size:16px;font-weight:500;text-decoration:none;transition:background-color .15s,color .15s}
.th-links a:hover{color:#fff;background:rgba(255,248,234,.1)}
.th-links a[aria-current=page]{background:var(--th-cream);color:#2A2112}
.th-ghost{display:inline-flex;align-items:center;gap:12px;height:48px;padding:0 26px;border-radius:999px;border:1.5px solid rgba(255,248,234,.8);color:inherit;font-size:16px;font-weight:600;text-decoration:none;white-space:nowrap;transition:background-color .15s}
.th-ghost:hover{background:rgba(255,248,234,.12)}
.th-main{flex:1;width:100%;max-width:1440px;margin:0 auto;padding:clamp(56px,14vh,150px) clamp(20px,4vw,72px) 40px;box-sizing:border-box}
.th-copy{max-width:620px}
.th-eyebrow{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;margin:0 0 24px;padding:0;list-style:none;font-size:14px;font-weight:600;letter-spacing:.3em;text-transform:uppercase}
.th-eyebrow li:nth-child(n+3)::before{content:"";display:inline-block;width:4px;height:4px;margin:0 14px 3px 0;border-radius:50%;background:currentColor;vertical-align:middle}
.th-title{margin:0;font-family:var(--th-serif);font-weight:500;font-size:clamp(46px,5.6vw,86px);line-height:1.04;letter-spacing:-.02em;text-shadow:0 2px 24px rgba(0,0,0,.45)}
.th-title span{display:block}.th-title em{color:var(--th-cream)}
.th-lede{max-width:28em;margin:26px 0 0;font-size:clamp(17px,1.45vw,21px);line-height:1.5;color:var(--th-ink-2)}
.th-actions{display:flex;flex-wrap:wrap;align-items:center;gap:16px 34px;margin-top:40px}
.th-cta{display:inline-flex;align-items:center;gap:12px;height:62px;padding:0 40px;border-radius:999px;background:var(--th-cream);color:#2A2112;font-size:19px;font-weight:600;text-decoration:none;transition:transform .15s,background-color .15s}
.th-cta:hover{transform:translateY(-1px);background:#FFF0CC}
.th-cta svg{transition:transform .15s}.th-cta:hover svg{transform:translateX(3px)}
.th-story{display:inline-flex;align-items:center;gap:16px;color:inherit;font-size:18px;font-weight:500;text-decoration:none}
.th-play{display:inline-grid;place-items:center;width:58px;height:58px;border-radius:999px;border:1.5px solid rgba(255,248,234,.85);transition:background-color .15s}
.th-story:hover .th-play{background:rgba(255,248,234,.14)}
.th-foot{display:flex;align-items:center;justify-content:space-between;width:100%;max-width:1440px;margin:0 auto;padding:0 clamp(20px,4vw,72px) 32px;box-sizing:border-box}
.th-count{display:flex;align-items:center;gap:14px;font-size:15px;font-variant-numeric:tabular-nums}
.th-bar{position:relative;width:112px;height:3px;border-radius:3px;background:rgba(255,248,234,.3);overflow:hidden}
.th-bar i{position:absolute;inset:0 auto 0 0;border-radius:3px;background:var(--th-ink)}
.th-arrows{display:flex;gap:16px}
.th-arrow{display:inline-grid;place-items:center;width:52px;height:52px;border-radius:999px;border:1.5px solid rgba(255,248,234,.7);color:inherit;transition:background-color .15s}
.th-arrow:hover{background:rgba(255,248,234,.12)}
.th-hero a:focus-visible{outline:2px solid var(--th-cream);outline-offset:3px}
@media (max-width:960px){.th-links{display:none}.th-nav>nav{flex:0}.th-nav{justify-content:space-between}}
@media (max-width:640px){.th-veil{background:linear-gradient(180deg,rgba(14,18,11,.55),rgba(14,18,11,.55) 60%,rgba(14,18,11,.1))}.th-brand{font-size:22px}.th-ghost{height:42px;padding:0 16px;font-size:14px}.th-main{padding-top:40px}.th-cta{height:54px;padding:0 26px;font-size:16px}.th-arrow{width:44px;height:44px}.th-foot{padding-bottom:52px}}
@media (prefers-reduced-motion:reduce){.th-cta,.th-cta svg,.th-play,.th-ghost,.th-arrow,.th-links a{transition:none}}
`;

const Arrow = ({ flip = false }: { flip?: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={flip ? { transform: "scaleX(-1)" } : undefined}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
const pad = (n: number) => String(n).padStart(2, "0");

export default function TrailHero({
  brand = "Acme",
  links = [{ label: "Home", href: "#" }, { label: "Trails", href: "#trails" }, { label: "Destinations", href: "#destinations" }, { label: "Community", href: "#community" }, { label: "About", href: "#about" }],
  current = "Home",
  action = { label: "Get Started", href: "#start" },
  eyebrow = ["Explore", "Hike", "Feel alive"],
  titleLead = "Step Into",
  titleAccent = "Another World",
  lede = "Discover breathtaking trails, untamed forests, and experiences that bring you closer to nature.",
  cta = { label: "Explore Trails", href: "#trails" },
  story = { label: "Watch the Journey", href: "#journey" },
  slides = { current: 1, total: 3, prev: "#prev", next: "#next" },
  scene,
}: TrailHeroProps) {
  return (
    <section className="th-hero" aria-labelledby="th-title">
      <style>{CSS}</style>
      <div className="th-bg"><RedwoodTrail className="th-scene" safeArea={{ x: 3, y: 22, w: 40, h: 56 }} {...scene} /></div>
      <div className="th-veil" aria-hidden="true" />

      <header className="th-nav">
        <a className="th-brand" href="#">
          <svg width="44" height="26" viewBox="0 0 44 26" fill="currentColor" aria-hidden="true"><path d="M0 26 11 4l6 11 6-11 8 14 4-6 9 14H34l-3-5-3 5h-8l3-6-5-9-5 9 3 6Z" /></svg>
          {brand}
        </a>
        <nav aria-label="Main">
          <ul className="th-links">
            {links.map((l) => (
              <li key={l.label}><a href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</a></li>
            ))}
          </ul>
        </nav>
        <a className="th-ghost" href={action.href}>{action.label}<Arrow /></a>
      </header>

      <div className="th-main">
        <div className="th-copy">
          {eyebrow.length > 0 && (
            <ul className="th-eyebrow" aria-label="What you can do">
              <li aria-hidden="true" style={{ display: "contents" }}><svg width="18" height="20" viewBox="0 0 18 20" fill="currentColor"><path d="M9 0 3 8h3l-4 5h4l-4 5h6v2h2v-2h6l-4-5h4l-4-5h3Z" /></svg></li>
              {eyebrow.map((w) => <li key={w}>{w}</li>)}
            </ul>
          )}
          <h1 className="th-title" id="th-title"><span>{titleLead}</span><em>{titleAccent}</em></h1>
          <p className="th-lede">{lede}</p>
          <div className="th-actions">
            <a className="th-cta" href={cta.href}>{cta.label}<Arrow /></a>
            {story && (
              <a className="th-story" href={story.href}>
                <span className="th-play"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg></span>
                {story.label}
              </a>
            )}
          </div>
        </div>
      </div>

      {slides && (
        <div className="th-foot">
          <p className="th-count" aria-label={`Slide ${slides.current} of ${slides.total}`}>
            <span aria-hidden="true">{pad(slides.current)}</span>
            <span className="th-bar" aria-hidden="true"><i style={{ width: `${(slides.current / slides.total) * 100}%` }} /></span>
            <span aria-hidden="true">{pad(slides.total)}</span>
          </p>
          <div className="th-arrows">
            <a className="th-arrow" href={slides.prev} aria-label="Previous slide"><Arrow flip /></a>
            <a className="th-arrow" href={slides.next} aria-label="Next slide"><Arrow /></a>
          </div>
        </div>
      )}
    </section>
  );
}
