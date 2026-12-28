import LanternBridge, { type LanternBridgeProps } from "../pieces/lantern-bridge";
// AsciiUI · Cinema hero · https://asciiui.site/templates/cinema-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section for a film, a series or a studio: a logo, links with the current one in a pill, search and menu
// buttons, the year after a rule, a huge serif title, a subtitle, a trailer button and a details link, a synopsis with
// its credit on the right, and previous and next titles at the foot, over the Lantern bridge scene at dusk. Plain CSS
// in a <style> tag (every class starts with "ch-"), so it needs no CSS framework. Change the words and links with
// props; the colours are CSS variables on .ch-hero.

type Link = { label: string; href: string };

export type CinemaHeroProps = {
  brand?: string;
  /** Navigation links; the one whose label matches current is shown in a pill. */
  links?: Link[];
  current?: string;
  year?: string;
  title?: string;
  subtitle?: string;
  cta?: Link;
  details?: Link | null;
  /** The synopsis on the right and the credit under it ("Director: …"). Empty hides them. */
  synopsis?: string;
  credit?: string;
  /** The titles either side, shown at the foot with arrows; null hides one. */
  prev?: Link | null;
  next?: Link | null;
  /** Props for the scene behind: petals, lantern glow, sky colour. */
  scene?: Partial<LanternBridgeProps>;
};

const CSS = `
.ch-hero{--ch-night:#1C2238;--ch-ink:#FBF3EA;--ch-ink-2:rgba(251,243,234,.78);--ch-accent:#F6E7C8;--ch-line:rgba(251,243,234,.3);--ch-serif:"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;--ch-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,980px);display:flex;flex-direction:column;background:var(--ch-night);color:var(--ch-ink);font-family:var(--ch-sans)}
.ch-hero>*{position:relative;z-index:1}
.ch-bg{position:absolute;inset:0;z-index:auto}.ch-scene{height:100%}
.ch-bg button[aria-label$=" animation"]{z-index:2!important;background:rgba(20,24,42,.7)!important;color:#fff!important;border:1px solid var(--ch-line)!important;border-radius:999px!important;padding:5px 12px!important;bottom:96px!important}
@media (max-width:1100px){.ch-bg button[aria-label$=" animation"]{bottom:auto!important;top:84px!important}}
.ch-veil{position:absolute;inset:0;z-index:auto;pointer-events:none;background:radial-gradient(ellipse 46% 56% at 22% 56%,rgba(16,18,34,.78),rgba(16,18,34,0) 92%),linear-gradient(180deg,rgba(16,18,34,.6),rgba(16,18,34,0) 16%,rgba(16,18,34,0) 78%,rgba(16,18,34,.7))}
.ch-nav{display:flex;align-items:center;gap:24px;width:100%;max-width:1440px;margin:0 auto;padding:24px clamp(20px,4vw,64px) 0;box-sizing:border-box}
.ch-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-family:var(--ch-serif);font-size:24px;font-style:italic;text-decoration:none}
.ch-nav>nav{flex:1;display:flex;justify-content:center}
.ch-links{display:flex;gap:4px;margin:0;padding:0;list-style:none}
.ch-links a{display:inline-flex;align-items:center;height:38px;padding:0 16px;border-radius:999px;color:var(--ch-ink-2);font-size:15px;text-decoration:none;transition:background-color .15s,color .15s}
.ch-links a:hover{color:#fff;background:rgba(251,243,234,.1)}
.ch-links a[aria-current=page]{color:var(--ch-ink);border:1px solid var(--ch-line)}
.ch-icon{display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;border-radius:999px;border:1px solid var(--ch-line);color:inherit;transition:background-color .15s}
.ch-icon:hover{background:rgba(251,243,234,.1)}
.ch-main{pointer-events:none}.ch-main>*{pointer-events:auto}
.ch-main{flex:1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,320px);align-items:end;gap:40px;width:100%;max-width:1440px;margin:0 auto;padding:32px clamp(20px,4vw,64px) 32px;box-sizing:border-box}
.ch-year{display:flex;align-items:center;gap:14px;margin:0 0 14px;font-size:15px;letter-spacing:.1em;color:var(--ch-ink-2)}
.ch-year::after{content:"";width:48px;height:1px;background:currentColor}
.ch-title{max-width:6em;margin:0;font-family:var(--ch-serif);font-weight:500;font-size:clamp(56px,7.4vw,124px);text-wrap:balance;line-height:.94;letter-spacing:-.02em;text-shadow:0 2px 24px rgba(16,18,34,.5)}
.ch-sub{margin:18px 0 0;font-family:var(--ch-serif);font-style:italic;font-size:clamp(18px,1.7vw,24px);color:var(--ch-ink-2)}
.ch-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:30px}
.ch-btn{display:inline-flex;align-items:center;gap:10px;height:52px;padding:0 26px;border-radius:999px;background:var(--ch-accent);color:#1C2238;font-size:16px;font-weight:600;text-decoration:none;transition:transform .15s,background-color .15s}
.ch-btn:hover{transform:translateY(-1px);background:#fff}
.ch-ghost{display:inline-flex;align-items:center;gap:8px;height:52px;padding:0 24px;border-radius:999px;border:1px solid rgba(251,243,234,.55);color:inherit;font-size:16px;font-weight:600;text-decoration:none;transition:background-color .15s}
.ch-ghost:hover{background:rgba(251,243,234,.1)}
.ch-side{padding:22px 24px;border-radius:16px;background:rgba(16,18,34,.5);border:1px solid rgba(251,243,234,.16);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.ch-side p{margin:0;font-size:15px;line-height:1.6;color:var(--ch-ink-2)}
.ch-side p+p{margin-top:14px;color:var(--ch-ink);font-size:14px}
.ch-foot{display:flex;justify-content:space-between;gap:16px;width:100%;max-width:1440px;margin:0 auto;padding:0 clamp(20px,4vw,64px) 28px;box-sizing:border-box}
.ch-foot a{display:inline-flex;align-items:center;gap:12px;color:var(--ch-ink-2);font-family:var(--ch-serif);font-size:16px;font-style:italic;text-decoration:none;transition:color .15s}
.ch-foot a:hover{color:#fff}
.ch-foot a span{display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:999px;border:1px solid var(--ch-line)}
.ch-hero a:focus-visible,.ch-hero button:focus-visible{outline:2px solid var(--ch-accent);outline-offset:3px}
@media (max-width:1000px){.ch-links{display:none}.ch-nav>nav{flex:1}.ch-main{grid-template-columns:1fr}.ch-side{max-width:520px}}
@media (max-width:640px){.ch-veil{background:linear-gradient(180deg,rgba(16,18,34,.4),rgba(16,18,34,.72) 34%,rgba(16,18,34,.66))}.ch-btn,.ch-ghost{height:46px;padding:0 20px;font-size:15px}.ch-title{font-size:clamp(48px,14vw,68px)}.ch-side{padding:18px}.ch-foot a b{display:none}}
@media (prefers-reduced-motion:reduce){.ch-btn,.ch-ghost,.ch-links a,.ch-icon,.ch-foot a{transition:none}}
`;

