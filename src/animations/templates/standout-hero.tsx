import TentacleField, { type TentacleFieldProps } from "../pieces/tentacle-field";
// AsciiUI · Standout hero · https://asciiui.site/templates/standout-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section for a creative studio or portfolio: a pill logo, spaced capital links, social links, a huge
// brush-script headline with painted accent strokes, a pitch and a button, over the Tentacle field scene at a misty
// golden dawn. Plain CSS in a <style> tag (every class starts with "so-"), so it needs no CSS framework. Change the
// words and links with props; the colours are CSS variables on .so-hero.

type Link = { label: string; href: string };

export type StandoutHeroProps = {
  brand?: string;
  /** Navigation links, shown in spaced capitals. */
  links?: Link[];
  /** Social links at the right, drawn as small generic icons in this order: one, two, three. Empty hides them. */
  social?: Link[];
  /** The headline, drawn in the script face with painted strokes. */
  title?: string;
  lede?: string;
  cta?: Link;
  /** Props for the scene behind: sway, mist, sky colour. */
  scene?: Partial<TentacleFieldProps>;
};

const CSS = `
.so-hero{--so-dark:#1E2422;--so-ink:#FBF4E6;--so-ink-2:rgba(251,244,230,.82);--so-accent:#F28A2E;--so-cream:#F6E9CF;--so-script:"Brush Script MT","Segoe Script","Snell Roundhand","Apple Chancery",cursive;--so-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,980px);display:flex;flex-direction:column;background:var(--so-dark);color:var(--so-ink);font-family:var(--so-sans)}
.so-hero>*{position:relative;z-index:1}
.so-bg{position:absolute;inset:0;z-index:auto}.so-scene{height:100%}
.so-bg button[aria-label$=" animation"]{z-index:2!important;background:rgba(30,36,34,.7)!important;color:#fff!important;border:1px solid rgba(251,244,230,.3)!important;border-radius:999px!important;padding:5px 12px!important}
.so-veil{position:absolute;inset:0;z-index:auto;pointer-events:none;background:radial-gradient(ellipse 50% 60% at 24% 48%,rgba(24,28,26,.82),rgba(24,28,26,.4) 60%,rgba(24,28,26,0) 96%),linear-gradient(180deg,rgba(24,28,26,.6),rgba(24,28,26,0) 16%)}
.so-nav{display:flex;align-items:center;gap:24px;width:100%;max-width:1440px;margin:0 auto;padding:24px clamp(20px,4vw,64px) 0;box-sizing:border-box}
.so-brand{display:inline-flex;align-items:center;height:42px;padding:0 20px;border-radius:999px;border:1.5px solid var(--so-ink);color:inherit;font-size:15px;font-weight:800;letter-spacing:.14em;text-decoration:none;transition:background-color .15s,color .15s}
.so-brand:hover{background:var(--so-ink);color:var(--so-dark)}
.so-nav>nav{flex:1;display:flex;justify-content:center}
.so-links{display:flex;gap:clamp(20px,3.4vw,52px);margin:0;padding:0;list-style:none}
.so-links a{color:var(--so-ink);font-size:13px;font-weight:600;letter-spacing:.3em;text-decoration:none;text-transform:uppercase;padding:6px 0;border-bottom:1px solid transparent;transition:border-color .15s}
.so-links a:hover{border-color:currentColor}
.so-social{display:flex;gap:6px;margin:0;padding:0;list-style:none}
.so-social a{display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:999px;color:inherit;transition:background-color .15s}
.so-social a:hover{background:rgba(251,244,230,.12)}
.so-main{pointer-events:none}.so-main>*{pointer-events:auto}
.so-main{flex:1;display:flex;align-items:center;width:100%;max-width:1440px;margin:0 auto;padding:24px clamp(20px,4vw,64px) 56px;box-sizing:border-box}
.so-copy{max-width:680px}
.so-title{position:relative;width:fit-content;margin:0;padding:0 .2em .18em 0;font-family:var(--so-script);font-weight:400;font-size:clamp(84px,12vw,196px);line-height:.9;letter-spacing:-.01em;text-shadow:0 2px 30px rgba(20,24,22,.5)}
.so-title svg{position:absolute;pointer-events:none;color:var(--so-accent)}
.so-title .so-under{left:4%;bottom:-.02em;width:92%;height:.2em}
.so-title .so-flick{right:-.1em;top:.02em;width:.42em;height:.42em}
.so-lede{max-width:25em;margin:22px 0 0;font-size:clamp(16px,1.35vw,20px);line-height:1.6;color:var(--so-ink-2)}
.so-btn{display:inline-flex;align-items:center;gap:12px;height:54px;margin-top:32px;padding:0 30px;border-radius:999px;background:var(--so-cream);color:#1E2422;font-size:14px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;text-decoration:none;transition:transform .15s,background-color .15s}
.so-btn:hover{transform:translateY(-1px);background:#fff}
.so-btn svg{transition:transform .15s}.so-btn:hover svg{transform:translateX(3px)}
.so-hero a:focus-visible{outline:2px solid var(--so-accent);outline-offset:3px}
@media (max-width:1000px){.so-links{display:none}.so-nav>nav{flex:1}}
@media (max-width:640px){.so-veil{background:linear-gradient(180deg,rgba(24,28,26,.4),rgba(24,28,26,.7) 34%,rgba(24,28,26,.6))}.so-social{display:none}.so-btn{height:48px;padding:0 22px}.so-title{font-size:clamp(76px,24vw,110px)}}
@media (prefers-reduced-motion:reduce){.so-btn,.so-btn svg,.so-links a,.so-brand,.so-social a{transition:none}}
`;

