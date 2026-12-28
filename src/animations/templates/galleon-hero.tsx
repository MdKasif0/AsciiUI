import GalleonCove, { type GalleonCoveProps } from "../pieces/galleon-cove";
// AsciiUI · Galleon hero · https://asciiui.site/templates/galleon-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section: centred navigation with the logo in the middle, a huge rounded three-line headline with a
// painted swoosh and sparks, a tagline and a glowing call to action, over the Galleon cove scene. Plain CSS in a
// <style> tag (every class starts with "gh-"), so it needs no CSS framework. Change the words and links with props;
// the colours are CSS variables on .gh-hero.

type Link = { label: string; href: string };

export type GalleonHeroProps = {
  /** The logo text in the middle of the navigation. */
  brand?: string;
  /** Navigation links, split evenly either side of the logo; the one whose label matches current is underlined. */
  links?: Link[];
  current?: string;
  /** The headline, one entry per line. */
  title?: string[];
  /** The words under the headline, with dots between them. */
  tagline?: string[];
  cta?: Link;
  /** Props for the scene behind: mist, fireflies, sky colour. */
  scene?: Partial<GalleonCoveProps>;
};

const CSS = `
.gh-hero{--gh-sky:#16132A;--gh-ink:#FFFFFF;--gh-ink-2:rgba(255,255,255,.82);--gh-accent:#FF8A2A;--gh-cta:#FF4A1C;--gh-display:ui-rounded,"SF Pro Rounded","Arial Rounded MT Bold","Nunito",system-ui,sans-serif;--gh-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,980px);background:var(--gh-sky);color:var(--gh-ink);font-family:var(--gh-sans)}
.gh-hero>*{position:relative;z-index:1}
.gh-bg{position:absolute;inset:0;z-index:auto}.gh-scene{height:100%}
.gh-bg button[aria-label$=" animation"]{z-index:2!important;background:rgba(20,16,40,.6)!important;color:#fff!important;border:1px solid rgba(255,255,255,.24)!important;border-radius:999px!important;padding:5px 12px!important}
.gh-veil{position:absolute;inset:0;z-index:auto;pointer-events:none;background:radial-gradient(ellipse 36% 40% at 50% 44%,rgba(22,19,42,.5),rgba(22,19,42,0) 80%),linear-gradient(180deg,rgba(22,19,42,.55),rgba(22,19,42,0) 22%)}
.gh-nav{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:clamp(20px,4vw,64px);max-width:1200px;margin:0 auto;padding:30px clamp(20px,4vw,48px) 0}
.gh-side{display:flex;gap:clamp(20px,4vw,56px);margin:0;padding:0;list-style:none}
.gh-side:first-child{justify-content:flex-end}
.gh-side a{position:relative;display:inline-block;padding:8px 0;color:var(--gh-ink-2);font-size:14px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;text-decoration:none;transition:color .15s}
.gh-side a:hover{color:#fff}
.gh-side a[aria-current=page]{color:#fff}
.gh-side a[aria-current=page]::after{content:"";position:absolute;left:0;right:.14em;bottom:0;height:2px;border-radius:2px;background:var(--gh-accent)}
.gh-logo{font-family:var(--gh-display);font-size:clamp(18px,1.6vw,22px);font-weight:900;letter-spacing:.06em;color:#fff;text-decoration:none;white-space:nowrap}
.gh-main{pointer-events:none}.gh-main>*{pointer-events:auto}
.gh-main{display:flex;flex-direction:column;align-items:center;text-align:center;padding:clamp(48px,10vh,110px) 20px 90px}
.gh-title{position:relative;margin:0;font-family:var(--gh-display);font-weight:900;font-size:clamp(56px,9.2vw,132px);line-height:.9;letter-spacing:-.01em;text-transform:uppercase;text-shadow:0 4px 30px rgba(20,10,40,.55)}
.gh-title span{display:block}
.gh-swoosh{position:absolute;left:-2%;bottom:-.24em;width:104%;height:.3em;overflow:visible}
.gh-sparks{position:absolute;right:-.42em;top:-.18em;width:.5em;height:.5em;overflow:visible}
.gh-tag{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px 18px;margin:clamp(34px,5vh,52px) 0 0;padding:0;list-style:none;font-size:clamp(14px,1.3vw,18px);font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:var(--gh-ink);text-shadow:0 1px 2px rgba(20,10,40,.9),0 0 18px rgba(20,10,40,.85)}
.gh-tag li+li::before{content:"";display:inline-block;width:6px;height:6px;margin:0 18px 2px 0;border-radius:50%;background:var(--gh-accent);vertical-align:middle}
.gh-cta{display:inline-flex;align-items:center;gap:14px;margin-top:36px;height:64px;padding:0 34px 0 30px;border-radius:999px;background:linear-gradient(180deg,#FF6A32,var(--gh-cta));color:#fff;font-size:17px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;text-decoration:none;box-shadow:0 0 0 1px rgba(255,180,120,.4) inset,0 0 36px -2px rgba(255,90,30,.75),0 12px 30px -10px rgba(255,80,20,.8);transition:transform .15s,box-shadow .15s}
.gh-cta:hover{transform:translateY(-2px);box-shadow:0 0 0 1px rgba(255,200,140,.5) inset,0 0 48px 0 rgba(255,100,40,.9),0 16px 36px -10px rgba(255,80,20,.9)}
.gh-cta .gh-arrow{transition:transform .15s}.gh-cta:hover .gh-arrow{transform:translateX(3px)}
.gh-hero a:focus-visible{outline:2px solid var(--gh-accent);outline-offset:4px}
@media (max-width:760px){.gh-nav{grid-template-columns:1fr;justify-items:center;padding-top:22px}.gh-side{display:none}.gh-main{padding-top:56px}.gh-cta{height:56px;font-size:15px;padding:0 26px 0 22px}.gh-sparks{right:-.2em;top:-.3em}}
@media (prefers-reduced-motion:reduce){.gh-cta,.gh-cta .gh-arrow,.gh-side a{transition:none}}
`;