const Chevron = ({ back }: { back?: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={back ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} /></svg>
);

export default function CinemaHero({
  brand = "Acme Pictures",
  links = [{ label: "Films", href: "#films" }, { label: "Studio", href: "#studio" }, { label: "News", href: "#news" }, { label: "Shop", href: "#shop" }],
  current = "Films",
  year = "2026",
  title = "The Lantern Road",
  subtitle = "A journey across the water, one light at a time.",
  cta = { label: "Watch trailer", href: "#trailer" },
  details = { label: "Details", href: "#details" },
  synopsis = "On the last night of spring, a young traveller crosses an old red bridge to find the inn on the hill where every window keeps a lantern lit for someone still on the road.",
  credit = "Director: Jane Doe",
  prev = { label: "Harbour of Clouds", href: "#prev" },
  next = { label: "The Paper Garden", href: "#next" },
  scene,
}: CinemaHeroProps) {
  return (
    <section className="ch-hero" aria-labelledby="ch-title">
      <style>{CSS}</style>
      <div className="ch-bg"><LanternBridge className="ch-scene" safeArea={{ x: 3, y: 40, w: 46, h: 50 }} {...scene} /></div>
      <div className="ch-veil" aria-hidden="true" />

      <header className="ch-nav">
        <a className="ch-brand" href="#">{brand}</a>
        <nav aria-label="Main">
          <ul className="ch-links">
            {links.map((l) => <li key={l.label}><a href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</a></li>)}
          </ul>
        </nav>
        <a className="ch-icon" href="#search" aria-label="Search">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
        </a>
        <a className="ch-icon" href="#menu" aria-label="Menu">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg>
        </a>
      </header>

      <div className="ch-main">
        <div>
          <p className="ch-year">{year}</p>
          <h1 className="ch-title" id="ch-title">{title}</h1>
          <p className="ch-sub">{subtitle}</p>
          <div className="ch-actions">
            <a className="ch-btn" href={cta.href}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5Z" /></svg>
              {cta.label}
            </a>
            {details && (
              <a className="ch-ghost" href={details.href}>
                {details.label}
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg>
              </a>
            )}
          </div>
        </div>
        {synopsis && (
          <aside className="ch-side" aria-label="Synopsis">
            <p>{synopsis}</p>
            {credit && <p>{credit}</p>}
          </aside>
        )}
      </div>

      {(prev || next) && (
        <nav className="ch-foot" aria-label="More films">
          {prev ? <a href={prev.href}><span><Chevron back /></span><b>{prev.label}</b></a> : <i />}
          {next ? <a href={next.href}><b>{next.label}</b><span><Chevron /></span></a> : <i />}
        </nav>
      )}
    </section>
  );
}
