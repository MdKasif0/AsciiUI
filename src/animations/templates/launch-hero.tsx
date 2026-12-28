import RocketLaunch, { type RocketLaunchProps } from "../pieces/rocket-launch";
// AsciiUI · Launch hero · https://asciiui.site/templates/launch-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section for a product launch: a logo, links and a gold button, then an eyebrow, a headline, a pitch, two
// actions and a row of three stats on the left, and three feature cards on the right, over the Rocket launch scene.
// Plain CSS in a <style> tag (every class starts with "ln-"), so it needs no CSS framework. Change the words, numbers
// and links with props; the colours are CSS variables on .ln-hero.

type Link = { label: string; href: string };
type Stat = { value: string; label: string };
type Feature = { title: string; text: string };

export type LaunchHeroProps = {
  brand?: string;
  /** Navigation links; the one whose label matches current is shown as the current page. */
  links?: Link[];
  current?: string;
  /** The gold button at the right of the navigation. */
  action?: Link;
  eyebrow?: string;
  /** The headline; the part after the line break is shown in gold. */
  title?: [string, string];
  lede?: string;
  cta?: Link;
  secondary?: Link | null;
  /** Your own numbers, three reads best. Leave empty to hide the row. */
  stats?: Stat[];
  /** The cards on the right, three reads best. */
  features?: Feature[];
  /** Props for the scene behind: thrust, smoke, sky colour. */
  scene?: Partial<RocketLaunchProps>;
};

