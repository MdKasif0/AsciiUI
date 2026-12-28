import MeadowWall, { type MeadowWallProps } from "../pieces/meadow-wall";
// AsciiUI · Meadow hero · https://asciiui.site/templates/meadow-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section: navigation, a badge, a two-line headline with an accent word, a call to action and two corner
// notes, over the Meadow wall scene. Plain CSS in a <style> tag (every class starts with "mh-"), so it needs no CSS
// framework. Change the words and links with props; the colours are CSS variables on .mh-hero.

type Link = { label: string; href: string };

export type MeadowHeroProps = {
  brand?: string;
  /** Navigation links; the one whose label matches current is shown as the current page. */
  links?: Link[];
  current?: string;
  badge?: { tag: string; text: string };
  /** The headline: the first line, then the second line's lead and its accent word. */
  title?: string;
  titleLead?: string;
  titleAccent?: string;
  lede?: string;
  cta?: Link;
  /** The note in the lower left: a lead and an accent. Leave out to hide it. */
  note?: { lead: string; accent: string } | null;
  /** The pill in the lower right. Leave out to hide it. */
  badgeLink?: Link | null;
  /** Where the search and account buttons go. */
  searchHref?: string;
  accountHref?: string;
  /** Props for the scene behind: colours, wind, pollen. */
  scene?: Partial<MeadowWallProps>;
};

const CSS = `
.mh-hero{--mh-paper:#F6EDDC;--mh-ink:#1E1A16;--mh-ink-2:#5E554C;--mh-accent:#E8731C;--mh-accent-2:#F4A63F;--mh-serif:ui-serif,"Iowan Old Style","Palatino Linotype",Georgia,"Times New Roman",serif;--mh-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(680px,100svh,1000px);background:var(--mh-paper);color:var(--mh-ink);font-family:var(--mh-sans)}
.mh-hero>*{position:relative;z-index:1}
.mh-bg{position:absolute;inset:0;z-index:auto}.mh-scene{height:100%}
.mh-bg button[aria-label$=" animation"]{z-index:2!important;background:rgba(255,252,245,.78)!important;color:var(--mh-ink)!important;border:1px solid rgba(30,26,22,.14)!important;border-radius:999px!important;padding:5px 12px!important}
.mh-veil{position:absolute;inset:0;z-index:auto;pointer-events:none;background:radial-gradient(ellipse 42% 30% at 50% 26%,rgba(246,237,220,.94),rgba(246,237,220,.72) 55%,rgba(246,237,220,0) 82%)}
.mh-nav{display:flex;align-items:center;justify-content:space-between;gap:24px;max-width:1440px;margin:0 auto;padding:28px clamp(20px,5vw,96px) 0}
.mh-brand{display:inline-flex;align-items:center;gap:10px;font-size:28px;font-weight:600;letter-spacing:-.02em;color:inherit;text-decoration:none}
.mh-brand sup{font-size:10px;font-weight:500;margin-left:1px}
.mh-links{display:flex;gap:6px;margin:0 auto 0 32px;padding:0;list-style:none}
.mh-links a{display:inline-flex;align-items:center;height:40px;padding:0 18px;border-radius:999px;font-size:16px;font-weight:500;color:inherit;text-decoration:none;transition:background-color .15s}
.mh-links a:hover{background:rgba(30,26,22,.07)}
.mh-links a[aria-current=page]{background:var(--mh-ink);color:#fff}
.mh-icons{display:flex;gap:16px}
.mh-icon{display:inline-grid;place-items:center;width:44px;height:44px;border-radius:999px;background:var(--mh-ink);color:#fff;transition:transform .15s}
.mh-icon:hover{transform:translateY(-1px)}
.mh-main{pointer-events:none}.mh-main>*{pointer-events:auto}
.mh-main{display:flex;flex-direction:column;align-items:center;text-align:center;padding:32px 20px 0}
.mh-badge{display:inline-flex;align-items:center;gap:10px;padding:4px 14px 4px 4px;border-radius:999px;background:rgba(255,252,245,.7);box-shadow:inset 0 0 0 1px rgba(30,26,22,.08);font-size:15px;color:var(--mh-ink-2);backdrop-filter:blur(6px)}
.mh-badge b{padding:5px 12px;border-radius:999px;background:var(--mh-ink);color:#fff;font-size:13px;font-weight:600;letter-spacing:.02em}
.mh-title{margin:20px 0 0;font-family:var(--mh-serif);font-weight:600;font-size:clamp(44px,6.2vw,92px);line-height:1.02;letter-spacing:-.025em;text-wrap:balance}
.mh-title span{display:block}
.mh-accent{position:relative;font-style:italic;font-weight:500;color:var(--mh-accent)}
.mh-swoosh{position:absolute;left:2%;right:-2%;bottom:-.16em;width:100%;height:.22em;overflow:visible}
.mh-lede{max-width:34em;margin:22px 0 0;font-size:clamp(17px,1.5vw,21px);line-height:1.5;color:var(--mh-ink-2)}
.mh-cta{display:inline-flex;align-items:center;gap:12px;margin-top:30px;height:62px;padding:0 34px;border-radius:999px;background:linear-gradient(180deg,var(--mh-accent-2),var(--mh-accent));color:#fff;font-size:19px;font-weight:600;text-decoration:none;box-shadow:0 10px 30px -8px rgba(232,115,28,.65),inset 0 1px 0 rgba(255,255,255,.35);transition:transform .15s,box-shadow .15s}
.mh-cta:hover{transform:translateY(-2px);box-shadow:0 16px 36px -10px rgba(232,115,28,.75),inset 0 1px 0 rgba(255,255,255,.35)}
.mh-cta svg{transition:transform .15s}.mh-cta:hover svg{transform:translateX(3px)}
.mh-note{position:absolute;left:clamp(20px,4vw,64px);bottom:clamp(40px,8vh,80px);margin:0;padding:18px 18px 0 0;border-top:2px solid var(--mh-ink);font-size:clamp(20px,1.9vw,28px);line-height:1.2;font-weight:500;background:linear-gradient(90deg,rgba(246,237,220,.8),rgba(246,237,220,0))}
.mh-note em{position:relative;display:inline-block}
.mh-note em .mh-swoosh{bottom:-.3em}
.mh-pill{position:absolute;right:clamp(20px,4vw,56px);bottom:clamp(48px,7vh,64px);display:inline-flex;align-items:center;gap:12px;height:68px;padding:0 30px 0 26px;border-radius:999px;background:rgba(74,66,40,.42);box-shadow:inset 0 0 0 1px rgba(255,255,255,.28);backdrop-filter:blur(10px) saturate(1.2);color:#fff;font-size:24px;font-weight:600;text-decoration:none;transition:background-color .15s}
.mh-pill:hover{background:rgba(74,66,40,.55)}
.mh-hero a:focus-visible,.mh-hero button:focus-visible{outline:2px solid var(--mh-accent);outline-offset:3px}
@media (max-width:860px){.mh-links{display:none}.mh-brand{font-size:24px}.mh-icon{width:40px;height:40px}.mh-nav{padding-top:20px}.mh-main{padding-top:24px}
  .mh-note{display:none}.mh-pill{height:52px;font-size:18px;padding:0 20px 0 18px;bottom:56px}.mh-cta{height:54px;font-size:17px;padding:0 26px}}
@media (prefers-reduced-motion:reduce){.mh-cta,.mh-cta svg,.mh-icon{transition:none}}
`;

