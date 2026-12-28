import SnackPodium, { type SnackPodiumProps } from "../pieces/snack-podium";
// AsciiUI · Podium hero · https://asciiui.site/templates/podium-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section for a product line-up: a logo, a pill group of links, an offer pill, a bag button and a dark
// action, then a huge bold product name with leaf flourishes, a spaced tagline and a call to action, over the Snack
// podium scene. Plain CSS in a <style> tag (every class starts with "ph-"), so it needs no CSS framework. Change the
// words and links with props; the colours are CSS variables on .ph-hero.

type Link = { label: string; href: string };

export type PodiumHeroProps = {
  brand?: string;
  /** Navigation links; the one whose label matches current is shown as the current page. */
  links?: Link[];
  current?: string;
  /** The outlined pill before the bag button. Leave out to hide it. */
  offer?: Link | null;
  bagHref?: string;
  /** The dark button at the right of the navigation. */
  action?: Link;
  title?: string;
  tagline?: string;
  cta?: Link;
  /** Props for the scene behind: float, shine, backdrop colour. */
  scene?: Partial<SnackPodiumProps>;
};

const CSS = `
.ph-hero{--ph-backdrop:#D8CBEC;--ph-ink:#22132E;--ph-ink-2:#3E2E4E;--ph-glass:rgba(255,255,255,.55);--ph-display:ui-rounded,"SF Pro Rounded","Arial Rounded MT Bold","Nunito",system-ui,sans-serif;--ph-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,980px);display:flex;flex-direction:column;background:var(--ph-backdrop);color:var(--ph-ink);font-family:var(--ph-sans)}
.ph-hero>*{position:relative;z-index:1}
.ph-bg{position:absolute;inset:0;z-index:auto}.ph-scene{height:100%}
.ph-bg button[aria-label$=" animation"]{z-index:2!important;background:rgba(255,255,255,.7)!important;color:var(--ph-ink)!important;border:1px solid rgba(34,19,46,.16)!important;border-radius:999px!important;padding:5px 12px!important}
.ph-veil{position:absolute;inset:0;z-index:auto;pointer-events:none;background:radial-gradient(ellipse 34% 18% at 50% 84%,rgba(216,203,236,.78),rgba(216,203,236,0) 90%)}
.ph-nav{display:flex;align-items:center;gap:20px;width:100%;max-width:1480px;margin:0 auto;padding:18px clamp(20px,4vw,64px) 0;box-sizing:border-box}
.ph-brand{display:inline-flex;align-items:center;gap:14px;color:inherit;font-size:22px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;text-decoration:none}
.ph-brand sup{font-size:9px;margin-left:-8px}
.ph-logo{display:inline-grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--ph-ink);color:#fff}
.ph-nav>nav{flex:1;display:flex;justify-content:center}
.ph-links{display:flex;gap:2px;margin:0;padding:4px;list-style:none;border-radius:999px;background:var(--ph-glass);box-shadow:inset 0 0 0 1px rgba(255,255,255,.7);backdrop-filter:blur(8px)}
.ph-links a{display:inline-flex;align-items:center;height:40px;padding:0 26px;border-radius:999px;color:var(--ph-ink-2);font-size:17px;font-weight:500;text-decoration:none;transition:background-color .15s}
.ph-links a:hover{background:rgba(255,255,255,.5)}
.ph-links a[aria-current=page]{background:#fff;color:var(--ph-ink)}
.ph-right{display:flex;align-items:center;gap:12px}
.ph-pill{display:inline-flex;align-items:center;justify-content:center;height:48px;min-width:48px;padding:0 20px;border-radius:999px;background:var(--ph-glass);box-shadow:inset 0 0 0 1px rgba(255,255,255,.8);color:inherit;font-size:16px;font-weight:600;text-decoration:none;transition:background-color .15s;box-sizing:border-box}
.ph-pill:hover{background:rgba(255,255,255,.8)}
.ph-pill.ph-icon{padding:0}
.ph-dark{display:inline-flex;align-items:center;gap:12px;height:52px;padding:0 28px;border-radius:999px;background:var(--ph-ink);color:#fff;font-size:18px;font-weight:600;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s}
.ph-dark:hover{transform:translateY(-1px);background:#3A2250}
.ph-main{pointer-events:none}.ph-main>*{pointer-events:auto}
.ph-main{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;text-align:center;padding:0 20px clamp(34px,5vh,56px)}
.ph-title{display:flex;align-items:center;gap:.25em;margin:0;font-family:var(--ph-display);font-weight:900;font-size:clamp(54px,8vw,124px);line-height:.95;letter-spacing:.01em;text-transform:uppercase}
.ph-title svg{width:.34em;height:.34em;flex:none;color:var(--ph-ink-2);opacity:.75}
.ph-tag{margin:18px 0 0;font-size:clamp(13px,1.3vw,18px);font-weight:600;letter-spacing:.38em;text-transform:uppercase}
.ph-cta{margin-top:30px;height:60px;padding:0 44px}
.ph-cta svg{transition:transform .15s}.ph-cta:hover svg{transform:translateX(3px)}
.ph-hero a:focus-visible{outline:2px solid var(--ph-ink);outline-offset:3px}
@media (max-width:1000px){.ph-links{display:none}.ph-nav>nav{flex:0}.ph-nav{justify-content:space-between}}
@media (max-width:640px){.ph-pill:not(.ph-icon){display:none}.ph-brand{font-size:18px}.ph-dark{height:44px;padding:0 18px;font-size:15px}.ph-tag{letter-spacing:.22em}.ph-cta{height:54px;padding:0 30px}.ph-title{font-size:clamp(44px,14vw,60px)}.ph-title svg{display:none}}
@media (prefers-reduced-motion:reduce){.ph-dark,.ph-cta svg,.ph-pill,.ph-links a{transition:none}}
`;

