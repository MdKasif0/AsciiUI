import MarbleArch, { type MarbleArchProps } from "../pieces/marble-arch";
// AsciiUI · Capital hero · https://asciiui.site/templates/capital-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section for an investment firm, a law practice or a private bank: a frosted header, a badge between two
// rules, a serif headline with an underlined bronze line, a lede, two actions and four figures, set inside the arch of
// the Marble arch scene. Plain CSS in a <style> tag (every class starts with "cp-"), so it needs no CSS framework.
// Change the words and links with props; the colours are CSS variables on .cp-hero.

type Link = { label: string; href: string };
type Figure = { value: string; label: string };

export type CapitalHeroProps = {
  brand?: string;
  /** Navigation links; the one whose label matches current is shown in a pill. */
  links?: Link[];
  current?: string;
  login?: Link;
  contact?: Link;
  badge?: string;
  title?: string;
  /** The second line, in bronze italics. */
  accent?: string;
  lede?: string;
  cta?: Link;
  /** The outlined play button; null hides it. */
  secondary?: Link | null;
  /** The figures at the foot, four read best: these are samples, put in your own. Leave empty to hide them. */
  figures?: Figure[];
  /** Props for the scene behind: sun, lamp, stone colour. */
  scene?: Partial<MarbleArchProps>;
};

