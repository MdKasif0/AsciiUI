import GlassTorus, { type GlassTorusProps } from "../pieces/glass-torus";
// AsciiUI · Studio hero · https://asciiui.site/templates/studio-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section for a design or 3D tool: a logo, links and a dark button, a release pill, a large headline, a
// pitch and two actions on the left, and three frosted feature cards on the right, over the Glass torus scene.
// Plain CSS in a <style> tag (every class starts with "sh-"), so it needs no CSS framework. Change the words and links
// with props; the colours are CSS variables on .sh-hero.

type Link = { label: string; href: string };
type Feature = { title: string; text: string };

export type StudioHeroProps = {
  brand?: string;
  /** Navigation links; the one whose label matches current is shown as the current page. */
  links?: Link[];
  current?: string;
  /** The dark button at the right of the navigation. */
  action?: Link;
  /** The pill above the headline. Leave out to hide it. */
  badge?: { tag: string; label: string; href: string } | null;
  /** The headline; the part after the line break is shown in the accent colour. */
  title?: [string, string];
  lede?: string;
  cta?: Link;
  secondary?: Link | null;
  /** The cards on the right, three reads best. */
  features?: Feature[];
  /** Props for the scene behind: spin, glow, paper colour. */
  scene?: Partial<GlassTorusProps>;
};

