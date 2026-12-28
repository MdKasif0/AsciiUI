import KoiSun, { type KoiSunProps } from "../pieces/koi-sun";
// AsciiUI · Koi hero · https://asciiui.site/templates/koi-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section for a gallery, shop or studio with a Japanese feel: a round red logo, links with the current one
// in a pill, an eyebrow after a red rule, a serif headline whose last word is red italic, a pitch, a button and a play
// link, over the Koi sun scene on warm paper. Plain CSS in a <style> tag (every class starts with "ko-"), so it needs
// no CSS framework. Change the words and links with props; the colours are CSS variables on .ko-hero.

type Link = { label: string; href: string };

export type KoiHeroProps = {
  brand?: string;
  /** Navigation links; the one whose label matches current is shown in a pill. */
  links?: Link[];
  current?: string;
  eyebrow?: string;
  /** The headline: the first part in ink, then the accent word in red italic. */
  title?: string;
  accent?: string;
  lede?: string;
  cta?: Link;
  /** The play link beside the button; null hides it. */
  story?: Link | null;
  /** Props for the scene behind: swim, petals, paper colour. */
  scene?: Partial<KoiSunProps>;
};

const CSS = `
.ko-hero{--ko-paper:#F7EEE8;--ko-ink:#1E1A1A;--ko-ink-2:#5C5250;--ko-accent:#D3262A;--ko-line:rgba(30,26,26,.18);--ko-serif:"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;--ko-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,980px);display:flex;flex-direction:column;background:var(--ko-paper);color:var(--ko-ink);font-family:var(--ko-sans)}
.ko-hero>*{position:relative;z-index:1}
.ko-bg{position:absolute;inset:0;z-index:auto}.ko-scene{height:100%}
.ko-bg button[aria-label$=" animation"]{z-index:2!important;background:rgba(247,238,232,.86)!important;color:var(--ko-ink)!important;border:1px solid var(--ko-line)!important;border-radius:999px!important;padding:5px 12px!important}
.ko-veil{position:absolute;inset:0;z-index:auto;pointer-events:none;background:radial-gradient(ellipse 44% 58% at 20% 52%,rgba(247,238,232,.92),rgba(247,238,232,0) 90%)}
.ko-nav{display:flex;align-items:center;gap:24px;width:100%;max-width:1440px;margin:0 auto;padding:24px clamp(20px,4vw,64px) 0;box-sizing:border-box}
.ko-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-size:20px;font-weight:700;text-decoration:none}
.ko-brand svg{color:var(--ko-accent)}
.ko-nav>nav{flex:1;display:flex;justify-content:flex-end}
.ko-links{display:flex;gap:4px;margin:0;padding:6px;list-style:none;border:1px solid var(--ko-line);border-radius:999px;background:rgba(255,255,255,.4)}
.ko-links a{display:inline-flex;align-items:center;height:38px;padding:0 18px;border-radius:999px;color:var(--ko-ink-2);font-size:15px;font-weight:500;text-decoration:none;transition:background-color .15s,color .15s}
.ko-links a:hover{color:var(--ko-ink)}
.ko-links a[aria-current=page]{background:var(--ko-ink);color:var(--ko-paper)}
.ko-main{pointer-events:none}.ko-main>*{pointer-events:auto}
.ko-main{flex:1;display:flex;align-items:center;width:100%;max-width:1440px;margin:0 auto;padding:32px clamp(20px,4vw,64px) 56px;box-sizing:border-box}
.ko-copy{max-width:600px}
.ko-eyebrow{display:flex;align-items:center;gap:14px;margin:0 0 22px;font-size:13px;font-weight:600;letter-spacing:.22em;text-transform:uppercase;color:var(--ko-ink-2)}
.ko-eyebrow::before{content:"";width:40px;height:2px;background:var(--ko-accent)}
.ko-title{margin:0;font-family:var(--ko-serif);font-weight:500;font-size:clamp(54px,7.2vw,112px);line-height:1;letter-spacing:-.02em}
.ko-title em{color:var(--ko-accent)}
.ko-lede{max-width:24em;margin:26px 0 0;font-size:clamp(16px,1.3vw,19px);line-height:1.6;color:var(--ko-ink-2)}
.ko-actions{display:flex;flex-wrap:wrap;align-items:center;gap:14px;margin-top:32px}
.ko-btn{display:inline-flex;align-items:center;gap:12px;height:52px;padding:0 28px;border-radius:999px;background:var(--ko-accent);color:#fff;font-size:16px;font-weight:600;text-decoration:none;transition:transform .15s,background-color .15s}
.ko-btn:hover{transform:translateY(-1px);background:#B81C20}
.ko-btn svg{transition:transform .15s}.ko-btn:hover svg{transform:translateX(3px)}
.ko-ghost{display:inline-flex;align-items:center;gap:10px;height:52px;padding:0 24px;border-radius:999px;border:1px solid rgba(30,26,26,.4);color:inherit;font-size:16px;font-weight:600;text-decoration:none;transition:background-color .15s}
.ko-ghost:hover{background:rgba(30,26,26,.06)}
.ko-ghost svg{color:var(--ko-accent)}
.ko-hero a:focus-visible{outline:2px solid var(--ko-accent);outline-offset:3px}
@media (max-width:1000px){.ko-links{display:none}}
@media (max-width:640px){.ko-veil{background:linear-gradient(180deg,rgba(247,238,232,.3),rgba(247,238,232,.84) 30%,rgba(247,238,232,.7))}.ko-btn,.ko-ghost{height:46px;padding:0 20px;font-size:15px}.ko-title{font-size:clamp(48px,14vw,64px)}}
@media (prefers-reduced-motion:reduce){.ko-btn,.ko-btn svg,.ko-ghost,.ko-links a{transition:none}}
`;

export default function KoiHero({
  brand = "Acme Studio",
  links = [{ label: "Home", href: "#" }, { label: "About", href: "#about" }, { label: "Service", href: "#service" }, { label: "Contact", href: "#contact" }, { label: "FAQ", href: "#faq" }],
  current = "Home",
  eyebrow = "Japanese art collection",
  title = "Koi in",
  accent = "Bloom",
  lede = "A blend of tradition and creativity, inspired by the timeless beauty of Japanese koi.",
  cta = { label: "Read more", href: "#more" },
  story = { label: "Watch story", href: "#story" },
  scene,
}: KoiHeroProps) {
  return (
    <section className="ko-hero" aria-labelledby="ko-title">
      <style>{CSS}</style>
      <div className="ko-bg"><KoiSun className="ko-scene" safeArea={{ x: 3, y: 18, w: 42, h: 70 }} {...scene} /></div>
      <div className="ko-veil" aria-hidden="true" />

      <header className="ko-nav">
        <a className="ko-brand" href="#">
          <svg width="30" height="30" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><circle cx="16" cy="16" r="13" /><circle cx="16" cy="16" r="6.5" fill="currentColor" stroke="none" /></svg>
          {brand}
        </a>
        <nav aria-label="Main">
          <ul className="ko-links">
            {links.map((l) => <li key={l.label}><a href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</a></li>)}
          </ul>
        </nav>
      </header>

      <div className="ko-main">
        <div className="ko-copy">
          <p className="ko-eyebrow">{eyebrow}</p>
          <h1 className="ko-title" id="ko-title">{title} <em>{accent}</em></h1>
          <p className="ko-lede">{lede}</p>
          <div className="ko-actions">
            <a className="ko-btn" href={cta.href}>
              {cta.label}
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </a>
            {story && (
              <a className="ko-ghost" href={story.href}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5Z" /></svg>
                {story.label}
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
