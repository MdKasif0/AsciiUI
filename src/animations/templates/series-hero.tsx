import TunaWave, { type TunaWaveProps } from "../pieces/tuna-wave";
// AsciiUI · Series hero · https://asciiui.site/templates/series-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section for a studio, a lab or an editorial series: a logo, links and a join button, an eyebrow, a huge
// two-line headline, a pitch, two actions and a small issue line, over the Tuna wave print. Plain CSS in a <style> tag
// (every class starts with "sr-"), so it needs no CSS framework. Change the words and links with props; the colours
// are CSS variables on .sr-hero.

type Link = { label: string; href: string };

export type SeriesHeroProps = {
  brand?: string;
  /** Navigation links; the one whose label matches current is shown as the current page. */
  links?: Link[];
  current?: string;
  /** The button at the right of the navigation. */
  action?: Link;
  eyebrow?: string;
  /** The headline, one string per line; the second line is shown in the accent colour. */
  title?: string[];
  lede?: string;
  cta?: Link;
  secondary?: Link | null;
  /** A small line under the actions, such as an issue number. Leave empty to hide it. */
  note?: string;
  /** Props for the scene behind: current, foam, paper colour. */
  scene?: Partial<TunaWaveProps>;
};

const CSS = `
.sr-hero{--sr-paper:#F1E8D8;--sr-ink:#1E3452;--sr-ink-2:#4E5E72;--sr-accent:#E0561A;--sr-display:"Arial Black","Helvetica Neue",Impact,ui-sans-serif,system-ui,sans-serif;--sr-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,980px);display:flex;flex-direction:column;background:var(--sr-paper);color:var(--sr-ink);font-family:var(--sr-sans)}
.sr-hero>*{position:relative;z-index:1}
.sr-bg{position:absolute;inset:0;z-index:auto}.sr-scene{height:100%}
.sr-bg button[aria-label$=" animation"]{z-index:2!important;background:rgba(241,232,216,.85)!important;color:var(--sr-ink)!important;border:1px solid rgba(30,52,82,.2)!important;border-radius:999px!important;padding:5px 12px!important}
.sr-veil{position:absolute;inset:0;z-index:auto;pointer-events:none;background:radial-gradient(ellipse 46% 64% at 18% 56%,rgba(241,232,216,.86),rgba(241,232,216,0) 92%)}
.sr-nav{display:flex;align-items:center;gap:24px;width:100%;max-width:1440px;margin:0 auto;padding:22px clamp(20px,4vw,64px) 0;box-sizing:border-box}
.sr-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-family:var(--sr-display);font-size:22px;letter-spacing:.02em;text-transform:uppercase;text-decoration:none}
.sr-brand i{width:22px;height:22px;border-radius:50%;background:var(--sr-accent)}
.sr-nav>nav{flex:1;display:flex;justify-content:center}
.sr-links{display:flex;gap:28px;margin:0;padding:0;list-style:none}
.sr-links a{display:inline-flex;align-items:center;height:40px;color:var(--sr-ink-2);font-size:15px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;text-decoration:none;transition:color .15s}
.sr-links a:hover{color:var(--sr-ink)}
.sr-links a[aria-current=page]{color:var(--sr-ink);box-shadow:inset 0 -2px 0 var(--sr-accent)}
.sr-btn{display:inline-flex;align-items:center;gap:10px;height:48px;padding:0 24px;background:var(--sr-ink);color:var(--sr-paper);font-size:15px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;text-decoration:none;white-space:nowrap;transition:background-color .15s}
.sr-btn:hover{background:#2E4E78}
.sr-btn.sr-hot{background:var(--sr-accent);color:#fff}.sr-btn.sr-hot:hover{background:#C44410}
.sr-btn svg{transition:transform .15s}.sr-btn:hover svg{transform:translateX(3px)}
.sr-ghost{display:inline-flex;align-items:center;height:48px;padding:0 22px;border:2px solid var(--sr-ink);color:inherit;font-size:15px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;text-decoration:none;transition:background-color .15s}
.sr-ghost:hover{background:rgba(30,52,82,.08)}
.sr-main{pointer-events:none}.sr-main>*{pointer-events:auto}
.sr-main{flex:1;display:flex;align-items:center;width:100%;max-width:1440px;margin:0 auto;padding:32px clamp(20px,4vw,64px) 48px;box-sizing:border-box}
.sr-copy{max-width:640px}
.sr-eyebrow{margin:0 0 18px;font-size:14px;font-weight:700;letter-spacing:.24em;text-transform:uppercase;color:var(--sr-accent)}
.sr-title{margin:0;font-family:var(--sr-display);font-weight:900;font-size:clamp(52px,7.6vw,128px);line-height:.86;letter-spacing:-.03em;text-transform:uppercase}
.sr-title span{display:block}.sr-title span:nth-child(2){color:var(--sr-accent)}
.sr-lede{max-width:25em;margin:26px 0 0;font-size:clamp(16px,1.3vw,19px);line-height:1.55;color:var(--sr-ink-2)}
.sr-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:30px}
.sr-note{margin:26px 0 0;font-size:13px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:var(--sr-ink-2)}
.sr-hero a:focus-visible{outline:2px solid var(--sr-accent);outline-offset:3px}
@media (max-width:1000px){.sr-links{display:none}.sr-nav>nav{flex:0}.sr-nav{justify-content:space-between}}
@media (max-width:640px){.sr-veil{background:linear-gradient(180deg,rgba(241,232,216,.3),rgba(241,232,216,.76) 32%,rgba(241,232,216,.66))}.sr-nav .sr-btn{display:none}.sr-btn,.sr-ghost{height:44px;padding:0 16px;font-size:13px}.sr-title{font-size:clamp(46px,15vw,66px)}}
@media (prefers-reduced-motion:reduce){.sr-btn,.sr-btn svg,.sr-ghost,.sr-links a{transition:none}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

export default function SeriesHero({
  brand = "Acme Labs",
  links = [{ label: "Research", href: "#research" }, { label: "Projects", href: "#projects" }, { label: "Journal", href: "#journal" }, { label: "About", href: "#about" }],
  current = "Research",
  action = { label: "Join the lab", href: "#join" },
  eyebrow = "A field guide to collective minds",
  title = ["Swarm", "mentality"],
  lede = "How fish schools, bird flocks and teams of people move as one, and what designers can learn from them.",
  cta = { label: "Read the series", href: "#series" },
  secondary = { label: "Subscribe", href: "#subscribe" },
  note = "Issue 01 · Out now",
  scene,
}: SeriesHeroProps) {
  return (
    <section className="sr-hero" aria-labelledby="sr-title">
      <style>{CSS}</style>
      <div className="sr-bg"><TunaWave className="sr-scene" safeArea={{ x: 3, y: 14, w: 42, h: 78 }} {...scene} /></div>
      <div className="sr-veil" aria-hidden="true" />

      <header className="sr-nav">
        <a className="sr-brand" href="#"><i aria-hidden="true" />{brand}</a>
        <nav aria-label="Main">
          <ul className="sr-links">
            {links.map((l) => (
              <li key={l.label}><a href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</a></li>
            ))}
          </ul>
        </nav>
        <a className="sr-btn" href={action.href}>{action.label}</a>
      </header>

      <div className="sr-main">
        <div className="sr-copy">
          <p className="sr-eyebrow">{eyebrow}</p>
          <h1 className="sr-title" id="sr-title">{title.map((line) => <span key={line}>{line}</span>)}</h1>
          <p className="sr-lede">{lede}</p>
          <div className="sr-actions">
            <a className="sr-btn sr-hot" href={cta.href}>{cta.label}<Arrow /></a>
            {secondary && <a className="sr-ghost" href={secondary.href}>{secondary.label}</a>}
          </div>
          {note && <p className="sr-note">{note}</p>}
        </div>
      </div>
    </section>
  );
}