const Sprig = ({ flip = false }: { flip?: boolean }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={flip ? { transform: "scaleX(-1)" } : undefined}><path d="M2 12c6-8 14-8 20-6-5 1-9 4-12 8 3-1 7-1 10 1-6 2-13 2-18-3Z" /></svg>
);

export default function PodiumHero({
  brand = "Acme",
  links = [{ label: "Flavors", href: "#flavors" }, { label: "Inside", href: "#inside" }, { label: "Shop", href: "#shop" }, { label: "Range", href: "#range" }],
  current = "Flavors",
  offer = { label: "% OFF", href: "#offer" },
  bagHref = "#bag",
  action = { label: "First dibs", href: "#first" },
  title = "Berry Oat",
  tagline = "Plant protein bars for every mood",
  cta = { label: "Explore Flavors", href: "#flavors" },
  scene,
}: PodiumHeroProps) {
  return (
    <section className="ph-hero" aria-labelledby="ph-title">
      <style>{CSS}</style>
      <div className="ph-bg"><SnackPodium className="ph-scene" safeArea={{ x: 24, y: 72, w: 52, h: 26 }} {...scene} /></div>
      <div className="ph-veil" aria-hidden="true" />

      <header className="ph-nav">
        <a className="ph-brand" href="#">
          <span className="ph-logo" aria-hidden="true"><svg width="24" height="18" viewBox="0 0 24 18" fill="currentColor"><path d="M0 18 8 4l4 6 3-4 9 12Z" /><path d="M8 4 6.5 6.6 8 6l1.5.6Z" fill="var(--ph-ink)" /></svg></span>
          {brand}<sup aria-hidden="true">®</sup>
        </a>
        <nav aria-label="Main">
          <ul className="ph-links">
            {links.map((l) => (
              <li key={l.label}><a href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</a></li>
            ))}
          </ul>
        </nav>
        <div className="ph-right">
          {offer && <a className="ph-pill" href={offer.href}>{offer.label}</a>}
          <a className="ph-pill ph-icon" href={bagHref} aria-label="Bag">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M5 8h14l-1 13H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
          </a>
          <a className="ph-dark" href={action.href}>{action.label}</a>
        </div>
      </header>

      <div className="ph-main">
        <h1 className="ph-title" id="ph-title"><Sprig />{title}<Sprig flip /></h1>
        <p className="ph-tag">{tagline}</p>
        <a className="ph-dark ph-cta" href={cta.href}>
          {cta.label}
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </a>
      </div>
    </section>
  );
}
