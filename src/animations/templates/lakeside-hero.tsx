import PandaLake, { type PandaLakeProps } from "../pieces/panda-lake";
// AsciiUI · Lakeside hero · https://asciiui.site/templates/lakeside-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section: a logo, pill navigation, a Get started button, a two-line serif headline with an italic accent
// and a drawn underline, a lede, a call to action and a Watch story button, over the Panda lake scene. Plain CSS in a
// <style> tag (every class starts with "lh-"), so it needs no CSS framework. Change the words and links with props;
// the colours are CSS variables on .lh-hero.

type Link = { label: string; href: string };

export type LakesideHeroProps = {
  brand?: string;
  /** Navigation links; the one whose label matches current is shown as the current page. */
  links?: Link[];
  current?: string;
  /** The button at the right of the navigation. */
  action?: Link;
  /** The headline: the first line, then the italic accent line. */
  titleLead?: string;
  titleAccent?: string;
  lede?: string;
  cta?: Link;
  /** The round play button beside the call to action. Leave out to hide it. */
  story?: Link | null;
  /** Props for the scene behind: wind, petals, paper colour. */
  scene?: Partial<PandaLakeProps>;
};

const CSS = `
.lh-hero{--lh-paper:#F8EEDD;--lh-ink:#3B2A1E;--lh-ink-2:#6B5A4C;--lh-accent:#E9742B;--lh-pill:#F6CFAE;--lh-serif:ui-serif,"Iowan Old Style","Palatino Linotype",Georgia,"Times New Roman",serif;--lh-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,960px);background:var(--lh-paper);color:var(--lh-ink);font-family:var(--lh-sans)}
.lh-hero>*{position:relative;z-index:1}
.lh-bg{position:absolute;inset:0;z-index:auto}.lh-scene{height:100%}
.lh-bg button[aria-label$=" animation"]{z-index:2!important;background:rgba(255,250,240,.8)!important;color:var(--lh-ink)!important;border:1px solid rgba(59,42,30,.16)!important;border-radius:999px!important;padding:5px 12px!important}
.lh-veil{position:absolute;inset:0;z-index:auto;pointer-events:none;background:radial-gradient(ellipse 40% 46% at 22% 50%,rgba(248,238,221,.92),rgba(248,238,221,.66) 58%,rgba(248,238,221,0) 86%)}
.lh-nav{display:flex;align-items:center;gap:24px;max-width:1440px;margin:0 auto;padding:24px clamp(20px,4vw,72px) 0}
.lh-brand{display:inline-flex;align-items:center;gap:10px;font-family:var(--lh-serif);font-size:26px;font-weight:600;letter-spacing:-.01em;color:inherit;text-decoration:none}
.lh-nav>nav{flex:1;display:flex;justify-content:center}
.lh-links{display:flex;gap:4px;margin:0;padding:5px;list-style:none;border-radius:999px;background:rgba(255,250,240,.66);box-shadow:inset 0 0 0 1px rgba(59,42,30,.08);backdrop-filter:blur(8px)}
.lh-links a{display:inline-flex;align-items:center;height:38px;padding:0 18px;border-radius:999px;font-size:15px;font-weight:500;color:inherit;text-decoration:none;transition:background-color .15s}
.lh-links a:hover{background:rgba(59,42,30,.06)}
.lh-links a[aria-current=page]{background:var(--lh-pill)}
.lh-btn{display:inline-flex;align-items:center;gap:10px;height:48px;padding:0 24px;border-radius:999px;background:var(--lh-ink);color:#FFF6EA;font-size:16px;font-weight:600;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s}
.lh-btn:hover{transform:translateY(-1px);background:#2A1D14}
.lh-btn svg{transition:transform .15s}.lh-btn:hover svg{transform:translateX(3px)}
.lh-main{pointer-events:none}.lh-main>*{pointer-events:auto}
.lh-main{max-width:1440px;margin:0 auto;padding:clamp(56px,13vh,150px) clamp(20px,4vw,72px) 80px}
.lh-copy{max-width:600px}
.lh-title{margin:0;font-family:var(--lh-serif);font-weight:500;font-size:clamp(46px,6vw,88px);line-height:1.04;letter-spacing:-.02em}
.lh-title span{display:block}
.lh-accent{position:relative;display:inline-block!important;font-style:italic;color:var(--lh-accent)}
.lh-swoosh{position:absolute;left:4%;bottom:-.2em;width:92%;height:.28em;overflow:visible}
.lh-lede{max-width:26em;margin:30px 0 0;font-size:clamp(17px,1.5vw,21px);line-height:1.55;color:var(--lh-ink-2)}
.lh-actions{display:flex;flex-wrap:wrap;align-items:center;gap:16px 28px;margin-top:36px}
.lh-cta{height:60px;padding:0 30px;font-size:18px}
.lh-story{display:inline-flex;align-items:center;gap:14px;color:inherit;font-size:17px;font-weight:600;text-decoration:none}
.lh-play{display:inline-grid;place-items:center;width:54px;height:54px;border-radius:999px;background:rgba(255,250,240,.78);box-shadow:inset 0 0 0 1.5px rgba(59,42,30,.4);transition:transform .15s,background-color .15s}
.lh-story:hover .lh-play{transform:scale(1.06);background:#FFF8EE}
.lh-hero a:focus-visible,.lh-hero button:focus-visible{outline:2px solid var(--lh-accent);outline-offset:3px}
@media (max-width:960px){.lh-links{display:none}.lh-nav{justify-content:space-between}}
@media (max-width:640px){.lh-veil{background:linear-gradient(180deg,rgba(248,238,221,.9) 0,rgba(248,238,221,.78) 52%,rgba(248,238,221,0) 72%)}
  .lh-main{padding-top:40px}.lh-btn{height:42px;padding:0 16px;font-size:14px}.lh-cta{height:54px;padding:0 24px;font-size:16px}.lh-brand{font-size:22px}}
@media (prefers-reduced-motion:reduce){.lh-btn,.lh-btn svg,.lh-play{transition:none}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

export default function LakesideHero({
  brand = "Acme",
  links = [{ label: "Home", href: "#" }, { label: "Mindfulness", href: "#mindfulness" }, { label: "Habits", href: "#habits" }, { label: "Journal", href: "#journal" }, { label: "Community", href: "#community" }],
  current = "Home",
  action = { label: "Get Started", href: "#start" },
  titleLead = "Slower Living,",
  titleAccent = "Brighter Days.",
  lede = "Mindful tools, gentle habits, and a calmer way to live each day.",
  cta = { label: "Explore a Calmer Life", href: "#explore" },
  story = { label: "Watch Story", href: "#story" },
  scene,
}: LakesideHeroProps) {
  return (
    <section className="lh-hero" aria-labelledby="lh-title">
      <style>{CSS}</style>
      <div className="lh-bg"><PandaLake className="lh-scene" safeArea={{ x: 3, y: 16, w: 44, h: 62 }} {...scene} /></div>
      <div className="lh-veil" aria-hidden="true" />

      <header className="lh-nav">
        <a className="lh-brand" href="#">
          <svg width="38" height="34" viewBox="0 0 38 34" aria-hidden="true">
            <circle cx="8" cy="8" r="6" fill="var(--lh-ink)" /><circle cx="30" cy="8" r="6" fill="var(--lh-ink)" />
            <ellipse cx="19" cy="19" rx="15" ry="13.5" fill="#FFF9F0" stroke="var(--lh-ink)" strokeWidth="2.2" />
            <ellipse cx="12.5" cy="18" rx="4" ry="5" transform="rotate(-25 12.5 18)" fill="var(--lh-ink)" /><ellipse cx="25.5" cy="18" rx="4" ry="5" transform="rotate(25 25.5 18)" fill="var(--lh-ink)" />
            <circle cx="13" cy="17.5" r="1.3" fill="#FFF9F0" /><circle cx="25" cy="17.5" r="1.3" fill="#FFF9F0" />
            <ellipse cx="19" cy="24" rx="2.4" ry="1.7" fill="var(--lh-ink)" /><circle cx="9.5" cy="25" r="2" fill="var(--lh-pill)" /><circle cx="28.5" cy="25" r="2" fill="var(--lh-pill)" />
          </svg>
          {brand}
        </a>
        <nav aria-label="Main">
          <ul className="lh-links">
            {links.map((l) => (
              <li key={l.label}><a href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</a></li>
            ))}
          </ul>
        </nav>
        <a className="lh-btn" href={action.href}>{action.label}<Arrow /></a>
      </header>

      <div className="lh-main">
        <div className="lh-copy">
          <h1 className="lh-title" id="lh-title">
            <span>{titleLead}</span>
            <span className="lh-accent">
              {titleAccent}
              <svg className="lh-swoosh" viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true">
                <path d="M4 10C30 4 70 3 108 5" fill="none" stroke="var(--lh-accent)" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                <path d="M118 6.5C146 5 172 5.5 196 8" fill="none" stroke="var(--lh-accent)" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              </svg>
            </span>
          </h1>
          <p className="lh-lede">{lede}</p>
          <div className="lh-actions">
            <a className="lh-btn lh-cta" href={cta.href}>{cta.label}<Arrow /></a>
            {story && (
              <a className="lh-story" href={story.href}>
                <span className="lh-play"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg></span>
                {story.label}
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