const CSS = `
.cp-hero{--cp-paper:#FBF3EA;--cp-ink:#2A2019;--cp-ink-2:#6B5B4E;--cp-accent:#7E4E1E;--cp-line:rgba(42,32,25,.26);--cp-serif:"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;--cp-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--cp-u:clamp(9px,min(1vw,1.6svh),22px);
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,1400px);display:flex;flex-direction:column;background:var(--cp-paper);color:var(--cp-ink);font-family:var(--cp-sans);-webkit-font-smoothing:antialiased}
.cp-hero *{box-sizing:border-box}
/* The scene, its veil, the words, then its Pause button: the button stays in reach, and the pointer reaches the scene between the words. */
.cp-hero>*{position:relative;z-index:1}
.cp-bg,.cp-veil{position:absolute;inset:0;z-index:auto}.cp-scene{height:100%}
.cp-bg button[aria-label$=" animation"]{background:rgba(42,32,25,.78)!important;color:#FBF3EA!important;border:1px solid rgba(251,243,234,.4)!important;z-index:2!important;border-radius:999px!important;padding:5px 12px!important}
.cp-veil{pointer-events:none;background:radial-gradient(ellipse 27% 44% at 50% 68%,rgba(252,246,238,.9),rgba(252,246,238,0) 100%),radial-gradient(ellipse 32% 11% at 50% 91.5%,rgba(252,246,238,.9) 46%,rgba(252,246,238,0)),linear-gradient(0deg,rgba(252,246,238,.94),rgba(252,246,238,0) 15%)}
.cp-main{pointer-events:none}.cp-main>*{pointer-events:auto}
.cp-nav{z-index:3;display:flex;align-items:center;width:100%;max-width:calc(var(--cp-u)*100);margin:0 auto;padding:calc(var(--cp-u)*1.5) max(20px,calc(var(--cp-u)*4.6)) 0}
.cp-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-weight:700;text-decoration:none;white-space:nowrap}
.cp-links,.cp-menu ul{margin:0;padding:0;list-style:none}
.cp-links{display:flex;align-items:center}
.cp-links a{display:inline-flex;align-items:center;gap:7px;color:inherit;text-decoration:none;white-space:nowrap;transition:color .15s,background-color .15s}
.cp-btn{display:inline-flex;align-items:center;justify-content:center;gap:11px;height:max(46px,calc(var(--cp-u)*3.8));padding:0 calc(var(--cp-u)*2);border:1px solid transparent;border-radius:999px;font-size:max(15px,calc(var(--cp-u)*1.2));font-weight:600;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s,border-color .15s}
.cp-btn:hover{transform:translateY(-1px)}
.cp-btn svg{flex:none;transition:transform .15s}.cp-btn:hover svg:last-child:not(:first-child){transform:translateX(3px)}
.cp-menu{display:none;position:relative}
.cp-menu summary{display:grid;place-items:center;width:44px;height:44px;border:1px solid var(--cp-line);border-radius:999px;list-style:none;cursor:pointer}
.cp-menu summary::-webkit-details-marker{display:none}
.cp-menu ul{position:absolute;right:0;top:52px;z-index:2;min-width:200px;padding:8px;border:1px solid var(--cp-line);border-radius:16px;background:var(--cp-paper)}
.cp-menu li a{display:block;padding:12px 14px;border-radius:10px;color:inherit;font-size:16px;font-weight:600;text-decoration:none}
.cp-hero :is(a,button,summary,input,select):focus-visible{outline:2px solid var(--cp-accent);outline-offset:3px}
.cp-nav{position:relative;max-width:none;height:max(66px,calc(var(--cp-u)*5.3));padding-block:0;background:rgba(251,243,234,.62);border-bottom:1px solid rgba(255,255,255,.8);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.cp-brand{gap:14px;font-family:var(--cp-serif);font-size:max(20px,calc(var(--cp-u)*1.75));letter-spacing:-.03em}
.cp-nav>nav{flex:1;display:flex;justify-content:center}
.cp-links{gap:calc(var(--cp-u)*1.1)}
.cp-links a{height:max(40px,calc(var(--cp-u)*2.9));padding:0 calc(var(--cp-u)*1.7);border-radius:999px;font-family:var(--cp-serif);font-size:max(15px,calc(var(--cp-u)*1.2));font-weight:600}
.cp-links a:hover{background:rgba(255,255,255,.5)}.cp-links a[aria-current=page]{background:rgba(255,253,249,.94);box-shadow:inset 0 0 0 1px rgba(42,32,25,.1)}
.cp-nav .cp-btn{height:max(42px,calc(var(--cp-u)*2.95));padding:0 calc(var(--cp-u)*1.4);font-size:max(14px,calc(var(--cp-u)*1.08))}.cp-nav .cp-btn+.cp-btn{margin-left:12px}
.cp-line{border-color:rgba(42,32,25,.62);color:inherit;background:rgba(255,253,249,.4)}.cp-line:hover{background:#fff}
.cp-solid{background:#2C2119;color:#FFF9F0}.cp-solid:hover{background:#46362A}
.cp-main{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;width:100%;padding:calc(var(--cp-u)*17) 20px calc(var(--cp-u)*3.6);text-align:center}
.cp-badge{display:flex;align-items:center;gap:calc(var(--cp-u)*1.2);margin:0;font-size:max(14px,calc(var(--cp-u)*1.12));font-weight:600}
.cp-badge::before,.cp-badge::after{content:"";width:calc(var(--cp-u)*2);height:1px;background:rgba(42,32,25,.4)}
.cp-badge span{display:inline-flex;align-items:center;gap:12px;height:max(40px,calc(var(--cp-u)*3));padding:0 calc(var(--cp-u)*1.4);border:1px solid rgba(126,78,30,.36);border-radius:999px;background:rgba(255,252,247,.76)}
.cp-title{margin:calc(var(--cp-u)*1.7) 0 0;font-family:var(--cp-serif);font-weight:500;font-size:calc(var(--cp-u)*5.3);line-height:1.02;letter-spacing:-.035em}
.cp-title em{position:relative;display:block;color:var(--cp-accent)}
.cp-title em svg{position:absolute;right:0;bottom:-.13em;width:29%;height:.13em}
.cp-lede{max-width:35em;margin:calc(var(--cp-u)*2) 0 0;font-size:max(16px,calc(var(--cp-u)*1.22));line-height:1.45;color:var(--cp-ink-2);text-wrap:pretty}
.cp-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:calc(var(--cp-u)*1.4);margin-top:calc(var(--cp-u)*1.8)}
.cp-actions .cp-solid{min-width:calc(var(--cp-u)*14.6)}
.cp-figures{display:flex;flex-wrap:wrap;justify-content:center;margin:calc(var(--cp-u)*3.2) 0 0}
.cp-figures div{display:flex;flex-direction:column;padding:0 calc(var(--cp-u)*2.8)}
.cp-figures div+div{border-left:1px solid var(--cp-line)}
.cp-figures dt{order:1;margin-top:4px;font-size:max(13px,calc(var(--cp-u)*.92));font-weight:500;color:var(--cp-ink-2)}
.cp-figures dd{margin:0;font-family:var(--cp-serif);font-size:max(22px,calc(var(--cp-u)*2));font-weight:600;letter-spacing:-.03em}
@media (max-width:1199px){.cp-lede{max-width:29em}.cp-figures div{padding-inline:14px}}
@media (max-width:1000px){.cp-nav>nav,.cp-nav .cp-line{display:none}.cp-menu{display:block}.cp-main{padding-bottom:50px}.cp-figures div{padding:0 16px}.cp-lede{max-width:27em}}
@media (max-width:640px){.cp-main{justify-content:flex-start;padding-block:26px 46px}.cp-title{margin-top:14px;font-size:clamp(40px,12vw,56px)}.cp-lede{margin-top:auto;padding-top:160px}.cp-actions{gap:10px;margin-top:20px}.cp-actions .cp-btn{min-width:0;padding:0 16px;gap:8px}.cp-figures{display:grid;grid-template-columns:1fr 1fr;gap:16px 0;width:100%;margin-top:26px}.cp-figures div:nth-child(3){border-left:0}.cp-veil{background:linear-gradient(0deg,rgba(252,246,238,.95) 410px,rgba(252,246,238,0) 500px)}}
@media (max-width:400px){.cp-nav .cp-btn{display:none}}
@media (max-width:1000px){.cp-nav,.cp-main{padding-inline:max(20px,3vw)}.cp-nav{gap:10px}.cp-brand{margin-right:auto}.cp-nav .cp-btn+.cp-btn{margin-left:0}}
@media (prefers-reduced-motion:reduce){.cp-hero :is(a,button,svg){transition:none}.cp-btn:hover,.cp-btn:hover svg{transform:none!important}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

const Play = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9.4" /><path d="M10.2 8.5v7l5.6-3.5Z" fill="currentColor" stroke="none" /></svg>
);

/** 24 × 24 line icons. Add your own paths and use them by name. */
const ICONS = {
  temple: "M3 9.5 12 4l9 5.5ZM5.5 10v8M10 10v8M14 10v8M18.5 10v8M3 20.5h18",
};
const Icon = ({ name, size = 22 }: { name: keyof typeof ICONS; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>
);

export default function CapitalHero({
  brand = "Corvane Capital",
  links = [{ label: "Home", href: "#" }, { label: "Portfolio", href: "#portfolio" }, { label: "Perspective", href: "#perspective" }, { label: "About", href: "#about" }],
  current = "Home",
  login = { label: "Investor login", href: "#login" },
  contact = { label: "Get in touch", href: "#contact" },
  badge = "Private investment firm",
  title = "Capital for",
  accent = "what comes next",
  lede = "We invest in ambitious companies when conviction matters most, with patient capital, a steady hand and the freedom to build for the long term.",
  cta = { label: "Our approach", href: "#approach" },
  secondary = { label: "Watch overview", href: "#overview" },
  figures = [{ value: "$2.4B", label: "Assets under management" }, { value: "40+", label: "Portfolio companies" }, { value: "12 yrs", label: "Average partnership" }, { value: "Global", label: "Investment focus" }],
  scene,
}: CapitalHeroProps) {
  return (
    <section className="cp-hero" aria-labelledby="cp-title">
      <style>{CSS}</style>
      <div className="cp-bg"><MarbleArch className="cp-scene" safeArea={{ x: 34, y: 46, w: 32, h: 60 }} {...scene} /></div>
      <div className="cp-veil" aria-hidden="true" />

      <header className="cp-nav">
        <a className="cp-brand" href="#"><Icon name="temple" size={34} />{brand}</a>
        <nav aria-label="Main">
          <ul className="cp-links">
            {links.map((l) => <li key={l.label}><a href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</a></li>)}
          </ul>
        </nav>
        <a className="cp-btn cp-line" href={login.href}>{login.label}</a>
        <a className="cp-btn cp-solid" href={contact.href}>{contact.label}<Arrow /></a>
        <details className="cp-menu">
          <summary aria-label="Menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg></summary>
          <ul>{links.map((l) => <li key={l.label}><a href={l.href}>{l.label}</a></li>)}</ul>
        </details>
      </header>

      <div className="cp-main">
        <p className="cp-badge"><span><Icon name="temple" />{badge}</span></p>
        <h1 className="cp-title" id="cp-title">
          {title}{" "}
          <em>
            {accent}
            <svg viewBox="0 0 160 14" preserveAspectRatio="none" fill="currentColor" aria-hidden="true"><path d="M1 12C40 3 110 1 159 4 110 4 50 7 1 12Z" /></svg>
          </em>
        </h1>
        <p className="cp-lede">{lede}</p>
        <div className="cp-actions">
          <a className="cp-btn cp-solid" href={cta.href}>{cta.label}<Arrow /></a>
          {secondary && <a className="cp-btn cp-line" href={secondary.href}><Play />{secondary.label}</a>}
        </div>
        {figures.length > 0 && <dl className="cp-figures">{figures.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl>}
      </div>
    </section>
  );
}
