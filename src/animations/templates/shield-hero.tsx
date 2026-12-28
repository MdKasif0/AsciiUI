import ShieldDome, { type ShieldDomeProps } from "../pieces/shield-dome";
// AsciiUI · Shield hero · https://asciiui.site/templates/shield-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section for a security, monitoring or infrastructure product: navigation with drop-down menus, an
// outlined badge, a bold headline whose last word is red over a drawn arc, a lede, two actions and four features, over
// the Shield dome scene. Plain CSS in a <style> tag (every class starts with "sd-"), so it needs no CSS framework.
// Change the words and links with props; the colours are CSS variables on .sd-hero.

type Link = { label: string; href: string };
/** A link with a menu shows it on hover and on keyboard focus. */
type NavLink = Link & { menu?: Link[] };
type Feature = { icon: keyof typeof ICONS; title: string; text: string };

export type ShieldHeroProps = {
  brand?: string;
  links?: NavLink[];
  login?: Link;
  /** The filled button at the right of the navigation. */
  demo?: Link;
  badge?: string;
  /** The headline, one string per line; the accent word follows the last one. */
  title?: string[];
  accent?: string;
  lede?: string;
  cta?: Link;
  /** The outlined play button; null hides it. */
  secondary?: Link | null;
  /** Four read best. Leave empty to hide them. */
  features?: Feature[];
  /** Props for the scene behind: threat, alarm colour, night colour. */
  scene?: Partial<ShieldDomeProps>;
};