const CSS = `
.ln-hero{--ln-sky:#08200F;--ln-ink:#F2F0E4;--ln-ink-2:rgba(242,240,228,.7);--ln-gold:#E8C35A;--ln-card:rgba(8,32,15,.6);--ln-serif:ui-serif,"Iowan Old Style","Palatino Linotype",Georgia,serif;--ln-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,980px);display:flex;flex-direction:column;background:var(--ln-sky);color:var(--ln-ink);font-family:var(--ln-sans)}
.ln-hero>*{position:relative;z-index:1}
.ln-bg{position:absolute;inset:0;z-index:auto}.ln-scene{height:100%}
.ln-bg button[aria-label$=" animation"]{z-index:2!important;background:rgba(8,32,15,.7)!important;color:#fff!important;border:1px solid rgba(232,195,90,.3)!important;border-radius:999px!important;padding:5px 12px!important}
.ln-veil{position:absolute;inset:0;z-index:auto;pointer-events:none;background:radial-gradient(ellipse 42% 58% at 17% 54%,rgba(8,32,15,.82),rgba(8,32,15,0) 92%),linear-gradient(180deg,rgba(8,32,15,.6),rgba(8,32,15,0) 14%)}
.ln-nav{display:flex;align-items:center;gap:24px;width:100%;max-width:1440px;margin:0 auto;padding:22px clamp(20px,4vw,64px) 0;box-sizing:border-box}
.ln-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-size:22px;font-weight:700;text-decoration:none}
.ln-brand svg{color:var(--ln-gold)}
.ln-nav>nav{flex:1;display:flex;justify-content:center}
.ln-links{display:flex;gap:4px;margin:0;padding:4px;list-style:none;border-radius:999px;background:rgba(242,240,228,.06);box-shadow:inset 0 0 0 1px rgba(242,240,228,.12)}
.ln-links a{display:inline-flex;align-items:center;height:38px;padding:0 18px;border-radius:999px;color:var(--ln-ink-2);font-size:15px;font-weight:500;text-decoration:none;transition:background-color .15s,color .15s}
.ln-links a:hover{color:#fff;background:rgba(242,240,228,.08)}
.ln-links a[aria-current=page]{color:#14200A;background:var(--ln-gold)}
.ln-btn{display:inline-flex;align-items:center;gap:10px;height:48px;padding:0 24px;border-radius:999px;background:var(--ln-gold);color:#1A1606;font-size:16px;font-weight:700;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s}
.ln-btn:hover{transform:translateY(-1px);background:#F4D47A}
.ln-btn svg{transition:transform .15s}.ln-btn:hover svg{transform:translate(2px,-2px)}
.ln-ghost{display:inline-flex;align-items:center;height:48px;padding:0 24px;border-radius:999px;border:1.5px solid rgba(242,240,228,.36);color:inherit;font-size:16px;font-weight:600;text-decoration:none;transition:background-color .15s}
.ln-ghost:hover{background:rgba(242,240,228,.08)}
.ln-main{pointer-events:none}.ln-main>*{pointer-events:auto}
.ln-main{flex:1;display:grid;grid-template-columns:minmax(0,560px) 1fr minmax(0,290px);align-items:center;gap:32px;width:100%;max-width:1440px;margin:0 auto;padding:40px clamp(20px,4vw,64px) 52px;box-sizing:border-box}
.ln-eyebrow{display:inline-flex;align-items:center;gap:10px;margin:0 0 20px;font-size:14px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:var(--ln-gold)}
.ln-eyebrow::before{content:"";width:28px;height:1.5px;background:currentColor}
.ln-title{margin:0;font-family:var(--ln-serif);font-weight:500;font-size:clamp(44px,5.4vw,84px);line-height:1.02;letter-spacing:-.02em}
.ln-title span{display:block;font-style:italic;color:var(--ln-gold)}
.ln-lede{max-width:26em;margin:22px 0 0;font-size:clamp(16px,1.3vw,19px);line-height:1.55;color:var(--ln-ink-2)}
.ln-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:30px}
.ln-stats{display:flex;flex-wrap:wrap;gap:clamp(20px,3vw,44px);margin:38px 0 0;padding:22px 0 0;list-style:none;border-top:1px solid rgba(242,240,228,.16)}
.ln-stats b{display:block;font-family:var(--ln-serif);font-size:clamp(28px,2.6vw,38px);font-weight:500;color:var(--ln-gold)}
.ln-stats span{font-size:14px;color:var(--ln-ink-2)}
.ln-cards{grid-column:3;display:grid;gap:12px;margin:0;padding:0;list-style:none}
.ln-card{padding:18px 20px;border-radius:18px;background:var(--ln-card);box-shadow:inset 0 0 0 1px rgba(232,195,90,.24);backdrop-filter:blur(10px)}
.ln-card i{display:inline-grid;place-items:center;width:34px;height:34px;margin-bottom:10px;border-radius:50%;background:rgba(232,195,90,.16);color:var(--ln-gold);font-style:normal;font-size:16px}
.ln-card b{display:block;font-size:16px}.ln-card span{display:block;margin-top:4px;font-size:14px;line-height:1.45;color:var(--ln-ink-2)}
.ln-hero a:focus-visible{outline:2px solid var(--ln-gold);outline-offset:3px}
@media (max-width:1000px){.ln-links{display:none}.ln-nav>nav{flex:0}.ln-nav{justify-content:space-between}.ln-main{grid-template-columns:1fr}.ln-cards{grid-column:1;grid-template-columns:repeat(3,1fr)}}
@media (max-width:640px){.ln-veil{background:linear-gradient(180deg,rgba(8,32,15,.55),rgba(8,32,15,.8) 40%)}.ln-nav .ln-btn{display:none}.ln-btn,.ln-ghost{height:44px;padding:0 18px;font-size:15px}.ln-cards{grid-template-columns:1fr}.ln-card:nth-child(n+2){display:none}}
@media (prefers-reduced-motion:reduce){.ln-btn,.ln-btn svg,.ln-ghost,.ln-links a{transition:none}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg>
);
const ICONS = ["✦", "◎", "↗"];

export default function LaunchHero({
  brand = "Acme",
  links = [{ label: "Platform", href: "#platform" }, { label: "Solutions", href: "#solutions" }, { label: "Pricing", href: "#pricing" }, { label: "Company", href: "#company" }],
  current = "Platform",
  action = { label: "Start building", href: "#start" },
  eyebrow = "Ship with confidence",
  title = ["Launch faster", "than ever"],
  lede = "Build, test and release on one platform. Every deploy is previewed, measured and ready to roll back in a click.",
  cta = { label: "Get started", href: "#start" },
  secondary = { label: "Book a demo", href: "#demo" },
  stats = [{ value: "99.99%", label: "Uptime" }, { value: "40 ms", label: "Median response" }, { value: "180+", label: "Regions" }],
  features = [
    { title: "Instant previews", text: "A live link for every change, before it ships." },
    { title: "Built-in metrics", text: "See what each release did to speed and errors." },
    { title: "One-click rollback", text: "Undo a bad deploy in seconds, not hours." },
  ],
  scene,
}: LaunchHeroProps) {
  return (
    <section className="ln-hero" aria-labelledby="ln-title">
      <style>{CSS}</style>
      <div className="ln-bg"><RocketLaunch className="ln-scene" safeArea={{ x: 3, y: 16, w: 40, h: 76 }} {...scene} /></div>
      <div className="ln-veil" aria-hidden="true" />

      <header className="ln-nav">
        <a className="ln-brand" href="#">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2c3 2.5 4.5 6 4.5 10l2.5 3v3h-4l-1 2h-4l-1-2H5v-3l2.5-3C7.5 8 9 4.5 12 2Zm0 6.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z" /></svg>
          {brand}
        </a>
        <nav aria-label="Main">
          <ul className="ln-links">
            {links.map((l) => (
              <li key={l.label}><a href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</a></li>
            ))}
          </ul>
        </nav>
        <a className="ln-btn" href={action.href}>{action.label}</a>
      </header>

      <div className="ln-main">
        <div>
          <p className="ln-eyebrow">{eyebrow}</p>
          <h1 className="ln-title" id="ln-title">{title[0]}<span>{title[1]}</span></h1>
          <p className="ln-lede">{lede}</p>
          <div className="ln-actions">
            <a className="ln-btn" href={cta.href}>{cta.label}<Arrow /></a>
            {secondary && <a className="ln-ghost" href={secondary.href}>{secondary.label}</a>}
          </div>
          {stats.length > 0 && (
            <ul className="ln-stats">
              {stats.map((s) => <li key={s.label}><b>{s.value}</b><span>{s.label}</span></li>)}
            </ul>
          )}
        </div>
        <ul className="ln-cards">
          {features.map((f, n) => (
            <li className="ln-card" key={f.title}><i aria-hidden="true">{ICONS[n % ICONS.length]}</i><b>{f.title}</b><span>{f.text}</span></li>
          ))}
        </ul>
      </div>
    </section>
  );
}
