import InkCloud, { type InkCloudProps } from "../pieces/ink-cloud";
// AsciiUI · Ink hero · https://asciiui.site/templates/ink-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section for an independent studio: a logo, links and a hello button, an eyebrow, a serif headline, a
// pitch and a call to action on the left, and a black band along the bottom listing services, over the Ink cloud
// engraving. Plain CSS in a <style> tag (every class starts with "ih-"), so it needs no CSS framework. Change the words
// and links with props; the colours are CSS variables on .ih-hero.

type Link = { label: string; href: string };

export type InkHeroProps = {
  brand?: string;
  /** Navigation links; the one whose label matches current is shown as the current page. */
  links?: Link[];
  current?: string;
  /** The button at the right of the navigation. */
  action?: Link;
  eyebrow?: string;
  /** The headline, one string per line; the last line is set in italics. */
  title?: string[];
  lede?: string;
  cta?: Link;
  /** The words in the black band at the bottom. Leave empty to hide it. */
  services?: string[];
  /** The note at the right end of the band. */
  bandNote?: string;
  /** Props for the scene behind: wind, birds, paper colour. */
  scene?: Partial<InkCloudProps>;
};

const CSS = `
.ih-hero{--ih-paper:#F3ECE0;--ih-ink:#1C1A18;--ih-ink-2:#5A5650;--ih-sun:#E0561A;--ih-band:#141210;--ih-serif:ui-serif,"Iowan Old Style","Palatino Linotype",Georgia,serif;--ih-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,980px);display:flex;flex-direction:column;background:var(--ih-paper);color:var(--ih-ink);font-family:var(--ih-sans)}
.ih-hero>*{position:relative;z-index:1}
.ih-bg{position:absolute;inset:0;z-index:auto}.ih-scene{height:100%}
.ih-bg button[aria-label$=" animation"]{z-index:2!important;background:rgba(243,236,224,.9)!important;color:var(--ih-ink)!important;border:1px solid rgba(28,26,24,.2)!important;border-radius:999px!important;padding:5px 12px!important}
.ih-bg button[aria-label$=" animation"]{bottom:auto!important;top:96px!important}
.ih-veil{position:absolute;inset:0;z-index:auto;pointer-events:none;background:radial-gradient(ellipse 44% 54% at 18% 46%,rgba(243,236,224,.88),rgba(243,236,224,0) 92%)}
.ih-nav{display:flex;align-items:center;gap:24px;width:100%;max-width:1440px;margin:0 auto;padding:22px clamp(20px,4vw,64px) 0;box-sizing:border-box}
.ih-brand{display:inline-flex;align-items:baseline;gap:2px;color:inherit;font-family:var(--ih-serif);font-size:28px;font-weight:600;text-decoration:none}
.ih-brand i{width:9px;height:9px;border-radius:50%;background:var(--ih-sun)}
.ih-nav>nav{flex:1;display:flex;justify-content:center}
.ih-links{display:flex;gap:26px;margin:0;padding:0;list-style:none}
.ih-links a{display:inline-flex;align-items:center;height:40px;color:var(--ih-ink-2);font-size:16px;text-decoration:none;transition:color .15s}
.ih-links a:hover{color:var(--ih-ink)}
.ih-links a[aria-current=page]{color:var(--ih-ink);text-decoration:underline;text-underline-offset:6px;text-decoration-thickness:1.5px}
.ih-btn{display:inline-flex;align-items:center;gap:10px;height:46px;padding:0 22px;border-radius:999px;background:var(--ih-ink);color:var(--ih-paper);font-size:16px;font-weight:600;text-decoration:none;white-space:nowrap;transition:background-color .15s}
.ih-btn:hover{background:#3A3632}
.ih-btn svg{transition:transform .15s}.ih-btn:hover svg{transform:translateX(3px)}
.ih-main{pointer-events:none}.ih-main>*{pointer-events:auto}
.ih-main{flex:1;display:flex;align-items:center;width:100%;max-width:1440px;margin:0 auto;padding:32px clamp(20px,4vw,64px) 40px;box-sizing:border-box}
.ih-copy{max-width:600px}
.ih-eyebrow{margin:0 0 18px;font-size:14px;font-weight:600;letter-spacing:.2em;text-transform:uppercase;color:var(--ih-sun)}
.ih-title{margin:0;font-family:var(--ih-serif);font-weight:500;font-size:clamp(44px,5.4vw,84px);line-height:1.02;letter-spacing:-.02em}
.ih-title span{display:block}.ih-title span:last-child{font-style:italic}
.ih-lede{max-width:25em;margin:24px 0 0;font-size:clamp(16px,1.3vw,19px);line-height:1.55;color:var(--ih-ink-2)}
.ih-actions{margin-top:30px}
.ih-band{background:var(--ih-band);color:#EDE6DA}
.ih-band>div{display:flex;align-items:center;justify-content:space-between;gap:24px;width:100%;max-width:1440px;margin:0 auto;padding:22px clamp(20px,4vw,64px);box-sizing:border-box}
.ih-band ul{display:flex;flex-wrap:wrap;gap:10px 32px;margin:0;padding:0;list-style:none;font-family:var(--ih-serif);font-size:clamp(17px,1.5vw,22px)}
.ih-band li::before{content:"✳";margin-right:12px;color:var(--ih-sun);font-family:var(--ih-sans);font-size:.8em}
.ih-band p{margin:0;font-size:14px;color:rgba(237,230,218,.7)}
.ih-hero a:focus-visible{outline:2px solid var(--ih-sun);outline-offset:3px}
@media (max-width:1000px){.ih-links{display:none}.ih-nav>nav{flex:0}.ih-nav{justify-content:space-between}.ih-band p{display:none}}
@media (max-width:640px){.ih-veil{background:linear-gradient(180deg,rgba(243,236,224,.2),rgba(243,236,224,.72) 30%,rgba(243,236,224,.6))}.ih-nav .ih-btn{display:none}.ih-btn{height:44px;padding:0 18px;font-size:15px}.ih-band ul{gap:6px 18px;font-size:15px}}
@media (prefers-reduced-motion:reduce){.ih-btn,.ih-btn svg,.ih-links a{transition:none}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

export default function InkHero({
  brand = "Acme",
  links = [{ label: "Work", href: "#work" }, { label: "Studio", href: "#studio" }, { label: "Process", href: "#process" }, { label: "Shop", href: "#shop" }],
  current = "Work",
  action = { label: "Say hello", href: "#hello" },
  eyebrow = "Independent design studio",
  title = ["We draw ideas", "out of thin air"],
  lede = "Brand identities, illustration and motion with a hand-made edge, for people who would rather stand out than fit in.",
  cta = { label: "See selected work", href: "#work" },
  services = ["Branding", "Illustration", "Motion", "Print"],
  bandNote = "Taking new projects",
  scene,
}: InkHeroProps) {
  return (
    <section className="ih-hero" aria-labelledby="ih-title">
      <style>{CSS}</style>
      <div className="ih-bg"><InkCloud className="ih-scene" safeArea={{ x: 3, y: 16, w: 40, h: 62 }} {...scene} /></div>
      <div className="ih-veil" aria-hidden="true" />

      <header className="ih-nav">
        <a className="ih-brand" href="#">{brand}<i aria-hidden="true" /></a>
        <nav aria-label="Main">
          <ul className="ih-links">
            {links.map((l) => (
              <li key={l.label}><a href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</a></li>
            ))}
          </ul>
        </nav>
        <a className="ih-btn" href={action.href}>{action.label}</a>
      </header>

      <div className="ih-main">
        <div className="ih-copy">
          <p className="ih-eyebrow">{eyebrow}</p>
          <h1 className="ih-title" id="ih-title">{title.map((line) => <span key={line}>{line}</span>)}</h1>
          <p className="ih-lede">{lede}</p>
          <div className="ih-actions"><a className="ih-btn" href={cta.href}>{cta.label}<Arrow /></a></div>
        </div>
      </div>

      {services.length > 0 && (
        <div className="ih-band">
          <div>
            <ul>{services.map((s) => <li key={s}>{s}</li>)}</ul>
            {bandNote && <p>{bandNote}</p>}
          </div>
        </div>
      )}
    </section>
  );
}
