import OrbitEarth, { type OrbitEarthProps } from "../pieces/orbit-earth";
// AsciiUI · Orbit hero · https://asciiui.site/templates/orbit-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section for AI agents, an automation product or an integrations platform: a petal logo, navigation with
// a drop-down menu, a badge with a glowing star, a heavy two-line headline whose last word is red over a brush stroke,
// a lede and two actions, over the Orbit Earth scene. Plain CSS in a <style> tag (every class starts with "ob-"), so
// it needs no CSS framework. Change the words and links with props; the colours are CSS variables on .ob-hero.

type Link = { label: string; href: string };
/** A link with a menu shows it on hover and on keyboard focus. */
type NavLink = Link & { menu?: Link[] };

export type OrbitHeroProps = {
  brand?: string;
  links?: NavLink[];
  login?: Link;
  badge?: string;
  /** The headline in two lines; the red word ends the second. */
  title?: [string, string];
  accent?: string;
  lede?: string;
  /** Also the button at the right of the navigation. */
  cta?: Link;
  /** The outlined play button; null hides it. */
  secondary?: Link | null;
  /** Props for the scene behind: spin, apps, glow colour, night colour. */
  scene?: Partial<OrbitEarthProps>;
};

const CSS = `
.ob-hero{--ob-paper:#050203;--ob-ink:#FFF7F4;--ob-ink-2:#C9C0BE;--ob-accent:#FF5A54;--ob-line:rgba(255,235,232,.28);--ob-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--ob-u:clamp(9px,min(1vw,1.6svh),22px);
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,1400px);display:flex;flex-direction:column;background:var(--ob-paper);color:var(--ob-ink);font-family:var(--ob-sans);-webkit-font-smoothing:antialiased}
.ob-hero *{box-sizing:border-box}
/* The scene, its veil, the words, then its Pause button: the button stays in reach, and the pointer reaches the scene between the words. */
.ob-hero>*{position:relative;z-index:1}
.ob-bg,.ob-veil{position:absolute;inset:0;z-index:auto}.ob-scene{height:100%}
.ob-bg button[aria-label$=" animation"]{background:rgba(18,6,8,.72)!important;color:#FFF7F4!important;border:1px solid rgba(255,235,232,.34)!important;z-index:2!important;border-radius:999px!important;padding:5px 12px!important}
.ob-veil{pointer-events:none;background:radial-gradient(ellipse 44% 34% at 50% 30%,rgba(5,2,3,.6),rgba(5,2,3,0) 98%)}
.ob-main{pointer-events:none}.ob-main>*{pointer-events:auto}
.ob-nav{z-index:3;display:flex;align-items:center;width:100%;max-width:calc(var(--ob-u)*100);margin:0 auto;padding:calc(var(--ob-u)*1.5) max(20px,calc(var(--ob-u)*4.1)) 0}
.ob-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-weight:700;text-decoration:none;white-space:nowrap}
.ob-links,.ob-menu ul{margin:0;padding:0;list-style:none}
.ob-links{display:flex;align-items:center}
.ob-links a{display:inline-flex;align-items:center;gap:7px;color:inherit;text-decoration:none;white-space:nowrap;transition:color .15s,background-color .15s}
.ob-btn{display:inline-flex;align-items:center;justify-content:center;gap:11px;height:max(46px,calc(var(--ob-u)*3.8));padding:0 calc(var(--ob-u)*2);border:1px solid transparent;border-radius:999px;font-size:max(15px,calc(var(--ob-u)*1.2));font-weight:600;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s,border-color .15s}
.ob-btn:hover{transform:translateY(-1px)}
.ob-btn svg{flex:none;transition:transform .15s}.ob-btn:hover svg:last-child:not(:first-child){transform:translateX(3px)}
.ob-menu{display:none;position:relative}
.ob-menu summary{display:grid;place-items:center;width:44px;height:44px;border:1px solid var(--ob-line);border-radius:999px;list-style:none;cursor:pointer}
.ob-menu summary::-webkit-details-marker{display:none}
.ob-menu ul{position:absolute;right:0;top:52px;z-index:2;min-width:200px;padding:8px;border:1px solid var(--ob-line);border-radius:16px;background:var(--ob-paper)}
.ob-menu li a{display:block;padding:12px 14px;border-radius:10px;color:inherit;font-size:16px;font-weight:600;text-decoration:none}
.ob-hero :is(a,button,summary,input,select):focus-visible{outline:2px solid var(--ob-accent);outline-offset:3px}
.ob-links li{position:relative}
.ob-links ul{position:absolute;left:50%;top:calc(100% + 8px);z-index:2;min-width:190px;margin:0;padding:8px;list-style:none;border:1px solid var(--ob-line);border-radius:16px;background:var(--ob-paper);opacity:0;visibility:hidden;transform:translate(-50%,-4px);transition:opacity .15s,transform .15s,visibility .15s}
.ob-links ul::before{content:"";position:absolute;inset:-14px 0 100%}
.ob-links li:hover>ul,.ob-links li:focus-within>ul{opacity:1;visibility:visible;transform:translate(-50%,0);transition:opacity .15s,transform .15s}
.ob-links ul a{display:block;height:auto;padding:11px 14px;border-radius:10px;font-size:15px}
.ob-links li>a svg{transition:transform .15s}.ob-links li:hover>a svg{transform:rotate(180deg)}
.ob-brand{gap:12px;font-size:max(22px,calc(var(--ob-u)*1.8));letter-spacing:-.03em}.ob-brand svg{color:#F03A3E}
.ob-nav>nav{flex:1;display:flex;justify-content:center}
.ob-links{gap:calc(var(--ob-u)*3)}
.ob-links a{height:40px;font-size:max(15px,calc(var(--ob-u)*1.14));color:#DDD5D3}.ob-links a:hover{color:#fff}
.ob-nav .ob-btn{height:max(44px,calc(var(--ob-u)*3.3));padding:0 calc(var(--ob-u)*1.6);font-size:max(15px,calc(var(--ob-u)*1.1))}.ob-nav .ob-btn+.ob-btn{margin-left:calc(var(--ob-u)*1.2)}
.ob-line{border-color:var(--ob-line);color:inherit;background:rgba(20,8,10,.5)}.ob-line:hover{background:rgba(255,235,232,.12);border-color:rgba(255,235,232,.55)}
.ob-red{background:linear-gradient(180deg,#E2303A,#C01826);color:#fff;box-shadow:inset 0 1px 0 rgba(255,190,186,.4),0 0 calc(var(--ob-u)*1.6) rgba(232,40,54,.32)}.ob-red:hover{background:linear-gradient(180deg,#EE4550,#CE2231)}
.ob-main{flex:1;display:flex;flex-direction:column;align-items:center;width:100%;padding:calc(var(--ob-u)*3) 20px calc(var(--ob-u)*28);text-align:center}
.ob-badge{display:inline-flex;align-items:center;gap:12px;height:max(38px,calc(var(--ob-u)*2.8));margin:0;padding:0 calc(var(--ob-u)*1.5);border:1px solid var(--ob-line);border-radius:999px;background:rgba(14,6,8,.7);font-size:max(14.5px,calc(var(--ob-u)*1.12));font-weight:500}
.ob-badge svg{width:1.3em;height:1.3em;color:#FFA24A;filter:drop-shadow(0 0 5px #FF5A1E) drop-shadow(0 0 10px rgba(255,90,30,.8))}
.ob-title{margin:calc(var(--ob-u)*1.5) 0 0;font-weight:700;font-size:calc(var(--ob-u)*7);line-height:.96;letter-spacing:-.036em}
.ob-title>span{display:block;white-space:nowrap}
.ob-title em{position:relative;display:inline-block;font-style:normal;color:var(--ob-accent)}
.ob-title em svg{position:absolute;left:6%;top:88%;width:102%;height:.24em;overflow:visible}
.ob-lede{max-width:40em;margin:calc(var(--ob-u)*1.9) 0 0;font-size:max(17px,calc(var(--ob-u)*1.6));line-height:1.4;color:var(--ob-ink-2);text-wrap:balance}
.ob-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:calc(var(--ob-u)*1.2);margin-top:calc(var(--ob-u)*2)}
.ob-actions .ob-btn{height:max(50px,calc(var(--ob-u)*3.8));padding:0 calc(var(--ob-u)*2.3);font-size:max(16px,calc(var(--ob-u)*1.16))}
@media (max-width:1000px){.ob-nav>nav,.ob-nav .ob-line{display:none}.ob-menu{display:block}}
@media (max-width:640px){.ob-title{font-size:clamp(38px,11.6vw,54px)}.ob-title>span{white-space:normal}.ob-main{padding-bottom:420px}}
/* On very wide screens the section grows taller, so the words stay clear of the scene. */
@media (min-aspect-ratio:2/1) and (min-width:1200px){.ob-hero{min-height:clamp(100svh,50vw,1400px)}}
@media (max-width:1000px){.ob-nav,.ob-main{padding-inline:max(20px,3vw)}.ob-nav{gap:10px}.ob-brand{margin-right:auto}.ob-nav .ob-btn+.ob-btn{margin-left:0}}
@media (prefers-reduced-motion:reduce){.ob-hero :is(a,button,svg){transition:none}.ob-btn:hover,.ob-btn:hover svg{transform:none!important}}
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

export default function OrbitHero({
  brand = "Orbelo",
  links = [
    { label: "Agents", href: "#agents", menu: [{ label: "Sales", href: "#sales" }, { label: "Support", href: "#support" }, { label: "Research", href: "#research" }] },
    { label: "Automation", href: "#automation" },
    { label: "Integrations", href: "#integrations" },
    { label: "Pricing", href: "#pricing" },
    { label: "Docs", href: "#docs" },
  ],
  login = { label: "Sign in", href: "#login" },
  badge = "The next generation of AI agents",
  title = ["Agents that think", "Work that"],
  accent = "ships",
  lede = "Build, automate and scale with intelligent agents that get things done.",
  cta = { label: "Get started", href: "#start" },
  secondary = { label: "Watch demo", href: "#demo" },
  scene,
}: OrbitHeroProps) {
  return (
    <section className="ob-hero" aria-labelledby="ob-title">
      <style>{CSS}</style>
      <div className="ob-bg"><OrbitEarth className="ob-scene" safeArea={{ x: 22, y: 10, w: 56, h: 44 }} {...scene} /></div>
      <div className="ob-veil" aria-hidden="true" />

      <header className="ob-nav">
        <a className="ob-brand" href="#">
          <svg width="36" height="36" viewBox="-18 -18 36 36" fill="currentColor" aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <path key={i} d="M0-6c-4-4-4-9 0-12 4 3 4 8 0 12Z" transform={`rotate(${i * 45})`} />)}</svg>
          {brand}
        </a>
        <nav aria-label="Main">
          <ul className="ob-links">
            {links.map((l) => (
              <li key={l.label}>
                <a href={l.href}>{l.label}{l.menu && <Down />}</a>
                {l.menu && <ul>{l.menu.map((m) => <li key={m.label}><a href={m.href}>{m.label}</a></li>)}</ul>}
              </li>
            ))}
          </ul>
        </nav>
        <a className="ob-btn ob-line" href={login.href}>{login.label}</a>
        <a className="ob-btn ob-red" href={cta.href}>{cta.label}<Arrow /></a>
        <details className="ob-menu">
          <summary aria-label="Menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg></summary>
          <ul>{links.map((l) => <li key={l.label}><a href={l.href}>{l.label}</a></li>)}</ul>
        </details>
      </header>

      <div className="ob-main">
        <p className="ob-badge"><Spark />{badge}</p>
        <h1 className="ob-title" id="ob-title">
          <span>{title[0]} </span>
          <span>{title[1]} <em>{accent}<svg viewBox="0 0 260 28" preserveAspectRatio="none" aria-hidden="true"><path fill="currentColor" d="M1 15C70-3 182-5 259 24 180 5 76 3 2 18c-2 0-3-2-1-3Z" /></svg></em></span>
        </h1>
        <p className="ob-lede">{lede}</p>
        <div className="ob-actions">
          <a className="ob-btn ob-red" href={cta.href}>{cta.label}<Arrow /></a>
          {secondary && <a className="ob-btn ob-line" href={secondary.href}><Play />{secondary.label}</a>}
        </div>
      </div>
    </section>
  );
}