const CSS = `
.sh-hero{--sh-paper:#F6ECE6;--sh-ink:#2A1A14;--sh-ink-2:#6A5248;--sh-accent:#E0621E;--sh-card:rgba(255,250,246,.62);--sh-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,980px);display:flex;flex-direction:column;background:var(--sh-paper);color:var(--sh-ink);font-family:var(--sh-sans)}
.sh-hero>*{position:relative;z-index:1}
.sh-bg{position:absolute;inset:0;z-index:auto}.sh-scene{height:100%}
.sh-bg button[aria-label$=" animation"]{z-index:2!important;background:rgba(255,255,255,.75)!important;color:var(--sh-ink)!important;border:1px solid rgba(42,26,20,.16)!important;border-radius:999px!important;padding:5px 12px!important}
.sh-veil{position:absolute;inset:0;z-index:auto;pointer-events:none;background:radial-gradient(ellipse 42% 56% at 16% 52%,rgba(246,236,230,.85),rgba(246,236,230,0) 90%)}
.sh-main{pointer-events:none}.sh-main>*{pointer-events:auto}
.sh-nav{display:flex;align-items:center;gap:24px;width:100%;max-width:1440px;margin:0 auto;padding:22px clamp(20px,4vw,64px) 0;box-sizing:border-box}
.sh-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-size:22px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;text-decoration:none}
.sh-logo{width:26px;height:26px;border-radius:50%;border:6px solid var(--sh-accent);box-sizing:border-box}
.sh-nav>nav{flex:1;display:flex;justify-content:center}
.sh-links{display:flex;gap:4px;margin:0;padding:4px;list-style:none;border-radius:999px;background:var(--sh-card);box-shadow:inset 0 0 0 1px rgba(255,255,255,.8);backdrop-filter:blur(10px)}
.sh-links a{display:inline-flex;align-items:center;height:38px;padding:0 18px;border-radius:999px;color:var(--sh-ink-2);font-size:15px;font-weight:500;text-decoration:none;transition:background-color .15s,color .15s}
.sh-links a:hover{color:var(--sh-ink);background:rgba(255,255,255,.7)}
.sh-links a[aria-current=page]{color:var(--sh-ink);background:#fff}
.sh-btn{display:inline-flex;align-items:center;gap:10px;height:48px;padding:0 24px;border-radius:999px;background:var(--sh-ink);color:#fff;font-size:16px;font-weight:600;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s}
.sh-btn:hover{transform:translateY(-1px);background:#45302A}
.sh-btn svg{transition:transform .15s}.sh-btn:hover svg{transform:translateX(3px)}
.sh-ghost{display:inline-flex;align-items:center;height:48px;padding:0 24px;border-radius:999px;background:var(--sh-card);box-shadow:inset 0 0 0 1px rgba(42,26,20,.14);color:inherit;font-size:16px;font-weight:600;text-decoration:none;transition:background-color .15s}
.sh-ghost:hover{background:#fff}
.sh-main>div{grid-row:1/3}.sh-main{flex:1;display:grid;grid-template-columns:minmax(0,560px) 1fr;grid-template-rows:1fr auto;align-items:center;gap:32px;width:100%;max-width:1440px;margin:0 auto;padding:40px clamp(20px,4vw,64px) 56px;box-sizing:border-box}
.sh-badge{display:inline-flex;align-items:center;gap:10px;height:36px;padding:0 14px 0 4px;margin-bottom:24px;border-radius:999px;background:var(--sh-card);box-shadow:inset 0 0 0 1px rgba(42,26,20,.12);color:inherit;font-size:14px;font-weight:500;text-decoration:none}
.sh-badge b{display:inline-flex;align-items:center;height:28px;padding:0 10px;border-radius:999px;background:var(--sh-accent);color:#fff;font-size:12px;font-weight:700}
.sh-title{margin:0;font-weight:700;font-size:clamp(44px,5.4vw,84px);line-height:1;letter-spacing:-.04em}
.sh-title span{display:block;color:var(--sh-accent)}
.sh-lede{max-width:26em;margin:22px 0 0;font-size:clamp(16px,1.3vw,19px);line-height:1.55;color:var(--sh-ink-2)}
.sh-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:32px}
.sh-cards{grid-column:2;grid-row:2;display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:0;padding:0;list-style:none}
.sh-card{display:grid;grid-template-columns:auto 1fr;align-content:start;gap:4px 12px;padding:16px;border-radius:18px;background:var(--sh-card);box-shadow:inset 0 0 0 1px rgba(255,255,255,.85);backdrop-filter:blur(12px)}
.sh-card i{grid-row:span 2;display:inline-grid;place-items:center;width:36px;height:36px;border-radius:10px;background:#fff;color:var(--sh-accent);font-style:normal;font-weight:700;font-size:14px}
.sh-card b{font-size:16px}.sh-card span{font-size:14px;line-height:1.45;color:var(--sh-ink-2)}
.sh-hero a:focus-visible{outline:2px solid var(--sh-ink);outline-offset:3px}
@media (max-width:1000px){.sh-links{display:none}.sh-nav>nav{flex:0}.sh-nav{justify-content:space-between}.sh-main{grid-template-columns:1fr;grid-template-rows:auto;align-content:end}.sh-main>div{grid-row:auto}.sh-cards{grid-column:1;grid-row:auto}}
@media (max-width:640px){.sh-veil{background:linear-gradient(180deg,rgba(246,236,230,.4),rgba(246,236,230,.85) 40%)}.sh-cards{grid-template-columns:1fr}.sh-card:nth-child(n+2){display:none}.sh-nav .sh-btn{display:none}.sh-btn,.sh-ghost{height:44px;padding:0 18px;font-size:15px}}
@media (prefers-reduced-motion:reduce){.sh-btn,.sh-btn svg,.sh-ghost,.sh-links a{transition:none}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

export default function StudioHero({
  brand = "Acme",
  links = [{ label: "Product", href: "#product" }, { label: "Materials", href: "#materials" }, { label: "Pricing", href: "#pricing" }, { label: "Docs", href: "#docs" }],
  current = "Product",
  action = { label: "Get started", href: "#start" },
  badge = { tag: "New", label: "Real-time glass and light", href: "#new" },
  title = ["Shape ideas", "into form"],
  lede = "A 3D studio in your browser. Model, light and render in one place, and share a live scene with a link.",
  cta = { label: "Start for free", href: "#start" },
  secondary = { label: "Watch the demo", href: "#demo" },
  features = [
    { title: "Live render", text: "Every change lands in the frame as you make it." },
    { title: "Material library", text: "Glass, metal and fabric, ready to drop in." },
    { title: "Team review", text: "Comment on the scene itself, not a screenshot." },
  ],
  scene,
}: StudioHeroProps) {
  return (
    <section className="sh-hero" aria-labelledby="sh-title">
      <style>{CSS}</style>
      <div className="sh-bg"><GlassTorus className="sh-scene" safeArea={{ x: 3, y: 18, w: 40, h: 64 }} {...scene} /></div>
      <div className="sh-veil" aria-hidden="true" />

      <header className="sh-nav">
        <a className="sh-brand" href="#"><span className="sh-logo" aria-hidden="true" />{brand}</a>
        <nav aria-label="Main">
          <ul className="sh-links">
            {links.map((l) => (
              <li key={l.label}><a href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</a></li>
            ))}
          </ul>
        </nav>
        <a className="sh-btn" href={action.href}>{action.label}</a>
      </header>

      <div className="sh-main">
        <div>
          {badge && <a className="sh-badge" href={badge.href}><b>{badge.tag}</b>{badge.label}</a>}
          <h1 className="sh-title" id="sh-title">{title[0]}<span>{title[1]}</span></h1>
          <p className="sh-lede">{lede}</p>
          <div className="sh-actions">
            <a className="sh-btn" href={cta.href}>{cta.label}<Arrow /></a>
            {secondary && <a className="sh-ghost" href={secondary.href}>{secondary.label}</a>}
          </div>
        </div>
        <ul className="sh-cards">
          {features.map((f, n) => (
            <li className="sh-card" key={f.title}><i aria-hidden="true">0{n + 1}</i><b>{f.title}</b><span>{f.text}</span></li>
          ))}
        </ul>
      </div>
    </section>
  );
}
