import BalloonCanopy, { type BalloonCanopyProps } from "../pieces/balloon-canopy";
// AsciiUI · Editor hero · https://asciiui.site/templates/editor-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section for a creative tool: a logo, links and a bright button, then at the bottom a wide centred
// three-word headline, a pitch, two actions and a row of three feature pills, over the Balloon canopy scene. Plain CSS
// in a <style> tag (every class starts with "eh-"), so it needs no CSS framework. Change the words and links with
// props; the colours are CSS variables on .eh-hero.

type Link = { label: string; href: string };

export type EditorHeroProps = {
  brand?: string;
  /** Navigation links; the one whose label matches current is shown as the current page. */
  links?: Link[];
  current?: string;
  /** The bright button at the right of the navigation. */
  action?: Link;
  /** The headline as separate words; the last word is shown in the accent colour. */
  title?: string[];
  lede?: string;
  cta?: Link;
  secondary?: Link | null;
  /** The pills under the actions. Leave empty to hide them. */
  features?: string[];
  /** Props for the scene behind: mist, drift, shade colour. */
  scene?: Partial<BalloonCanopyProps>;
};

const CSS = `
.eh-hero{--eh-shade:#0A140E;--eh-ink:#F4EADA;--eh-ink-2:rgba(244,234,218,.74);--eh-accent:#F0A020;--eh-glass:rgba(10,20,14,.55);--eh-display:ui-sans-serif,"Helvetica Neue",Arial,system-ui,sans-serif;--eh-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,980px);display:flex;flex-direction:column;background:var(--eh-shade);color:var(--eh-ink);font-family:var(--eh-sans)}
.eh-hero>*{position:relative;z-index:1}
.eh-bg{position:absolute;inset:0;z-index:auto}.eh-scene{height:100%}
.eh-bg button[aria-label$=" animation"]{z-index:2!important;background:rgba(10,20,14,.7)!important;color:#fff!important;border:1px solid rgba(255,255,255,.2)!important;border-radius:999px!important;padding:5px 12px!important}
.eh-veil{position:absolute;inset:0;z-index:auto;pointer-events:none;background:linear-gradient(0deg,rgba(10,20,14,.88),rgba(10,20,14,.55) 30%,rgba(10,20,14,0) 52%),linear-gradient(180deg,rgba(10,20,14,.6),rgba(10,20,14,0) 16%)}
.eh-nav{display:flex;align-items:center;gap:24px;width:100%;max-width:1440px;margin:0 auto;padding:22px clamp(20px,4vw,64px) 0;box-sizing:border-box}
.eh-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-family:var(--eh-display);font-size:24px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;text-decoration:none}
.eh-brand i{width:14px;height:18px;border-radius:50% 50% 45% 45%/60% 60% 40% 40%;background:repeating-linear-gradient(90deg,var(--eh-accent) 0 3px,var(--eh-ink) 3px 6px)}
.eh-nav>nav{flex:1;display:flex;justify-content:center}
.eh-links{display:flex;gap:4px;margin:0;padding:4px;list-style:none;border-radius:999px;background:var(--eh-glass);box-shadow:inset 0 0 0 1px rgba(244,234,218,.14);backdrop-filter:blur(10px)}
.eh-links a{display:inline-flex;align-items:center;height:38px;padding:0 18px;border-radius:999px;color:var(--eh-ink-2);font-size:15px;font-weight:500;text-decoration:none;transition:background-color .15s,color .15s}
.eh-links a:hover{color:#fff;background:rgba(244,234,218,.08)}
.eh-links a[aria-current=page]{color:#1A1206;background:var(--eh-ink)}
.eh-btn{display:inline-flex;align-items:center;gap:10px;height:48px;padding:0 24px;border-radius:999px;background:var(--eh-accent);color:#1A1206;font-size:16px;font-weight:700;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s}
.eh-btn:hover{transform:translateY(-1px);background:#FFB840}
.eh-btn svg{transition:transform .15s}.eh-btn:hover svg{transform:translateX(3px)}
.eh-ghost{display:inline-flex;align-items:center;gap:10px;height:48px;padding:0 24px;border-radius:999px;background:var(--eh-glass);box-shadow:inset 0 0 0 1.5px rgba(244,234,218,.4);color:inherit;font-size:16px;font-weight:600;text-decoration:none;backdrop-filter:blur(8px);transition:background-color .15s}
.eh-ghost:hover{background:rgba(244,234,218,.12)}
.eh-main{pointer-events:none}.eh-main>*{pointer-events:auto}
.eh-main{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;width:100%;max-width:1440px;margin:0 auto;padding:40px clamp(20px,4vw,64px) clamp(32px,5vh,56px);box-sizing:border-box;text-align:center}
.eh-title{display:flex;flex-wrap:wrap;justify-content:center;gap:0 .32em;margin:0;font-family:var(--eh-display);font-weight:800;font-size:clamp(48px,8vw,132px);line-height:.92;letter-spacing:-.03em;text-transform:uppercase}
.eh-title span:last-child{color:var(--eh-accent)}
.eh-lede{max-width:34em;margin:20px 0 0;font-size:clamp(16px,1.3vw,19px);line-height:1.55;color:var(--eh-ink-2)}
.eh-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin-top:28px}
.eh-pills{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin:28px 0 0;padding:0;list-style:none}
.eh-pills li{display:inline-flex;align-items:center;gap:8px;height:36px;padding:0 16px;border-radius:999px;background:var(--eh-glass);box-shadow:inset 0 0 0 1px rgba(244,234,218,.2);font-size:14px;font-weight:500;backdrop-filter:blur(8px)}
.eh-pills li::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--eh-accent)}
.eh-hero a:focus-visible{outline:2px solid var(--eh-accent);outline-offset:3px}
@media (max-width:1000px){.eh-links{display:none}.eh-nav>nav{flex:0}.eh-nav{justify-content:space-between}}
@media (max-width:640px){.eh-veil{background:linear-gradient(0deg,rgba(10,20,14,.92),rgba(10,20,14,.6) 50%,rgba(10,20,14,.1))}.eh-nav .eh-btn{display:none}.eh-btn,.eh-ghost{height:44px;padding:0 18px;font-size:15px}.eh-title{font-size:clamp(40px,12vw,56px)}}
@media (prefers-reduced-motion:reduce){.eh-btn,.eh-btn svg,.eh-ghost,.eh-links a{transition:none}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

export default function EditorHero({
  brand = "Acme",
  links = [{ label: "Features", href: "#features" }, { label: "Templates", href: "#templates" }, { label: "Pricing", href: "#pricing" }, { label: "Learn", href: "#learn" }],
  current = "Features",
  action = { label: "Try it free", href: "#try" },
  title = ["Think", "Edit", "Create"],
  lede = "The video editor that keeps up with your ideas. Cut, grade and caption in one calm workspace, right in the browser.",
  cta = { label: "Start editing", href: "#start" },
  secondary = { label: "See it in action", href: "#demo" },
  features = ["Smart cuts", "One-click colour", "Auto captions"],
  scene,
}: EditorHeroProps) {
  return (
    <section className="eh-hero" aria-labelledby="eh-title">
      <style>{CSS}</style>
      <div className="eh-bg"><BalloonCanopy className="eh-scene" safeArea={{ x: 10, y: 62, w: 80, h: 34 }} {...scene} /></div>
      <div className="eh-veil" aria-hidden="true" />

      <header className="eh-nav">
        <a className="eh-brand" href="#"><i aria-hidden="true" />{brand}</a>
        <nav aria-label="Main">
          <ul className="eh-links">
            {links.map((l) => (
              <li key={l.label}><a href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</a></li>
            ))}
          </ul>
        </nav>
        <a className="eh-btn" href={action.href}>{action.label}</a>
      </header>

      <div className="eh-main">
        <h1 className="eh-title" id="eh-title">{title.map((word) => <span key={word}>{word}</span>)}</h1>
        <p className="eh-lede">{lede}</p>
        <div className="eh-actions">
          <a className="eh-btn" href={cta.href}>{cta.label}<Arrow /></a>
          {secondary && <a className="eh-ghost" href={secondary.href}>{secondary.label}</a>}
        </div>
        {features.length > 0 && <ul className="eh-pills">{features.map((f) => <li key={f}>{f}</li>)}</ul>}
      </div>
    </section>
  );
}
