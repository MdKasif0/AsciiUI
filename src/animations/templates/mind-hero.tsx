import GlassMind, { type GlassMindProps } from "../pieces/glass-mind";
// AsciiUI · Mind hero · https://asciiui.site/templates/mind-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section for an AI lab, a research group or a thoughtful product: a quartered logo, navigation with a
// drop-down menu, a cream badge, a three-line serif headline that ends in bronze italics, a lede, two actions and
// three qualities in soft icon tiles, around the Glass mind scene. Plain CSS in a <style> tag (every class starts with
// "md-"), so it needs no CSS framework. Change the words and links with props; the colours are CSS variables on .md-
// hero.

type Link = { label: string; href: string };
/** A link with a menu shows it on hover and on keyboard focus. */
type NavLink = Link & { menu?: Link[] };
type Quality = { icon: keyof typeof ICONS; title: string; text: string };

export type MindHeroProps = {
  brand?: string;
  links?: NavLink[];
  login?: Link;
  /** The button with the glowing dot. */
  access?: Link;
  badge?: string;
  /** The headline, one string per line; the italic line comes after them. */
  title?: string[];
  accent?: string;
  lede?: string;
  cta?: Link;
  /** The outlined play button; null hides it. */
  secondary?: Link | null;
  /** Three read best. Leave empty to hide them. */
  qualities?: Quality[];
  /** Props for the scene behind: thought, ember colour, air colour. */
  scene?: Partial<GlassMindProps>;
};

