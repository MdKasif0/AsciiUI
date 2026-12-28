import BloomBranch, { type BloomBranchProps } from "../pieces/bloom-branch";
// AsciiUI · Branch hero · https://asciiui.site/templates/branch-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section: a logo, pill navigation, search and bag buttons, an eyebrow, a serif headline with an italic
// accent and a drawn underline, a lede, a call to action and a Watch story button, over the Bloom branch scene. Plain
// CSS in a <style> tag (every class starts with "bh-"), so it needs no CSS framework. Change the words and links with
// props; the colours are CSS variables on .bh-hero.

type Link = { label: string; href: string };

export type BranchHeroProps = {
  brand?: string;
  /** Navigation links; the one whose label matches current is shown as the current page. */
  links?: Link[];
  current?: string;
  eyebrow?: string;
  /** The headline: the plain part, then the italic accent at its end. */
  titleLead?: string;
  titleAccent?: string;
  lede?: string;
  cta?: Link;
  /** The round play button beside the call to action. Leave out to hide it. */
  story?: Link | null;
  searchHref?: string;
  bagHref?: string;
  /** Props for the scene behind: wind, sun rays, paper colour. */
  scene?: Partial<BloomBranchProps>;
};

const CSS = `
.bh-hero{--bh-paper:#FBF0E0;--bh-ink:#2C1D12;--bh-ink-2:#6A5848;--bh-accent:#C2601A;--bh-gold:#F2B01E;--bh-pill:#F8D7AE;--bh-serif:ui-serif,"Iowan Old Style","Palatino Linotype",Georgia,"Times New Roman",serif;--bh-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,960px);background:var(--bh-paper);color:var(--bh-ink);font-family:var(--bh-sans)}
.bh-hero>*{position:relative;z-index:1}
.bh-bg{position:absolute;inset:0;z-index:auto}.bh-scene{height:100%}
.bh-bg button[aria-label$=" animation"]{z-index:2!important;background:rgba(255,250,240,.8)!important;color:var(--bh-ink)!important;border:1px solid rgba(44,29,18,.16)!important;border-radius:999px!important;padding:5px 12px!important}
.bh-veil{position:absolute;inset:0;z-index:auto;pointer-events:none;background:radial-gradient(ellipse 42% 50% at 22% 54%,rgba(251,240,224,.9),rgba(251,240,224,.6) 60%,rgba(251,240,224,0) 88%)}
.bh-nav{display:flex;align-items:center;gap:24px;max-width:1440px;margin:0 auto;padding:24px clamp(20px,4vw,72px) 0}
.bh-brand{display:inline-flex;align-items:center;gap:10px;font-family:var(--bh-serif);font-size:30px;font-weight:500;color:inherit;text-decoration:none}
.bh-logo{display:inline-grid;place-items:center;width:42px;height:42px;border-radius:8px;background:var(--bh-gold);color:#fff}
.bh-nav>nav{flex:1;display:flex;justify-content:center}
.bh-links{display:flex;gap:clamp(8px,2vw,32px);margin:0;padding:0;list-style:none}
.bh-links a{display:inline-flex;align-items:center;height:38px;padding:0 22px;border-radius:999px;font-size:16px;font-weight:500;color:inherit;text-decoration:none;transition:background-color .15s}
.bh-links a:hover{background:rgba(44,29,18,.06)}
.bh-links a[aria-current=page]{background:var(--bh-pill)}
.bh-icons{display:flex;gap:12px}
.bh-icon{display:inline-grid;place-items:center;width:46px;height:46px;border-radius:999px;background:rgba(255,250,240,.75);color:var(--bh-ink);box-shadow:inset 0 0 0 1px rgba(44,29,18,.08);transition:background-color .15s}
.bh-icon:hover{background:#fff}
.bh-main{pointer-events:none}.bh-main>*{pointer-events:auto}
.bh-main{max-width:1440px;margin:0 auto;padding:clamp(56px,13vh,140px) clamp(20px,4vw,72px) 80px}
.bh-copy{max-width:640px}
.bh-eyebrow{display:flex;align-items:center;gap:14px;margin:0 0 26px;font-size:14px;font-weight:600;letter-spacing:.3em;text-transform:uppercase}
.bh-title{margin:0;font-family:var(--bh-serif);font-weight:500;font-size:clamp(46px,5.6vw,84px);line-height:1.06;letter-spacing:-.02em}
.bh-accent{position:relative;display:inline-block;font-style:italic;color:var(--bh-accent)}
.bh-swoosh{position:absolute;left:8%;bottom:-.22em;width:78%;height:.22em;overflow:visible}
.bh-lede{max-width:30em;margin:34px 0 0;font-size:clamp(17px,1.45vw,21px);line-height:1.55;color:var(--bh-ink-2)}
.bh-actions{display:flex;flex-wrap:wrap;align-items:center;gap:16px 34px;margin-top:40px}
.bh-cta{display:inline-flex;align-items:center;gap:12px;height:62px;padding:0 40px;border-radius:999px;background:var(--bh-accent);color:#FFF6EA;font-size:19px;font-weight:600;text-decoration:none;transition:transform .15s,background-color .15s}
.bh-cta:hover{transform:translateY(-1px);background:#A8510F}
.bh-cta svg{transition:transform .15s}.bh-cta:hover svg{transform:translateX(3px)}
.bh-story{display:inline-flex;align-items:center;gap:14px;color:inherit;font-size:17px;font-weight:600;text-decoration:none}
.bh-play{display:inline-grid;place-items:center;width:58px;height:58px;border-radius:999px;background:rgba(255,250,240,.7);box-shadow:inset 0 0 0 1.5px rgba(44,29,18,.45);transition:transform .15s}
.bh-story:hover .bh-play{transform:scale(1.06)}
.bh-hero a:focus-visible,.bh-hero button:focus-visible{outline:2px solid var(--bh-accent);outline-offset:3px}
@media (max-width:960px){.bh-links{display:none}.bh-nav>nav{flex:0}.bh-nav{justify-content:space-between}}
@media (max-width:640px){.bh-veil{background:linear-gradient(180deg,rgba(251,240,224,.92) 0,rgba(251,240,224,.8) 55%,rgba(251,240,224,0) 74%)}.bh-main{padding-top:44px}.bh-brand{font-size:24px}.bh-icon{width:40px;height:40px}.bh-cta{height:54px;padding:0 26px;font-size:16px}}
@media (prefers-reduced-motion:reduce){.bh-cta,.bh-cta svg,.bh-play,.bh-icon{transition:none}}
`;

