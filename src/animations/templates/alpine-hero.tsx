import AlpineMeadow, { type AlpineMeadowProps } from "../pieces/alpine-meadow";
// AsciiUI · Alpine hero · https://asciiui.site/templates/alpine-hero
// MIT licence. Free for personal and commercial use. No credit needed.

// A quiet, full-height hero with almost nothing on it: one short headline, two lines of text and a single button in
// the open sky of the Alpine meadow scene. It has no navigation, so it fits a page that already has one. Plain CSS in
// a <style> tag (every class starts with "al-"), so it needs no CSS framework. Change the words and links with props;
// the colours are CSS variables on .al-hero.

type Link = { label: string; href: string };

export type AlpineHeroProps = {
  title?: string;
  /** A line break (\n) shows as one. */
  lede?: string;
  cta?: Link;
  /** Props for the scene behind: wind, sky colour. */
  scene?: Partial<AlpineMeadowProps>;
};

const CSS = `
.al-hero{--al-paper:#F6E9E6;--al-ink:#11131F;--al-ink-2:#4F5262;--al-accent:#11131F;--al-line:rgba(17,19,31,.2);--al-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--al-u:clamp(9px,min(1vw,1.6svh),22px);
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(640px,100svh,1400px);display:flex;flex-direction:column;background:var(--al-paper);color:var(--al-ink);font-family:var(--al-sans);-webkit-font-smoothing:antialiased}
.al-hero *{box-sizing:border-box}
/* The scene, its veil, the words, then its Pause button: the button stays in reach, and the pointer reaches the scene between the words. */
.al-hero>*{position:relative;z-index:1}
.al-bg,.al-veil{position:absolute;inset:0;z-index:auto}.al-scene{height:100%}
.al-bg button[aria-label$=" animation"]{background:rgba(20,24,20,.7)!important;color:#fff!important;border:1px solid rgba(255,255,255,.3)!important;z-index:2!important;border-radius:999px!important;padding:5px 12px!important}
.al-veil{pointer-events:none;background:radial-gradient(ellipse 36% 34% at 51% 38%,rgba(250,238,234,.72),rgba(250,238,234,0) 98%)}
.al-main{pointer-events:none}.al-main>*{pointer-events:auto}
.al-nav{z-index:3;display:flex;align-items:center;width:100%;max-width:calc(var(--al-u)*100);margin:0 auto;padding:calc(var(--al-u)*1.5) max(20px,calc(var(--al-u)*4.4)) 0}
.al-brand{display:inline-flex;align-items:center;gap:10px;color:inherit;font-weight:700;text-decoration:none;white-space:nowrap}
.al-links{margin:0;padding:0;list-style:none}
.al-links{display:flex;align-items:center}
.al-links a{display:inline-flex;align-items:center;gap:7px;color:inherit;text-decoration:none;white-space:nowrap;transition:color .15s,background-color .15s}
.al-btn{display:inline-flex;align-items:center;justify-content:center;gap:11px;height:max(46px,calc(var(--al-u)*3.8));padding:0 calc(var(--al-u)*2);border:1px solid transparent;border-radius:999px;font-size:max(15px,calc(var(--al-u)*1.2));font-weight:600;text-decoration:none;white-space:nowrap;transition:transform .15s,background-color .15s,border-color .15s}
.al-btn:hover{transform:translateY(-1px)}
.al-btn svg{flex:none;transition:transform .15s}.al-btn:hover svg:last-child:not(:first-child){transform:translateX(3px)}
.al-hero :is(a,button,summary,input,select):focus-visible{outline:2px solid var(--al-accent);outline-offset:3px}
.al-main{flex:1;display:flex;flex-direction:column;align-items:center;width:100%;padding:calc(var(--al-u)*13.4) 20px calc(var(--al-u)*20);text-align:center}
.al-title{margin:0;font-weight:600;font-size:calc(var(--al-u)*5.6);line-height:1.05;letter-spacing:-.028em}
.al-lede{white-space:pre-line;margin:calc(var(--al-u)*1.2) 0 0;font-size:max(17px,calc(var(--al-u)*1.62));font-weight:500;line-height:1.42;color:var(--al-ink-2);text-wrap:balance}
.al-solid{height:max(52px,calc(var(--al-u)*4.2));margin-top:calc(var(--al-u)*2.2);padding:0 calc(var(--al-u)*2.9);background:#1C1D22;color:#fff;font-size:max(17px,calc(var(--al-u)*1.45));font-weight:500;box-shadow:0 18px 34px -10px rgba(40,24,30,.5)}.al-solid:hover{background:#33353D}
@media (max-width:640px){.al-main{padding-top:16svh}.al-title{font-size:clamp(38px,11.4vw,54px)}.al-veil{background:radial-gradient(ellipse 90% 30% at 50% 28%,rgba(250,238,234,.8),rgba(250,238,234,0) 98%)}}
@media (max-width:1000px){.al-nav,.al-main{padding-inline:max(20px,3vw)}.al-nav{gap:10px}.al-brand{margin-right:auto}.al-nav .al-btn+.al-btn{margin-left:0}}
@media (prefers-reduced-motion:reduce){.al-hero :is(a,button,svg){transition:none}.al-btn:hover,.al-btn:hover svg{transform:none!important}}
`;

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

export default function AlpineHero({
  title = "Design with ease.",
  lede = "Design smarter with AI that understands you,\nso you can take a breath.",
  cta = { label: "Get started", href: "#start" },
  scene,
}: AlpineHeroProps) {
  return (
    <section className="al-hero" aria-labelledby="al-title">
      <style>{CSS}</style>
      <div className="al-bg"><AlpineMeadow className="al-scene" safeArea={{ x: 32, y: 22, w: 38, h: 32 }} {...scene} /></div>
      <div className="al-veil" aria-hidden="true" />

      <div className="al-main">
        <h1 className="al-title" id="al-title">{title}</h1>
        <p className="al-lede">{lede}</p>
        <a className="al-btn al-solid" href={cta.href}>{cta.label}<Arrow /></a>
      </div>
    </section>
  );
}