const CSS = `
.md-hero{--md-paper:#FCF2EE;--md-ink:#15100E;--md-ink-2:#5E5551;--md-accent:#7A4522;--md-glow:#FF8A2A;--md-line:rgba(21,16,14,.2);--md-serif:"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;--md-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--md-u:clamp(9px,min(1vw,1.6svh),22px);
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,1400px);display:flex;flex-direction:column;background:var(--md-paper);color:var(--md-ink);font-family:var(--md-sans);-webkit-font-smoothing:antialiased}
.md-hero *{box-sizing:border-box}
/* The scene, its veil, the words, then its Pause button: the button stays in reach, and the pointer reaches the scene between the words. */
.md-hero>*{position:relative;z-index:1}
.md-bg,.md-veil{position:absolute;inset:0;z-index:auto}.md-scene{height:100%}
.md-bg button[aria-label$=" animation"]{background:rgba(21,16,14,.78)!important;color:#FCF2EE!important;border:1px solid rgba(252,242,238,.34)!important;z-index:2!important;border-radius:999px!important;padding:5px 12px!important}
.md-veil{pointer-events:none;background:radial-gradient(ellipse 42% 46% at 14% 62%,rgba(252,242,238,.94),rgba(252,242,238,.72) 50%,rgba(252,242,238,0))}
.md-main{pointer-events:none}.md-main>*{pointer-events:auto}
.md-nav{z-index:3;display:flex;align-items:center;width:100%;max-width:calc(var(--md-u)*100);margin:0 auto;padding:calc(var(--md-u)*1.5) max(20px,calc(var(--md-u)*4)) 0}
.md-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-weight:700;text-decoration:none;white-space:nowrap}
.md-links,.md-menu ul{margin:0;padding:0;list-style:none}
.md-links{display:flex;align-items:center}
.md-links a{display:inline-flex;align-items:center;gap:7px;color:inherit;text-decoration:none;white-space:nowrap;transition:color .15s,background-color .15s}
.md-btn{display:inline-flex;align-items:center;justify-content:center;gap:11px;height:max(46px,calc(var(--md-u)*3.8));padding:0 calc(var(--md-u)*2);border:1px solid transparent;border-radius:999px;font-size:max(15px,calc(var(--md-u)*1.2));font-weight:600;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s,border-color .15s}
.md-btn:hover{transform:translateY(-1px)}
.md-btn svg{flex:none;transition:transform .15s}.md-btn:hover svg:last-child:not(:first-child){transform:translateX(3px)}
.md-menu{display:none;position:relative}
.md-menu summary{display:grid;place-items:center;width:44px;height:44px;border:1px solid var(--md-line);border-radius:999px;list-style:none;cursor:pointer}
.md-menu summary::-webkit-details-marker{display:none}
.md-menu ul{position:absolute;right:0;top:52px;z-index:2;min-width:200px;padding:8px;border:1px solid var(--md-line);border-radius:16px;background:var(--md-paper)}
.md-menu li a{display:block;padding:12px 14px;border-radius:10px;color:inherit;font-size:16px;font-weight:600;text-decoration:none}
.md-hero :is(a,button,summary,input,select):focus-visible{outline:2px solid var(--md-accent);outline-offset:3px}
.md-links li{position:relative}
.md-links ul{position:absolute;left:50%;top:calc(100% + 8px);z-index:2;min-width:190px;margin:0;padding:8px;list-style:none;border:1px solid var(--md-line);border-radius:16px;background:var(--md-paper);opacity:0;visibility:hidden;transform:translate(-50%,-4px);transition:opacity .15s,transform .15s,visibility .15s}
.md-links ul::before{content:"";position:absolute;inset:-14px 0 100%}
.md-links li:hover>ul,.md-links li:focus-within>ul{opacity:1;visibility:visible;transform:translate(-50%,0);transition:opacity .15s,transform .15s}
.md-links ul a{display:block;height:auto;padding:11px 14px;border-radius:10px;font-size:15px}
.md-links li>a svg{transition:transform .15s}.md-links li:hover>a svg{transform:rotate(180deg)}
.md-brand{gap:14px;font-family:var(--md-serif);font-size:max(22px,calc(var(--md-u)*2));font-weight:600;letter-spacing:-.02em}
.md-nav>nav{flex:1;display:flex;justify-content:center;margin-left:calc(var(--md-u)*4.4);border-left:1px solid var(--md-line)}
.md-links{gap:calc(var(--md-u)*4)}
.md-links a{height:max(32px,calc(var(--md-u)*2));font-size:max(15px,calc(var(--md-u)*1.2));font-weight:500}.md-links a:hover{color:#B0581C}
.md-nav .md-btn{height:max(44px,calc(var(--md-u)*3.4));padding:0 calc(var(--md-u)*1.6)}.md-nav .md-btn+.md-btn{margin-left:calc(var(--md-u)*1.2)}
.md-line{border-color:rgba(21,16,14,.72);color:inherit;background:rgba(255,250,247,.4)}.md-line:hover{background:#fff}
.md-dark{background:#16100E;color:#FFF6F0}.md-dark:hover{background:#382C27}
.md-dot{width:.82em;height:.82em;border-radius:9px;background:radial-gradient(circle at 36% 32%,#FFD6A0,var(--md-glow) 58%,#E4600E);box-shadow:0 0 12px 2px rgba(255,138,42,.55)}
.md-main{flex:1;display:flex;align-items:flex-end;justify-content:space-between;gap:32px;width:100%;max-width:calc(var(--md-u)*100);margin:0 auto;padding:calc(var(--md-u)*6) max(20px,calc(var(--md-u)*5.1)) calc(var(--md-u)*7.6)}
.md-badge{display:inline-flex;align-items:center;gap:12px;height:max(38px,calc(var(--md-u)*2.8));margin:0;padding:0 calc(var(--md-u)*1.2);border-radius:999px;background:rgba(253,243,231,.94);box-shadow:0 1px 0 #fff inset,0 6px 18px -8px rgba(122,69,34,.4);font-size:max(14px,calc(var(--md-u)*1.08));font-weight:500}
.md-badge svg{color:var(--md-glow)}
.md-title{margin:calc(var(--md-u)*1.9) 0 0;font-family:var(--md-serif);font-weight:500;font-size:calc(var(--md-u)*5.6);line-height:.99;letter-spacing:-.03em}
.md-title span,.md-title em{display:block;white-space:nowrap}
.md-title em{padding-bottom:.12em;background:linear-gradient(96deg,#8E552B,#54290F);-webkit-background-clip:text;background-clip:text;color:transparent}
.md-lede{max-width:23em;margin:calc(var(--md-u)*1.2) 0 0;font-size:max(17px,calc(var(--md-u)*1.44));line-height:1.42;color:var(--md-ink-2);text-wrap:pretty}
.md-actions{display:flex;flex-wrap:wrap;gap:calc(var(--md-u)*1.8);margin-top:calc(var(--md-u)*2.2)}
.md-actions .md-btn{height:max(50px,calc(var(--md-u)*4.2));padding:0 calc(var(--md-u)*2.4);font-size:max(16px,calc(var(--md-u)*1.3))}
.md-qualities{flex:none;margin:0 0 calc(var(--md-u)*4);padding:0;list-style:none}
.md-qualities li{display:flex;align-items:center;gap:calc(var(--md-u)*1.5)}.md-qualities li+li{margin-top:calc(var(--md-u)*2.5)}
.md-qualities i{display:grid;flex:none;place-items:center;width:max(48px,calc(var(--md-u)*4));aspect-ratio:1;border-radius:26%;background:linear-gradient(#FFF9F1,#FBEEDF);box-shadow:0 1px 0 #fff inset,0 10px 22px -12px rgba(122,69,34,.5)}
.md-qualities b{display:block;font-size:max(15px,calc(var(--md-u)*1.2));font-weight:600}
.md-qualities span{display:block;margin-top:5px;font-size:max(13px,calc(var(--md-u)*.98));color:var(--md-ink-2)}
@media (max-width:1000px){.md-nav>nav,.md-nav .md-line{display:none}.md-menu{display:block}.md-qualities{display:none}}
@media (max-width:640px){.md-hero{min-height:max(100svh,900px)}.md-main{align-items:flex-start;padding-block:22px}.md-title{margin-top:14px;font-size:clamp(42px,12.4vw,58px)}.md-actions{gap:10px;margin-top:18px}.md-actions .md-btn{padding:0 15px;gap:8px;font-size:15px}.md-veil{background:linear-gradient(180deg,rgba(252,242,238,.8) 38%,rgba(252,242,238,0) 50%)}}
/* On very wide screens the scene keeps its framing in the middle, and its sides fade into the background. */
@media (min-aspect-ratio:2/1) and (min-height:640px){.md-bg,.md-veil{left:50%;right:auto;width:calc(clamp(640px,100svh,1400px)*1.78);transform:translateX(-50%)}.md-bg div{background:none!important}.md-bg canvas,.md-veil{-webkit-mask-image:linear-gradient(90deg,#0000,#000 18%,#000 82%,#0000);mask-image:linear-gradient(90deg,#0000,#000 18%,#000 82%,#0000)}}
@media (max-width:1000px){.md-nav,.md-main{padding-inline:max(20px,3vw)}.md-nav{gap:10px}.md-brand{margin-right:auto}.md-nav .md-btn+.md-btn{margin-left:0}}
@media (max-width:480px){.md-nav .md-btn{display:none}}
@media (prefers-reduced-motion:reduce){.md-hero :is(a,button,svg){transition:none}.md-btn:hover,.md-btn:hover svg{transform:none!important}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

const Play = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9.4" /><path d="M10.2 8.5v7l5.6-3.5Z" fill="currentColor" stroke="none" /></svg>
);

const Down = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 9 7 7 7-7" /></svg>
);

const Spark = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 1.5c1 6.2 3.8 9.4 10.5 10.5C15.8 13.1 13 16.3 12 22.5 11 16.3 8.2 13.1 1.5 12 8.2 10.9 11 7.7 12 1.5Z" /></svg>
);

/** 24 × 24 line icons. Add your own paths and use them by name. */
const ICONS = {
  layers: "m12 3 9 5-9 5-9-5ZM3 12.5l9 5 9-5M3 17l9 5 9-5",
  bolt: "M13 2 4 14h7l-1 8 9-12h-7Z",
  twinkle: "M10.5 4.5c.8 4.8 2.7 6.7 7.5 7.5-4.8.8-6.7 2.7-7.5 7.5-.8-4.8-2.7-6.7-7.5-7.5 4.8-.8 6.7-2.7 7.5-7.5ZM19 3v4M17 5h4",
};
const Icon = ({ name, size = 22 }: { name: keyof typeof ICONS; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>
);

export default function MindHero({
  brand = "Thoughtmere",
  links = [
    { label: "Platform", href: "#platform", menu: [{ label: "Models", href: "#models" }, { label: "Agents", href: "#agents" }, { label: "Safety", href: "#safety" }] },
    { label: "Research", href: "#research" },
    { label: "Offices", href: "#offices" },
    { label: "Journal", href: "#journal" },
  ],
  login = { label: "Sign in", href: "#login" },
  access = { label: "Get access", href: "#access" },
  badge = "Frontier AI research",
  title = ["AI that", "understands"],
  accent = "before it responds",
  lede = "Thoughtmere learns your context, reasons through complexity and helps move every project forward.",
  cta = { label: "Start your journey", href: "#start" },
  secondary = { label: "Watch demo", href: "#demo" },
  qualities = [
    { icon: "layers", title: "Context aware", text: "Understands your work" },
    { icon: "bolt", title: "Deep reasoning", text: "Solves complex problems" },
    { icon: "twinkle", title: "Action oriented", text: "Turns ideas into progress" },
  ],
  scene,
}: MindHeroProps) {
  return (
    <section className="md-hero" aria-labelledby="md-title">
      <style>{CSS}</style>
      <div className="md-bg"><GlassMind className="md-scene" safeArea={{ x: 2, y: 42, w: 30, h: 46 }} {...scene} /></div>
      <div className="md-veil" aria-hidden="true" />

      <header className="md-nav">
        <a className="md-brand" href="#">
          <svg width="38" height="38" viewBox="0 0 38 38" aria-hidden="true"><path fill="#F9C987" d="M18 1a18 18 0 0 0-17 17h17Z" /><path fill="#F0893A" d="M20 1a18 18 0 0 1 17 17H20Z" /><path fill="#F5B07A" d="M1 20a18 18 0 0 0 17 17V20Z" /><path fill="#EE7424" d="M37 20a18 18 0 0 1-17 17V20Z" /></svg>
          {brand}
        </a>
        <nav aria-label="Main">
          <ul className="md-links">
            {links.map((l) => (
              <li key={l.label}>
                <a href={l.href}>{l.label}{l.menu && <Down />}</a>
                {l.menu && <ul>{l.menu.map((m) => <li key={m.label}><a href={m.href}>{m.label}</a></li>)}</ul>}
              </li>
            ))}
          </ul>
        </nav>
        <a className="md-btn md-line" href={login.href}>{login.label}</a>
        <a className="md-btn md-dark" href={access.href}>{access.label}<i className="md-dot" /></a>
        <details className="md-menu">
          <summary aria-label="Menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg></summary>
          <ul>{links.map((l) => <li key={l.label}><a href={l.href}>{l.label}</a></li>)}</ul>
        </details>
      </header>

      <div className="md-main">
        <div>
          <p className="md-badge"><Spark />{badge}</p>
          <h1 className="md-title" id="md-title">
            {title.map((line) => <span key={line}>{line}{" "}</span>)}
            <em>{accent}</em>
          </h1>
          <p className="md-lede">{lede}</p>
          <div className="md-actions">
            <a className="md-btn md-dark" href={cta.href}>{cta.label}<Arrow /></a>
            {secondary && <a className="md-btn md-line" href={secondary.href}><Play />{secondary.label}</a>}
          </div>
        </div>
        {qualities.length > 0 && (
          <ul className="md-qualities">
            {qualities.map((q) => <li key={q.title}><i><Icon name={q.icon} size={26} /></i><div><b>{q.title}</b><span>{q.text}</span></div></li>)}
          </ul>
        )}
      </div>
    </section>
  );
}