/** Three generic outline icons: a camera, a play button and a speech bubble. */
const ICONS = [
  <svg key="a" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r=".6" fill="currentColor" /></svg>,
  <svg key="b" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="4" /><path d="m10 9 5 3-5 3Z" fill="currentColor" /></svg>,
  <svg key="c" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12Z" /></svg>,
];

export default function StandoutHero({
  brand = "ACME",
  links = [{ label: "About", href: "#about" }, { label: "Work", href: "#work" }, { label: "Store", href: "#store" }, { label: "Contact", href: "#contact" }],
  social = [{ label: "Photos", href: "#photos" }, { label: "Videos", href: "#videos" }, { label: "Chat", href: "#chat" }],
  title = "stand out",
  lede = "In a sea of ordinary, make sure your website is set apart from the competition.",
  cta = { label: "Explore work", href: "#work" },
  scene,
}: StandoutHeroProps) {
  return (
    <section className="so-hero" aria-labelledby="so-title">
      <style>{CSS}</style>
      <div className="so-bg"><TentacleField className="so-scene" {...scene} /></div>
      <div className="so-veil" aria-hidden="true" />

      <header className="so-nav">
        <a className="so-brand" href="#">{brand}</a>
        <nav aria-label="Main">
          <ul className="so-links">
            {links.map((l) => <li key={l.label}><a href={l.href}>{l.label}</a></li>)}
          </ul>
        </nav>
        {social.length > 0 && (
          <ul className="so-social">
            {social.map((l, i) => <li key={l.label}><a href={l.href} aria-label={l.label}>{ICONS[i % ICONS.length]}</a></li>)}
          </ul>
        )}
      </header>

      <div className="so-main">
        <div className="so-copy">
          <h1 className="so-title" id="so-title">
            {title}
            <svg className="so-under" viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true"><path d="M6 26C90 14 210 10 394 18M40 34c90-8 180-10 300-6" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" /></svg>
            <svg className="so-flick" viewBox="0 0 40 40" aria-hidden="true"><path d="M8 32 20 6M22 34 34 14" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" /></svg>
          </h1>
          <p className="so-lede">{lede}</p>
          <a className="so-btn" href={cta.href}>
            {cta.label}
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </a>
        </div>
      </div>
    </section>
  );
}
