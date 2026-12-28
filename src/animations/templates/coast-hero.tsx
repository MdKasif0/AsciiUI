import QuietCoast, { type QuietCoastProps } from "../pieces/quiet-coast";
// AsciiUI · Coast hero · https://asciiui.site/templates/coast-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section for stays, travel or local experiences: navigation, a spaced eyebrow, a cream serif headline
// with a gold brush stroke, a lede, a glass search bar (a real form), two actions and three promises, over the Quiet
// coast scene. Plain CSS in a <style> tag (every class starts with "qc-"), so it needs no CSS framework. Change the
// words and links with props; the colours are CSS variables on .qc-hero.

type Link = { label: string; href: string };
type Promise = { icon: keyof typeof ICONS; title: string; text: string };

export type CoastHeroProps = {
  brand?: string;
  /** Navigation links; the one whose label matches current is underlined. */
  links?: Link[];
  current?: string;
  contact?: Link;
  /** Short words above the headline, with a dot between them. */
  eyebrow?: string[];
  title?: string;
  /** The second line; its last word gets the brush stroke. */
  accent?: string;
  lede?: string;
  /** Where the search form goes, with ?place=, dates= and guests= added; null hides it. */
  search?: string | null;
  cta?: Link;
  /** The round play link; null hides it. */
  story?: Link | null;
  /** Three read best. Leave empty to hide them. */
  promises?: Promise[];
  /** Props for the scene behind: swell, wind, night colour. */
  scene?: Partial<QuietCoastProps>;
};

