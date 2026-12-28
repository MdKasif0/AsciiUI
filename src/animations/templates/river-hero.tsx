import RiverCabin, { type RiverCabinProps } from "../pieces/river-cabin";
// AsciiUI · River hero · https://asciiui.site/templates/river-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section for stays, retreats or slow travel: a blob logo with a star, navigation with a drop-down menu, a
// peach badge, a large serif headline with one burnt-orange italic word over a hand-drawn stroke, a lede and a single
// button, over the River cabin scene. Plain CSS in a <style> tag (every class starts with "rv-"), so it needs no CSS
// framework. Change the words and links with props; the colours are CSS variables on .rv-hero.

type Link = { label: string; href: string };
/** A link with a menu shows it on hover and on keyboard focus. */
type NavLink = Link & { menu?: Link[] };

export type RiverHeroProps = {
  brand?: string;
  links?: NavLink[];
  login?: Link;
  /** The filled button at the right of the navigation. */
  book?: Link;
  /** The badge, in two parts: the second is darker. */
  badge?: [string, string];
  /** The headline, up to the italic word. */
  title?: string;
  accent?: string;
  titleEnd?: string;
  lede?: string;
  cta?: Link;
  /** Props for the scene behind: wind, flow, sky colour. */
  scene?: Partial<RiverCabinProps>;
};

