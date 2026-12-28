import SheepHill, { type SheepHillProps } from "../pieces/sheep-hill";
// AsciiUI · Flock hero · https://asciiui.site/templates/flock-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A full hero section for an art studio, shop or journal: a serif logo with a leaf, small capital links and a cart, an
// eyebrow between rules, a large italic serif headline with a painted underline, a pitch, a button and a tag line,
// over the Sheep hill scene on cream paper. Plain CSS in a <style> tag (every class starts with "fk-"), so it needs no
// CSS framework. Change the words and links with props; the colours are CSS variables on .fk-hero.

type Link = { label: string; href: string };

export type FlockHeroProps = {
  brand?: string;
  /** Navigation links, shown in small capitals. */
  links?: Link[];
  /** The number on the cart; null hides the cart. */
  cart?: number | null;
  eyebrow?: string;
  /** The headline, one string per line; the last line gets the painted underline. */
  title?: string[];
  lede?: string;
  cta?: Link;
  /** The small line under the button, words separated by slashes. Empty hides it. */
  tags?: string[];
  /** Props for the scene behind: grazing, breeze, paper colour. */
  scene?: Partial<SheepHillProps>;
};

const CSS = `
.fk-hero{--fk-paper:#F6EFE2;--fk-ink:#2A2A22;--fk-ink-2:#5E5A4E;--fk-accent:#4E5A2A;--fk-line:rgba(42,42,34,.22);--fk-serif:"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif;--fk-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,980px);display:flex;flex-direction:column;background:var(--fk-paper);color:var(--fk-ink);font-family:var(--fk-sans)}
.fk-hero>*{position:relative;z-index:1}
.fk-bg{position:absolute;inset:0;z-index:auto}.fk-scene{height:100%}
.fk-bg button[aria-label$=" animation"]{z-index:2!important;background:rgba(246,239,226,.86)!important;color:var(--fk-ink)!important;border:1px solid var(--fk-line)!important;border-radius:999px!important;padding:5px 12px!important}
.fk-veil{position:absolute;inset:0;z-index:auto;pointer-events:none;background:radial-gradient(ellipse 42% 58% at 20% 54%,rgba(246,239,226,.9),rgba(246,239,226,0) 90%)}
.fk-nav{display:flex;align-items:center;gap:24px;width:100%;max-width:1440px;margin:0 auto;padding:26px clamp(20px,4vw,64px) 0;box-sizing:border-box}
.fk-brand{display:inline-flex;align-items:center;gap:8px;color:inherit;font-family:var(--fk-serif);font-size:28px;font-weight:600;text-decoration:none}
.fk-brand svg{color:var(--fk-accent)}
.fk-nav>nav{flex:1;display:flex;justify-content:center}
.fk-links{display:flex;gap:clamp(16px,3vw,44px);margin:0;padding:0;list-style:none}
.fk-links a{color:var(--fk-ink);font-family:var(--fk-serif);font-size:14px;letter-spacing:.16em;text-transform:uppercase;text-decoration:none;padding:6px 0;border-bottom:1px solid transparent;transition:border-color .15s}
.fk-links a:hover{border-color:currentColor}
.fk-cart{position:relative;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;color:inherit}
.fk-cart b{position:absolute;top:4px;right:2px;min-width:18px;height:18px;border-radius:999px;background:var(--fk-accent);color:var(--fk-paper);font-size:11px;line-height:18px;text-align:center}
.fk-main{pointer-events:none}.fk-main>*{pointer-events:auto}
.fk-main{flex:1;display:flex;align-items:center;width:100%;max-width:1440px;margin:0 auto;padding:32px clamp(20px,4vw,64px) 56px;box-sizing:border-box}
.fk-copy{max-width:600px}
.fk-eyebrow{display:flex;align-items:center;gap:14px;margin:0 0 22px;font-family:var(--fk-serif);font-size:14px;letter-spacing:.24em;text-transform:uppercase;color:var(--fk-ink-2)}
.fk-eyebrow::before,.fk-eyebrow::after{content:"";width:36px;height:1px;background:currentColor}
.fk-title{margin:0;font-family:var(--fk-serif);font-style:italic;font-weight:500;font-size:clamp(54px,7.4vw,118px);line-height:.98;letter-spacing:-.015em}
.fk-title span{display:block}
.fk-title span:last-child{position:relative;width:fit-content}
.fk-title span:last-child svg{position:absolute;left:2%;right:0;bottom:-.14em;width:96%;height:.22em;color:var(--fk-accent)}
.fk-lede{max-width:24em;margin:30px 0 0;font-size:clamp(16px,1.3vw,19px);line-height:1.6;color:var(--fk-ink-2)}
.fk-btn{display:inline-flex;align-items:center;gap:12px;height:54px;margin-top:32px;padding:0 30px;border-radius:999px;background:var(--fk-accent);color:var(--fk-paper);font-size:14px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;text-decoration:none;transition:transform .15s,background-color .15s}
.fk-btn:hover{transform:translateY(-1px);background:#3E4820}
.fk-btn svg{transition:transform .15s}.fk-btn:hover svg{transform:translateX(3px)}
.fk-tags{display:flex;align-items:center;gap:14px;margin:30px 0 0;font-family:var(--fk-serif);font-size:13px;letter-spacing:.2em;text-transform:uppercase;color:var(--fk-ink-2)}
.fk-tags::before{content:"";width:48px;height:1px;background:currentColor}
.fk-hero a:focus-visible{outline:2px solid var(--fk-accent);outline-offset:3px}
@media (max-width:1000px){.fk-links{display:none}.fk-nav>nav{flex:0}.fk-nav{justify-content:space-between}}
@media (max-width:640px){.fk-veil{background:linear-gradient(180deg,rgba(246,239,226,.2),rgba(246,239,226,.72) 30%,rgba(246,239,226,.56))}.fk-btn{height:48px;padding:0 22px}.fk-title{font-size:clamp(48px,14vw,66px)}.fk-tags{letter-spacing:.14em}}
@media (prefers-reduced-motion:reduce){.fk-btn,.fk-btn svg,.fk-links a{transition:none}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

export default function FlockHero({
  brand = "Acme & Co.",
  links = [{ label: "About", href: "#about" }, { label: "Shop", href: "#shop" }, { label: "Journal", href: "#journal" }, { label: "Studio", href: "#studio" }, { label: "Contact", href: "#contact" }],
  cart = 0,
  eyebrow = "Creative studio",
  title = ["Create from", "the heart."],
  lede = "Find beauty in the little things. Make art, live simply, stay curious.",
  cta = { label: "Join the flock", href: "#join" },
  tags = ["Art", "Nature", "Simple living"],
  scene,
}: FlockHeroProps) {
  return (
    <section className="fk-hero" aria-labelledby="fk-title">
      <style>{CSS}</style>
      <div className="fk-bg"><SheepHill className="fk-scene" safeArea={{ x: 3, y: 18, w: 42, h: 72 }} {...scene} /></div>
      <div className="fk-veil" aria-hidden="true" />

      <header className="fk-nav">
        <a className="fk-brand" href="#">
          {brand}
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20 4C9 4 4 9 4 17c0 1 .1 2 .3 3 1-4 4-8 9-10-4 3-6.5 6.5-7.6 10.5C14 20 20 15 20 4Z" /></svg>
        </a>
        <nav aria-label="Main">
          <ul className="fk-links">
            {links.map((l) => <li key={l.label}><a href={l.href}>{l.label}</a></li>)}
          </ul>
        </nav>
        {cart !== null && (
          <a className="fk-cart" href="#cart" aria-label={`Cart, ${cart} item${cart === 1 ? "" : "s"}`}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 8h14l-1.2 12H6.2Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
            <b aria-hidden="true">{cart}</b>
          </a>
        )}
      </header>

      <div className="fk-main">
        <div className="fk-copy">
          <p className="fk-eyebrow">{eyebrow}</p>
          <h1 className="fk-title" id="fk-title">
            {title.map((line, i) => (
              <span key={line}>
                {line}
                {i === title.length - 1 && <svg viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true"><path d="M4 13C70 6 160 4 296 9" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" /></svg>}
              </span>
            ))}
          </h1>
          <p className="fk-lede">{lede}</p>
          <a className="fk-btn" href={cta.href}>{cta.label}<Arrow /></a>
          {tags.length > 0 && <p className="fk-tags">{tags.join(" / ")}</p>}
        </div>
      </div>
    </section>
  );
}