const CSS = `
.qc-hero{--qc-paper:#1B2133;--qc-ink:#FFF6E8;--qc-ink-2:rgba(255,246,232,.84);--qc-accent:#F8BC6A;--qc-line:rgba(255,246,232,.3);--qc-serif:"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;--qc-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--qc-u:clamp(9px,min(1vw,1.6svh),22px);
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,1400px);display:flex;flex-direction:column;background:var(--qc-paper);color:var(--qc-ink);font-family:var(--qc-sans);-webkit-font-smoothing:antialiased}
.qc-hero *{box-sizing:border-box}
/* The scene, its veil, the words, then its Pause button: the button stays in reach, and the pointer reaches the scene between the words. */
.qc-hero>*{position:relative;z-index:1}
.qc-bg,.qc-veil{position:absolute;inset:0;z-index:auto}.qc-scene{height:100%}
.qc-bg button[aria-label$=" animation"]{background:rgba(16,20,30,.7)!important;color:#FFF6E8!important;border:1px solid rgba(255,246,232,.3)!important;z-index:2!important;border-radius:999px!important;padding:5px 12px!important}
.qc-veil{pointer-events:none;background:radial-gradient(ellipse 60% 56% at 6% 38%,rgba(17,21,36,.92),rgba(17,21,36,.66) 50%,rgba(17,21,36,0)),radial-gradient(ellipse 56% 13% at 36% 90.5%,rgba(7,13,9,.88) 42%,rgba(7,13,9,0)),radial-gradient(ellipse 15% 8% at 34% 72%,rgba(14,18,30,.7) 24%,rgba(14,18,30,0))}
.qc-main{pointer-events:none}.qc-main>*{pointer-events:auto}
.qc-nav{z-index:3;display:flex;align-items:center;width:100%;max-width:calc(var(--qc-u)*100);margin:0 auto;padding:calc(var(--qc-u)*1.5) max(20px,calc(var(--qc-u)*5.8)) 0}
.qc-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-weight:700;text-decoration:none;white-space:nowrap}
.qc-links,.qc-menu ul{margin:0;padding:0;list-style:none}
.qc-links{display:flex;align-items:center}
.qc-links a{display:inline-flex;align-items:center;gap:7px;color:inherit;text-decoration:none;white-space:nowrap;transition:color .15s,background-color .15s}
.qc-btn{display:inline-flex;align-items:center;justify-content:center;gap:11px;height:max(46px,calc(var(--qc-u)*3.8));padding:0 calc(var(--qc-u)*2);border:1px solid transparent;border-radius:999px;font-size:max(15px,calc(var(--qc-u)*1.2));font-weight:600;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s,border-color .15s}
.qc-btn:hover{transform:translateY(-1px)}
.qc-btn svg{flex:none;transition:transform .15s}.qc-btn:hover svg:last-child:not(:first-child){transform:translateX(3px)}
.qc-menu{display:none;position:relative}
.qc-menu summary{display:grid;place-items:center;width:44px;height:44px;border:1px solid var(--qc-line);border-radius:999px;list-style:none;cursor:pointer}
.qc-menu summary::-webkit-details-marker{display:none}
.qc-menu ul{position:absolute;right:0;top:52px;z-index:2;min-width:200px;padding:8px;border:1px solid var(--qc-line);border-radius:16px;background:var(--qc-paper)}
.qc-menu li a{display:block;padding:12px 14px;border-radius:10px;color:inherit;font-size:16px;font-weight:600;text-decoration:none}
.qc-hero :is(a,button,summary,input,select):focus-visible{outline:2px solid var(--qc-accent);outline-offset:3px}
.qc-brand{gap:12px;font-size:max(21px,calc(var(--qc-u)*1.85));letter-spacing:-.02em}
.qc-nav>nav{flex:1;margin-left:calc(var(--qc-u)*3);padding-left:calc(var(--qc-u)*3);border-left:1px solid var(--qc-line)}
.qc-links{gap:calc(var(--qc-u)*3)}
.qc-links a{height:max(36px,calc(var(--qc-u)*2.7));border-bottom:2px solid transparent;font-size:max(15px,calc(var(--qc-u)*1.24));font-weight:500}
.qc-links a:hover{color:var(--qc-accent)}.qc-links a[aria-current=page]{border-color:var(--qc-accent)}
.qc-nav .qc-btn{height:max(44px,calc(var(--qc-u)*3.4));padding:0 calc(var(--qc-u)*1.7);border-radius:16px}
.qc-line{border-color:rgba(255,246,232,.6);color:inherit;background:rgba(17,21,36,.2)}.qc-line:hover{background:rgba(255,246,232,.12)}
.qc-main{flex:1;display:flex;flex-direction:column;align-items:flex-start;width:100%;max-width:calc(var(--qc-u)*100);margin:0 auto;padding:calc(var(--qc-u)*4.6) max(20px,calc(var(--qc-u)*5.8)) calc(var(--qc-u)*3.6)}
.qc-eyebrow{display:flex;flex-wrap:wrap;margin:0;padding:0;list-style:none;font-size:max(13px,calc(var(--qc-u)*1.06));font-weight:500;letter-spacing:.2em;text-transform:uppercase;color:#F5D0A0}
.qc-eyebrow li+li::before{content:"·";margin:0 .9em 0 .7em}
.qc-title{margin:calc(var(--qc-u)*1.3) 0 0;font-family:var(--qc-serif);font-weight:500;font-size:calc(var(--qc-u)*7.3);line-height:.95;letter-spacing:-.035em}
.qc-title span{position:relative;display:block;width:fit-content}
.qc-title svg{position:absolute;right:2%;bottom:-.2em;width:42%;height:.16em;color:var(--qc-accent)}
.qc-lede{max-width:22em;margin:calc(var(--qc-u)*2.6) 0 0;font-size:max(17px,calc(var(--qc-u)*1.62));line-height:1.45;color:var(--qc-ink)}
.qc-search{display:flex;align-items:center;width:min(100%,calc(var(--qc-u)*44));height:max(60px,calc(var(--qc-u)*5));margin-top:calc(var(--qc-u)*2);padding:0 calc(var(--qc-u)*.6) 0 calc(var(--qc-u)*1);border:1px solid rgba(255,246,232,.46);border-radius:999px;background:rgba(44,46,70,.44);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
.qc-search label{flex:1;display:flex;align-items:center;gap:12px;min-width:0;padding:0 calc(var(--qc-u)*1.1)}
.qc-search label:first-child{flex:1.25}.qc-search label+label{border-left:1px solid var(--qc-line)}
.qc-search input{width:100%;min-width:0;height:36px;padding:0;border:0;background:none;color:inherit;font:500 max(15px,calc(var(--qc-u)*1.18))/1 var(--qc-sans)}
.qc-search input::placeholder{color:var(--qc-ink);opacity:.9}
.qc-search button{display:grid;flex:none;place-items:center;width:max(46px,calc(var(--qc-u)*3.8));aspect-ratio:1;border:0;border-radius:999px;background:linear-gradient(#FFD08C,#F5B45C);color:#22160A;cursor:pointer;transition:filter .15s}
.qc-search button:hover{filter:brightness(1.08)}
.qc-actions{display:flex;flex-wrap:wrap;align-items:center;gap:16px calc(var(--qc-u)*2.3);margin-top:calc(var(--qc-u)*2.2)}
.qc-gold{height:max(52px,calc(var(--qc-u)*4.3));padding:0 calc(var(--qc-u)*2.5);background:linear-gradient(#FFD292,#F5B45C);color:#22160A;font-size:max(17px,calc(var(--qc-u)*1.42))}.qc-gold:hover{filter:brightness(1.06)}
.qc-play{display:inline-flex;align-items:center;gap:14px;color:inherit;font-size:max(15px,calc(var(--qc-u)*1.2));font-weight:500;text-decoration:none;text-shadow:0 0 3px rgba(12,16,26,.8),0 0 14px rgba(12,16,26,.8)}
.qc-play i{display:grid;place-items:center;width:max(44px,calc(var(--qc-u)*3.2));aspect-ratio:1;border:1.5px solid var(--qc-accent);border-radius:999px;transition:background-color .15s}.qc-play:hover i{background:rgba(248,188,106,.24)}
.qc-promises{display:flex;flex-wrap:wrap;margin:auto 0 0 calc(var(--qc-u)*1.4);padding:28px 0 0;list-style:none}
.qc-promises li{display:flex;align-items:center;gap:calc(var(--qc-u)*1.3);padding:2px calc(var(--qc-u)*3.2)}
.qc-promises li:first-child{padding-left:0}.qc-promises li+li{border-left:1px solid var(--qc-line)}
.qc-promises svg{flex:none;width:max(26px,calc(var(--qc-u)*2.2));height:auto;color:#F9D19A}
.qc-promises b{display:block;font-size:max(15px,calc(var(--qc-u)*1.2));font-weight:600}
.qc-promises span{display:block;margin-top:4px;font-size:max(13px,calc(var(--qc-u)*1));color:var(--qc-ink-2)}
@media (max-width:1000px){.qc-nav>nav{display:none}.qc-menu{display:block}.qc-search{width:min(100%,560px)}.qc-promises li{padding:2px 18px}}
@media (max-width:1000px) and (orientation:portrait){.qc-veil{background:linear-gradient(180deg,rgba(17,21,36,.56),rgba(17,21,36,.34) 40%,rgba(17,21,36,0) 52%),linear-gradient(0deg,rgba(7,13,9,.88),rgba(7,13,9,.74) 10%,rgba(7,13,9,0) 19%)}}
@media (max-width:640px){.qc-main{padding-block:22px}.qc-eyebrow{flex-wrap:nowrap;font-size:min(3vw,13px);letter-spacing:.1em;white-space:nowrap}.qc-title{font-size:clamp(50px,15.6vw,70px)}.qc-lede{margin-top:22px}.qc-search label+label{display:none}.qc-actions{gap:14px 20px}.qc-promises{display:grid;gap:9px;margin-left:0;padding-top:170px}.qc-promises li{padding:0!important;border:0!important}.qc-promises span{display:none}.qc-veil{background:linear-gradient(180deg,rgba(17,21,36,.5),rgba(17,21,36,.4) 46%,rgba(17,21,36,0) 64%),linear-gradient(0deg,rgba(9,14,14,.86),rgba(9,14,14,.7) 110px,rgba(9,14,14,0) 200px)}}
@media (max-width:400px){.qc-nav .qc-btn{display:none}}
@media (max-width:1000px){.qc-nav,.qc-main{padding-inline:max(20px,3vw)}.qc-nav{gap:10px}.qc-brand{margin-right:auto}.qc-nav .qc-btn+.qc-btn{margin-left:0}}
@media (prefers-reduced-motion:reduce){.qc-hero :is(a,button,svg){transition:none}.qc-btn:hover,.qc-btn:hover svg{transform:none!important}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

/** 24 × 24 line icons. Add your own paths and use them by name. */
const ICONS = {
  pin: "M12 21s7-6.2 7-11.4a7 7 0 0 0-14 0C5 14.8 12 21 12 21Zm0-9a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8Z",
  calendar: "M4 6.5h16V20H4ZM4 11h16M8.5 3.5v4M15.5 3.5v4",
  user: "M12 11.5a3.8 3.8 0 1 0 0-7.6 3.8 3.8 0 0 0 0 7.6ZM4.8 20.5c.4-4 3-6 7.2-6s6.8 2 7.2 6",
  search: "M10.8 17.6a6.8 6.8 0 1 0 0-13.6 6.8 6.8 0 0 0 0 13.6ZM16 16l4.6 4.6",
  phone: "M6.5 3.5 10 4l1 4.4-2 1.6a12 12 0 0 0 5 5l1.6-2 4.4 1 .5 3.5c-.2 1.6-1.6 2.8-3.2 2.6C9.5 19.4 4.6 14.5 3.9 6.7 3.7 5.1 4.9 3.7 6.5 3.5Z",
  bed: "M3 19v-7h18v7M3 16.5h18M5.5 12V7h13v5M9 12v-2h6v2",
  leaf: "M5 19C4 10 9 4.5 20 4c.4 10-5 15.6-13 14M5 20c2-5 5-8 9-10",
  shield: "M12 3l8 3v6c0 4.6-3.2 7.8-8 9-4.8-1.2-8-4.4-8-9V6Zm-3.4 9 2.4 2.4 4.6-4.8",
};
const Icon = ({ name, size = 22 }: { name: keyof typeof ICONS; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>
);

export default function CoastHero({
  brand = "Acme Stays",
  links = [{ label: "Home", href: "#" }, { label: "Stays", href: "#stays" }, { label: "Experiences", href: "#experiences" }, { label: "About", href: "#about" }],
  current = "Home",
  contact = { label: "Contact us", href: "#contact" },
  eyebrow = ["Stays", "Experiences", "Local discoveries"],
  title = "Find your",
  accent = "quiet coast",
  lede = "Discover stays, experiences and moments that actually let you breathe.",
  search = "#stays",
  cta = { label: "Start your journey", href: "#start" },
  story = { label: "Watch the story", href: "#story" },
  promises = [
    { icon: "bed", title: "Handpicked stays", text: "Clean, cosy and trusted" },
    { icon: "leaf", title: "Unique experiences", text: "Nature, culture and more" },
    { icon: "shield", title: "Book with confidence", text: "Secure and hassle-free" },
  ],
  scene,
}: CoastHeroProps) {
  return (
    <section className="qc-hero" aria-labelledby="qc-title">
      <style>{CSS}</style>
      <div className="qc-bg"><QuietCoast className="qc-scene" safeArea={{ x: 2, y: 14, w: 42, h: 52 }} {...scene} /></div>
      <div className="qc-veil" aria-hidden="true" />

      <header className="qc-nav">
        <a className="qc-brand" href="#">
          <svg width="34" height="34" viewBox="0 0 34 34" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeDasharray="7.2 7.46" aria-hidden="true"><circle cx="17" cy="17" r="14" /></svg>
          {brand}
        </a>
        <nav aria-label="Main">
          <ul className="qc-links">
            {links.map((l) => <li key={l.label}><a href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</a></li>)}
          </ul>
        </nav>
        <a className="qc-btn qc-line" href={contact.href}><Icon name="phone" size={20} />{contact.label}</a>
        <details className="qc-menu">
          <summary aria-label="Menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg></summary>
          <ul>{links.map((l) => <li key={l.label}><a href={l.href}>{l.label}</a></li>)}</ul>
        </details>
      </header>

      <div className="qc-main">
        <ul className="qc-eyebrow">{eyebrow.map((word) => <li key={word}>{word}</li>)}</ul>
        <h1 className="qc-title" id="qc-title">
          <span>{title}</span>{" "}
          <span>
            {accent}
            <svg viewBox="0 0 220 22" preserveAspectRatio="none" fill="currentColor" aria-hidden="true"><path d="M1 21C48 5 142-5 219 10c-60-7-150-5-190 4C18 16 9 18 1 21Z" /></svg>
          </span>
        </h1>
        <p className="qc-lede">{lede}</p>
        {search && (
          <form className="qc-search" action={search} role="search">
            <label><Icon name="pin" /><input name="place" placeholder="Where to?" aria-label="Where to?" /></label>
            <label><Icon name="calendar" /><input name="dates" placeholder="Add dates" aria-label="Dates" /></label>
            <label><Icon name="user" /><input name="guests" placeholder="Guests" aria-label="Guests" inputMode="numeric" /></label>
            <button type="submit" aria-label="Search"><Icon name="search" size={24} /></button>
          </form>
        )}
        <div className="qc-actions">
          <a className="qc-btn qc-gold" href={cta.href}>{cta.label}<Arrow /></a>
          {story && (
            <a className="qc-play" href={story.href}>
              <i><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 3.5v17L21 12Z" /></svg></i>
              {story.label}
            </a>
          )}
        </div>
        {promises.length > 0 && (
          <ul className="qc-promises">
            {promises.map((p) => <li key={p.title}><Icon name={p.icon} size={32} /><div><b>{p.title}</b><span>{p.text}</span></div></li>)}
          </ul>
        )}
      </div>
    </section>
  );
}