const Swoosh = () => (
  <svg className="mh-swoosh" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true">
    <path d="M2 8.5C40 3 110 1.5 198 6" fill="none" stroke="var(--mh-accent)" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
  </svg>
);

export default function MeadowHero({
  brand = "Acme",
  links = [{ label: "Home", href: "#" }, { label: "Solutions", href: "#solutions" }, { label: "Research", href: "#research" }, { label: "Pricing", href: "#pricing" }],
  current = "Home",
  badge = { tag: "NEW", text: "Acme AI v2.0" },
  title = "Smarter minds.",
  titleLead = "a kinder",
  titleAccent = "tomorrow.",
  lede = "AI that learns, adapts, and shapes a brighter tomorrow.",
  cta = { label: "Explore Solutions", href: "#solutions" },
  note = { lead: "Technology for a more", accent: "human tomorrow." },
  badgeLink = { label: "Premium", href: "#pricing" },
  searchHref = "#search",
  accountHref = "#account",
  scene,
}: MeadowHeroProps) {
  return (
    <section className="mh-hero" aria-labelledby="mh-title">
      <style>{CSS}</style>
      <div className="mh-bg"><MeadowWall className="mh-scene" safeArea={{ x: 22, y: 8, w: 56, h: 36 }} {...scene} /></div>
      <div className="mh-veil" aria-hidden="true" />

      <header className="mh-nav">
        <a className="mh-brand" href="#">
          <svg width="34" height="30" viewBox="0 0 34 30" aria-hidden="true">
            <path d="M3 11c4-6 9-6 13 0s9 6 15 0" fill="none" stroke="var(--mh-accent)" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M3 21c4-6 9-6 13 0s9 6 15 0" fill="none" stroke="var(--mh-accent-2)" strokeWidth="4.5" strokeLinecap="round" />
          </svg>
          {brand}<sup aria-hidden="true">®</sup>
        </a>
        <nav aria-label="Main">
          <ul className="mh-links">
            {links.map((l) => (
              <li key={l.label}><a href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</a></li>
            ))}
          </ul>
        </nav>
        <div className="mh-icons">
          <a className="mh-icon" href={searchHref} aria-label="Search">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.6-3.6" /></svg>
          </a>
          <a className="mh-icon" href={accountHref} aria-label="Account">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>
          </a>
        </div>
      </header>

      <div className="mh-main">
        {badge && <p className="mh-badge"><b>{badge.tag}</b>{badge.text}</p>}
        <h1 className="mh-title" id="mh-title">
          <span>{title}</span>
          <span>{titleLead} <span className="mh-accent" style={{ display: "inline-block" }}>{titleAccent}<Swoosh /></span></span>
        </h1>
        <p className="mh-lede">{lede}</p>
        <a className="mh-cta" href={cta.href}>
          {cta.label}
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </a>
      </div>

      {note && <p className="mh-note">{note.lead}<br /><em>{note.accent}<Swoosh /></em></p>}
      {badgeLink && (
        <a className="mh-pill" href={badgeLink.href}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
          {badgeLink.label}
        </a>
      )}
    </section>
  );
}