export default function GalleonHero({
  brand = "LOGO_TYPE",
  links = [{ label: "Studios", href: "#studios" }, { label: "About", href: "#about" }, { label: "News", href: "#news" }, { label: "Support", href: "#support" }],
  current = "About",
  title = ["Play", "Beyond", "Ordinary"],
  tagline = ["Games", "Worlds", "Experiences"],
  cta = { label: "Our games", href: "#games" },
  scene,
}: GalleonHeroProps) {
  const half = Math.ceil(links.length / 2);
  const side = (list: Link[]) => (
    <ul className="gh-side">
      {list.map((l) => (
        <li key={l.label}><a href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</a></li>
      ))}
    </ul>
  );
  return (
    <section className="gh-hero" aria-labelledby="gh-title">
      <style>{CSS}</style>
      <div className="gh-bg"><GalleonCove className="gh-scene" {...scene} /></div>
      <div className="gh-veil" aria-hidden="true" />

      <nav className="gh-nav" aria-label="Main">
        {side(links.slice(0, half))}
        <a className="gh-logo" href="#">{brand}</a>
        {side(links.slice(half))}
      </nav>

      <div className="gh-main">
        <h1 className="gh-title" id="gh-title">
          {title.map((line, i) => <span key={i}>{line}</span>)}
          <svg className="gh-swoosh" viewBox="0 0 300 30" preserveAspectRatio="none" aria-hidden="true">
            <path d="M6 22C70 8 170 4 294 12C200 10 110 14 40 26Z" fill="var(--gh-accent)" />
          </svg>
          <svg className="gh-sparks" viewBox="0 0 40 40" aria-hidden="true">
            <g stroke="var(--gh-accent)" strokeWidth="5" strokeLinecap="round"><path d="M8 30 14 22" /><path d="M18 26 30 12" /><path d="M24 34 34 28" /></g>
          </svg>
        </h1>
        <ul className="gh-tag" aria-label="What we make">
          {tagline.map((w) => <li key={w}>{w}</li>)}
        </ul>
        <a className="gh-cta" href={cta.href}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6.5 7h11a4 4 0 0 1 3.9 4.9l-1.1 5a2.6 2.6 0 0 1-4.5 1.2L14 16h-4l-1.8 2.1a2.6 2.6 0 0 1-4.5-1.2l-1.1-5A4 4 0 0 1 6.5 7Z" />
            <path d="M7.5 10v3M6 11.5h3" /><circle cx="15.5" cy="10.8" r=".6" fill="currentColor" /><circle cx="17.3" cy="12.6" r=".6" fill="currentColor" />
          </svg>
          {cta.label}
          <svg className="gh-arrow" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </a>
      </div>
    </section>
  );
}