export default function BranchHero({
  brand = "Acme",
  links = [{ label: "Home", href: "#" }, { label: "Features", href: "#features" }, { label: "Products", href: "#products" }, { label: "About", href: "#about" }],
  current = "Home",
  eyebrow = "Natural living",
  titleLead = "Good Things Are Always",
  titleAccent = "Growing!",
  lede = "Discover thoughtful tools, plant care essentials, and nature-inspired solutions for a healthier, happier life.",
  cta = { label: "Explore Collection", href: "#collection" },
  story = { label: "Watch Story", href: "#story" },
  searchHref = "#search",
  bagHref = "#bag",
  scene,
}: BranchHeroProps) {
  return (
    <section className="bh-hero" aria-labelledby="bh-title">
      <style>{CSS}</style>
      <div className="bh-bg"><BloomBranch className="bh-scene" safeArea={{ x: 3, y: 18, w: 44, h: 60 }} {...scene} /></div>
      <div className="bh-veil" aria-hidden="true" />

      <header className="bh-nav">
        <a className="bh-brand" href="#">
          <span className="bh-logo" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M12 20C7 17 5 12 6 6c4 1 6 4 6 8 0-4 2-7 6-8 1 6-1 11-6 14Z" /><path d="M12 20v-6" /></svg>
          </span>
          {brand}
        </a>
        <nav aria-label="Main">
          <ul className="bh-links">
            {links.map((l) => (
              <li key={l.label}><a href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</a></li>
            ))}
          </ul>
        </nav>
        <div className="bh-icons">
          <a className="bh-icon" href={searchHref} aria-label="Search">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.6-3.6" /></svg>
          </a>
          <a className="bh-icon" href={bagHref} aria-label="Bag">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M5 8h14l-1 13H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
          </a>
        </div>
      </header>

      <div className="bh-main">
        <div className="bh-copy">
          {eyebrow && (
            <p className="bh-eyebrow">
              <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 4C9 4 4 9 5 19c9 1 14-5 14-15Z" fill="var(--bh-accent)" /><path d="M5 19 14 10" stroke="#FFF6EA" strokeWidth="1.6" /></svg>
              {eyebrow}
            </p>
          )}
          <h1 className="bh-title" id="bh-title">
            {titleLead}{" "}
            <span className="bh-accent">
              {titleAccent}
              <svg className="bh-swoosh" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true"><path d="M3 9C60 3 130 2 197 5" fill="none" stroke="var(--bh-gold)" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>
            </span>
          </h1>
          <p className="bh-lede">{lede}</p>
          <div className="bh-actions">
            <a className="bh-cta" href={cta.href}>
              {cta.label}
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </a>
            {story && (
              <a className="bh-story" href={story.href}>
                <span className="bh-play"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg></span>
                {story.label}
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