const CSS = `
.sd-hero{--sd-paper:#0B111D;--sd-ink:#FFFFFF;--sd-ink-2:#A9B4C4;--sd-accent:#FF5A5C;--sd-solid:#D93A3E;--sd-line:rgba(255,255,255,.2);--sd-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--sd-u:clamp(9px,min(1vw,1.6svh),22px);
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,1400px);display:flex;flex-direction:column;background:var(--sd-paper);color:var(--sd-ink);font-family:var(--sd-sans);-webkit-font-smoothing:antialiased}
.sd-hero *{box-sizing:border-box}
/* The scene, its veil, the words, then its Pause button: the button stays in reach, and the pointer reaches the scene between the words. */
.sd-hero>*{position:relative;z-index:1}
.sd-bg,.sd-veil{position:absolute;inset:0;z-index:auto}.sd-scene{height:100%}
.sd-bg button[aria-label$=" animation"]{background:rgba(10,15,26,.74)!important;color:#fff!important;border:1px solid rgba(255,255,255,.28)!important;z-index:2!important;border-radius:999px!important;padding:5px 12px!important}
.sd-veil{pointer-events:none;background:radial-gradient(ellipse 48% 40% at 50% 28%,rgba(6,10,18,.62),rgba(6,10,18,0) 96%),radial-gradient(ellipse 52% 14% at 47% 90%,rgba(6,10,18,.86) 50%,rgba(6,10,18,0))}
.sd-main{pointer-events:none}.sd-main>*{pointer-events:auto}
.sd-nav{z-index:3;display:flex;align-items:center;width:100%;max-width:calc(var(--sd-u)*100);margin:0 auto;padding:calc(var(--sd-u)*1.5) max(20px,calc(var(--sd-u)*4.2)) 0}
.sd-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-weight:700;text-decoration:none;white-space:nowrap}
.sd-links,.sd-menu ul{margin:0;padding:0;list-style:none}
.sd-links{display:flex;align-items:center}
.sd-links a{display:inline-flex;align-items:center;gap:7px;color:inherit;text-decoration:none;white-space:nowrap;transition:color .15s,background-color .15s}
.sd-btn{display:inline-flex;align-items:center;justify-content:center;gap:11px;height:max(46px,calc(var(--sd-u)*3.8));padding:0 calc(var(--sd-u)*2);border:1px solid transparent;border-radius:999px;font-size:max(15px,calc(var(--sd-u)*1.2));font-weight:600;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s,border-color .15s}
.sd-btn:hover{transform:translateY(-1px)}
.sd-btn svg{flex:none;transition:transform .15s}.sd-btn:hover svg:last-child:not(:first-child){transform:translateX(3px)}
.sd-menu{display:none;position:relative}
.sd-menu summary{display:grid;place-items:center;width:44px;height:44px;border:1px solid var(--sd-line);border-radius:999px;list-style:none;cursor:pointer}
.sd-menu summary::-webkit-details-marker{display:none}
.sd-menu ul{position:absolute;right:0;top:52px;z-index:2;min-width:200px;padding:8px;border:1px solid var(--sd-line);border-radius:16px;background:var(--sd-paper)}
.sd-menu li a{display:block;padding:12px 14px;border-radius:10px;color:inherit;font-size:16px;font-weight:600;text-decoration:none}
.sd-hero :is(a,button,summary,input,select):focus-visible{outline:2px solid var(--sd-accent);outline-offset:3px}
.sd-links li{position:relative}
.sd-links ul{position:absolute;left:50%;top:calc(100% + 8px);z-index:2;min-width:190px;margin:0;padding:8px;list-style:none;border:1px solid var(--sd-line);border-radius:16px;background:var(--sd-paper);opacity:0;visibility:hidden;transform:translate(-50%,-4px);transition:opacity .15s,transform .15s,visibility .15s}
.sd-links ul::before{content:"";position:absolute;inset:-14px 0 100%}
.sd-links li:hover>ul,.sd-links li:focus-within>ul{opacity:1;visibility:visible;transform:translate(-50%,0);transition:opacity .15s,transform .15s}
.sd-links ul a{display:block;height:auto;padding:11px 14px;border-radius:10px;font-size:15px}
.sd-links li>a svg{transition:transform .15s}.sd-links li:hover>a svg{transform:rotate(180deg)}
.sd-brand{gap:12px;font-size:max(22px,calc(var(--sd-u)*1.95));font-weight:600;letter-spacing:-.02em}
.sd-nav>nav{flex:1;display:flex;justify-content:center}
.sd-links{gap:calc(var(--sd-u)*3.3)}
.sd-links a{height:40px;font-size:max(15px,calc(var(--sd-u)*1.18));font-weight:500}.sd-links a:hover{color:#FF9C9C}
.sd-nav .sd-btn{height:max(42px,calc(var(--sd-u)*3.1));padding:0 calc(var(--sd-u)*1.45);font-size:max(14px,calc(var(--sd-u)*1.1))}.sd-nav .sd-btn+.sd-btn{margin-left:12px}
.sd-line{border-color:rgba(255,255,255,.5);color:inherit;background:rgba(10,15,26,.3)}.sd-line:hover{background:rgba(255,255,255,.12)}
.sd-solid{background:var(--sd-solid);color:#fff}.sd-solid:hover{background:#C22F33}
.sd-main{flex:1;display:flex;flex-direction:column;align-items:center;width:100%;padding:calc(var(--sd-u)*1.6) 20px calc(var(--sd-u)*4.4);text-align:center}
.sd-badge{display:inline-flex;align-items:center;gap:12px;height:max(38px,calc(var(--sd-u)*2.8));margin:0;padding:0 calc(var(--sd-u)*1.5);border:1px solid rgba(255,90,92,.75);border-radius:999px;background:rgba(10,15,26,.5);font-size:max(14px,calc(var(--sd-u)*1.1));font-weight:500}
.sd-badge svg{color:var(--sd-accent)}
.sd-title{margin:calc(var(--sd-u)*1.1) 0 0;font-weight:600;font-size:calc(var(--sd-u)*5.4);line-height:1.02;letter-spacing:-.03em}
.sd-title span{display:block}
.sd-title em{position:relative;display:inline-block;font-style:normal;color:var(--sd-accent)}
.sd-title em svg{position:absolute;left:-2%;bottom:-.13em;width:104%;height:.16em}
.sd-lede{max-width:33em;margin:calc(var(--sd-u)*1.6) 0 0;font-size:max(16px,calc(var(--sd-u)*1.42));line-height:1.42;color:var(--sd-ink-2);text-wrap:pretty}
.sd-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:calc(var(--sd-u)*1.6);margin-top:calc(var(--sd-u)*1.8)}
.sd-actions .sd-solid{min-width:calc(var(--sd-u)*16)}
.sd-features{display:grid;grid-template-columns:repeat(4,auto);margin:auto 0 0;padding:40px 0 0;list-style:none;text-align:left}
.sd-features li{display:flex;align-items:center;gap:calc(var(--sd-u)*1.3);padding:4px calc(var(--sd-u)*3)}
.sd-features li+li{border-left:1px solid var(--sd-line)}
.sd-features svg{flex:none;width:max(28px,calc(var(--sd-u)*2.4));height:auto}
.sd-features b{display:block;font-size:max(15px,calc(var(--sd-u)*1.2));font-weight:600}
.sd-features span{display:block;margin-top:3px;font-size:max(13px,calc(var(--sd-u)*1));color:#CBD3DE}
@media (max-width:1000px){.sd-nav>nav,.sd-nav .sd-line{display:none}.sd-menu{display:block}.sd-features{grid-template-columns:auto auto;gap:18px 0}.sd-features li:nth-child(3){border-left:0}}
@media (max-width:640px){.sd-title{font-size:clamp(38px,11vw,52px)}.sd-title span{display:inline}.sd-features{gap:16px 8px}.sd-features li{padding:0;border:0!important;gap:10px}.sd-features span{font-size:12px}.sd-veil{background:linear-gradient(180deg,rgba(6,10,18,.5),rgba(6,10,18,.4) 40%,rgba(6,10,18,0) 56%),linear-gradient(0deg,rgba(6,10,18,.88),rgba(6,10,18,.74) 20%,rgba(6,10,18,0) 36%)}}
@media (max-width:1000px) and (orientation:landscape){.sd-veil{background:radial-gradient(ellipse 48% 40% at 50% 28%,rgba(6,10,18,.62),rgba(6,10,18,0) 96%),linear-gradient(0deg,rgba(6,10,18,.9),rgba(6,10,18,.8) 22%,rgba(6,10,18,0) 38%)}}
/* On very wide screens the section grows taller, so the words stay clear of the scene. */
@media (min-aspect-ratio:2/1) and (min-width:1200px){.sd-hero{min-height:clamp(100svh,50vw,1400px)}}
@media (max-width:1000px){.sd-nav,.sd-main{padding-inline:max(20px,3vw)}.sd-nav{gap:10px}.sd-brand{margin-right:auto}.sd-nav .sd-btn+.sd-btn{margin-left:0}}
@media (max-width:480px){.sd-nav .sd-btn{display:none}}
@media (prefers-reduced-motion:reduce){.sd-hero :is(a,button,svg){transition:none}.sd-btn:hover,.sd-btn:hover svg{transform:none!important}}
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

/** 24 × 24 line icons. Add your own paths and use them by name. */
const ICONS = {
  shield: "M12 3l8 3v6c0 4.6-3.2 7.8-8 9-4.8-1.2-8-4.4-8-9V6Zm-3.4 9 2.4 2.4 4.6-4.8",
  cloud: "M7 18.5a4.5 4.5 0 0 1-.4-9A5.8 5.8 0 0 1 17.8 10a4.3 4.3 0 0 1-.6 8.5Z",
  laptop: "M5 5h14v10.5H5ZM2.5 19h19",
  mail: "M3.5 5.5h17v13h-17Zm0 .8 8.5 6.7 8.5-6.7",
  bolt: "M13 2 4 14h7l-1 8 9-12h-7Z",
};
const Icon = ({ name, size = 22 }: { name: keyof typeof ICONS; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>
);

/** The placeholder logo: a dome of dots. */
const DOME = [[20, 2, 11], [14, 1.5, 9], [8, 1, 7]].flatMap(([r, size, n]) => Array.from({ length: n }, (_, i) => {
  const a = Math.PI * (1 + i / (n - 1));
  return [24 + r * Math.cos(a), 26 + r * Math.sin(a), size].map((v) => Math.round(v * 10) / 10);
}));

export default function ShieldHero({
  brand = "Halvenward",
  links = [
    { label: "Product", href: "#product", menu: [{ label: "Detection", href: "#detection" }, { label: "Response", href: "#response" }, { label: "Reporting", href: "#reporting" }] },
    { label: "Solutions", href: "#solutions", menu: [{ label: "Cloud", href: "#cloud" }, { label: "Devices", href: "#devices" }, { label: "Email", href: "#email" }] },
    { label: "Customers", href: "#customers" },
    { label: "Resources", href: "#resources" },
    { label: "Company", href: "#company" },
  ],
  login = { label: "Log in", href: "#login" },
  demo = { label: "Book a demo", href: "#demo" },
  badge = "AI-powered threat protection",
  title = ["Shield everything", "the company"],
  accent = "runs",
  lede = "Halvenward watches every cloud, device and inbox, and stops attacks in seconds, before they reach your data.",
  cta = { label: "Book a demo", href: "#demo" },
  secondary = { label: "Watch overview", href: "#overview" },
  features = [
    { icon: "cloud", title: "Cloud", text: "Secure your infrastructure" },
    { icon: "laptop", title: "Devices", text: "Protect every endpoint" },
    { icon: "mail", title: "Inbox", text: "Stop threats in real time" },
    { icon: "bolt", title: "Real-time", text: "Detect and respond instantly" },
  ],
  scene,
}: ShieldHeroProps) {
  return (
    <section className="sd-hero" aria-labelledby="sd-title">
      <style>{CSS}</style>
      <div className="sd-bg"><ShieldDome className="sd-scene" safeArea={{ x: 26, y: 8, w: 48, h: 34 }} {...scene} /></div>
      <div className="sd-veil" aria-hidden="true" />

      <header className="sd-nav">
        <a className="sd-brand" href="#">
          <svg width="46" height="30" viewBox="0 0 48 30" fill="currentColor" aria-hidden="true">{DOME.map(([x, y, r]) => <circle key={`${x},${y}`} cx={x} cy={y} r={r} />)}</svg>
          {brand}
        </a>
        <nav aria-label="Main">
          <ul className="sd-links">
            {links.map((l) => (
              <li key={l.label}>
                <a href={l.href}>{l.label}{l.menu && <Down />}</a>
                {l.menu && <ul>{l.menu.map((m) => <li key={m.label}><a href={m.href}>{m.label}</a></li>)}</ul>}
              </li>
            ))}
          </ul>
        </nav>
        <a className="sd-btn sd-line" href={login.href}>{login.label}</a>
        <a className="sd-btn sd-solid" href={demo.href}>{demo.label}<Arrow /></a>
        <details className="sd-menu">
          <summary aria-label="Menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg></summary>
          <ul>{links.map((l) => <li key={l.label}><a href={l.href}>{l.label}</a></li>)}</ul>
        </details>
      </header>

      <div className="sd-main">
        <p className="sd-badge"><Icon name="shield" />{badge}</p>
        <h1 className="sd-title" id="sd-title">
          {title.map((line, i) => (
            <span key={line}>
              {line}{" "}
              {i === title.length - 1 && (
                <em>
                  {accent}
                  <svg viewBox="0 0 180 16" preserveAspectRatio="none" fill="currentColor" aria-hidden="true"><path d="M1 9C50-2 130-3 179 14 128 4 52 3 1 9Z" /></svg>
                </em>
              )}
            </span>
          ))}
        </h1>
        <p className="sd-lede">{lede}</p>
        <div className="sd-actions">
          <a className="sd-btn sd-solid" href={cta.href}>{cta.label}<Arrow /></a>
          {secondary && <a className="sd-btn sd-line" href={secondary.href}><Play />{secondary.label}</a>}
        </div>
        {features.length > 0 && (
          <ul className="sd-features">
            {features.map((f) => <li key={f.title}><Icon name={f.icon} size={34} /><div><b>{f.title}</b><span>{f.text}</span></div></li>)}
          </ul>
        )}
      </div>
    </section>
  );
}