const CSS = `
.rv-hero{--rv-paper:#FAF3E6;--rv-ink:#14130F;--rv-ink-2:#57534A;--rv-accent:#B8480E;--rv-line:rgba(20,19,15,.2);--rv-serif:"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;--rv-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--rv-u:clamp(9px,min(1vw,1.6svh),22px);
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,1400px);display:flex;flex-direction:column;background:var(--rv-paper);color:var(--rv-ink);font-family:var(--rv-sans);-webkit-font-smoothing:antialiased}
.rv-hero *{box-sizing:border-box}
/* The scene, its veil, the words, then its Pause button: the button stays in reach, and the pointer reaches the scene between the words. */
.rv-hero>*{position:relative;z-index:1}
.rv-bg,.rv-veil{position:absolute;inset:0;z-index:auto}.rv-scene{height:100%}
.rv-bg button[aria-label$=" animation"]{background:rgba(24,24,16,.78)!important;color:#FAF3E6!important;border:1px solid rgba(250,243,230,.34)!important;z-index:2!important;border-radius:999px!important;padding:5px 12px!important}
.rv-veil{pointer-events:none;background:radial-gradient(ellipse 46% 42% at 50% 34%,rgba(250,243,230,.82),rgba(250,243,230,0) 98%)}
.rv-main{pointer-events:none}.rv-main>*{pointer-events:auto}
.rv-nav{z-index:3;display:flex;align-items:center;width:100%;max-width:calc(var(--rv-u)*100);margin:0 auto;padding:calc(var(--rv-u)*1.5) max(20px,calc(var(--rv-u)*5.1)) 0}
.rv-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-weight:700;text-decoration:none;white-space:nowrap}
.rv-links,.rv-menu ul{margin:0;padding:0;list-style:none}
.rv-links{display:flex;align-items:center}
.rv-links a{display:inline-flex;align-items:center;gap:7px;color:inherit;text-decoration:none;white-space:nowrap;transition:color .15s,background-color .15s}
.rv-btn{display:inline-flex;align-items:center;justify-content:center;gap:11px;height:max(46px,calc(var(--rv-u)*3.8));padding:0 calc(var(--rv-u)*2);border:1px solid transparent;border-radius:999px;font-size:max(15px,calc(var(--rv-u)*1.2));font-weight:600;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s,border-color .15s}
.rv-btn:hover{transform:translateY(-1px)}
.rv-btn svg{flex:none;transition:transform .15s}.rv-btn:hover svg:last-child:not(:first-child){transform:translateX(3px)}
.rv-menu{display:none;position:relative}
.rv-menu summary{display:grid;place-items:center;width:44px;height:44px;border:1px solid var(--rv-line);border-radius:999px;list-style:none;cursor:pointer}
.rv-menu summary::-webkit-details-marker{display:none}
.rv-menu ul{position:absolute;right:0;top:52px;z-index:2;min-width:200px;padding:8px;border:1px solid var(--rv-line);border-radius:16px;background:var(--rv-paper)}
.rv-menu li a{display:block;padding:12px 14px;border-radius:10px;color:inherit;font-size:16px;font-weight:600;text-decoration:none}
.rv-hero :is(a,button,summary,input,select):focus-visible{outline:2px solid var(--rv-accent);outline-offset:3px}
.rv-links li{position:relative}
.rv-links ul{position:absolute;left:50%;top:calc(100% + 8px);z-index:2;min-width:190px;margin:0;padding:8px;list-style:none;border:1px solid var(--rv-line);border-radius:16px;background:var(--rv-paper);opacity:0;visibility:hidden;transform:translate(-50%,-4px);transition:opacity .15s,transform .15s,visibility .15s}
.rv-links ul::before{content:"";position:absolute;inset:-14px 0 100%}
.rv-links li:hover>ul,.rv-links li:focus-within>ul{opacity:1;visibility:visible;transform:translate(-50%,0);transition:opacity .15s,transform .15s}
.rv-links ul a{display:block;height:auto;padding:11px 14px;border-radius:10px;font-size:15px}
.rv-links li>a svg{transition:transform .15s}.rv-links li:hover>a svg{transform:rotate(180deg)}
.rv-brand{gap:11px;font-family:var(--rv-serif);font-size:max(24px,calc(var(--rv-u)*2.2));font-weight:600;letter-spacing:-.03em}
.rv-nav>nav{flex:1;display:flex;justify-content:center}
.rv-links{gap:calc(var(--rv-u)*3.7)}
.rv-links a{height:40px;font-size:max(16px,calc(var(--rv-u)*1.28));font-weight:500}.rv-links a:hover{color:var(--rv-accent)}
.rv-nav .rv-btn{height:max(44px,calc(var(--rv-u)*3.5));padding:0 calc(var(--rv-u)*1.8);font-weight:500}.rv-nav .rv-btn+.rv-btn{margin-left:calc(var(--rv-u)*1.3)}
.rv-line{border-color:rgba(20,19,15,.72);color:inherit;background:rgba(255,251,243,.4)}.rv-line:hover{background:#fff}
.rv-dark{background:linear-gradient(#25251C,#14140E);color:#FFF8EA}.rv-dark:hover{background:#3B3A2D}
.rv-main{flex:1;display:flex;flex-direction:column;align-items:center;width:100%;padding:calc(var(--rv-u)*3) 20px calc(var(--rv-u)*24);text-align:center}
.rv-badge{display:inline-flex;align-items:center;gap:12px;height:max(40px,calc(var(--rv-u)*3.1));margin:0;padding:0 calc(var(--rv-u)*1.5);border:1px solid #DC965A;border-radius:999px;background:rgba(252,232,212,.86);color:#6A3413;font-size:max(15px,calc(var(--rv-u)*1.24));font-weight:500}
.rv-badge b{color:var(--rv-ink);font-weight:600}.rv-badge svg{color:#B4551A}
.rv-title{max-width:11em;margin:calc(var(--rv-u)*1.8) 0 0;font-family:var(--rv-serif);font-weight:500;font-size:calc(var(--rv-u)*5.9);line-height:1.02;letter-spacing:-.035em}
.rv-title em{position:relative;display:inline-block;padding:0 .06em;color:var(--rv-accent)}
.rv-title em svg{position:absolute;left:-14%;bottom:-.06em;width:118%;height:.14em}
.rv-lede{max-width:37em;margin:calc(var(--rv-u)*1.9) 0 0;font-size:max(17px,calc(var(--rv-u)*1.52));line-height:1.45;color:var(--rv-ink-2);text-wrap:balance}
.rv-main .rv-btn{height:max(54px,calc(var(--rv-u)*4.7));margin-top:calc(var(--rv-u)*2.3);padding:0 calc(var(--rv-u)*3);font-size:max(18px,calc(var(--rv-u)*1.6));font-weight:500}
@media (max-width:1000px){.rv-nav>nav,.rv-nav .rv-line{display:none}.rv-menu{display:block}}
@media (max-width:640px){.rv-title{font-size:clamp(40px,12vw,56px)}.rv-main{padding-bottom:300px}.rv-veil{background:linear-gradient(180deg,rgba(250,243,230,.5),rgba(250,243,230,.72) 26%,rgba(250,243,230,.6) 48%,rgba(250,243,230,0) 64%)}}
@media (max-width:1000px){.rv-nav,.rv-main{padding-inline:max(20px,3vw)}.rv-nav{gap:10px}.rv-brand{margin-right:auto}.rv-nav .rv-btn+.rv-btn{margin-left:0}}
@media (max-width:480px){.rv-nav .rv-btn{display:none}}
@media (prefers-reduced-motion:reduce){.rv-hero :is(a,button,svg){transition:none}.rv-btn:hover,.rv-btn:hover svg{transform:none!important}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

const Down = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 9 7 7 7-7" /></svg>
);

export default function RiverHero({
  brand = "Slowbrook",
  links = [
    { label: "Journeys", href: "#journeys", menu: [{ label: "Rivers", href: "#rivers" }, { label: "Mountains", href: "#mountains" }, { label: "Coast", href: "#coast" }] },
    { label: "Stays", href: "#stays" },
    { label: "About", href: "#about" },
    { label: "Fieldnotes", href: "#fieldnotes" },
  ],
  login = { label: "Sign in", href: "#login" },
  book = { label: "Book a trip", href: "#book" },
  badge = ["Slow travel,", "deeper stays"],
  title = "Made for travellers who’d rather",
  accent = "drift",
  titleEnd = "than rush.",
  lede = "Quiet corners of a louder world. Off-the-map cabins, farmhouses and riverside hideaways for travellers who go looking for stillness.",
  cta = { label: "Find your stay", href: "#stays" },
  scene,
}: RiverHeroProps) {
  return (
    <section className="rv-hero" aria-labelledby="rv-title">
      <style>{CSS}</style>
      <div className="rv-bg"><RiverCabin className="rv-scene" safeArea={{ x: 24, y: 12, w: 52, h: 42 }} {...scene} /></div>
      <div className="rv-veil" aria-hidden="true" />

      <header className="rv-nav">
        <a className="rv-brand" href="#">
          <svg width="46" height="38" viewBox="0 0 46 38" aria-hidden="true"><path fill="currentColor" d="M23 0c14 0 23 7 23 19s-9 19-23 19S0 31 0 19 9 0 23 0Z" /><path fill="none" stroke="var(--rv-paper)" strokeWidth="2.6" strokeLinecap="round" d="M23 8v22M12 19h22M15.5 11.5l15 15M30.5 11.5l-15 15" /></svg>
          {brand}
        </a>
        <nav aria-label="Main">
          <ul className="rv-links">
            {links.map((l) => (
              <li key={l.label}>
                <a href={l.href}>{l.label}{l.menu && <Down />}</a>
                {l.menu && <ul>{l.menu.map((m) => <li key={m.label}><a href={m.href}>{m.label}</a></li>)}</ul>}
              </li>
            ))}
          </ul>
        </nav>
        <a className="rv-btn rv-line" href={login.href}>{login.label}</a>
        <a className="rv-btn rv-dark" href={book.href}>{book.label}<Arrow /></a>
        <details className="rv-menu">
          <summary aria-label="Menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg></summary>
          <ul>{links.map((l) => <li key={l.label}><a href={l.href}>{l.label}</a></li>)}</ul>
        </details>
      </header>

      <div className="rv-main">
        <p className="rv-badge">
          <svg width="36" height="20" viewBox="0 0 36 20" fill="currentColor" aria-hidden="true"><path d="M0 20 8.5 7.5l4 5.5L20 0l7.5 11 2.5-3L36 20h-9.5l-3-6-2.5 3-2-7-6.5 10Z" /></svg>
          <span>{badge[0]} <b>{badge[1]}</b></span>
        </p>
        <h1 className="rv-title" id="rv-title">
          {title}{" "}
          <em>
            {accent}
            <svg viewBox="0 0 190 14" preserveAspectRatio="none" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" aria-hidden="true"><path d="M3 12C40 6 80 4 118 4M142 4c16-.5 32 0 45 1" /></svg>
          </em>{" "}
          {titleEnd}
        </h1>
        <p className="rv-lede">{lede}</p>
        <a className="rv-btn rv-dark" href={cta.href}>{cta.label}<Arrow /></a>
      </div>
    </section>
  );
}
