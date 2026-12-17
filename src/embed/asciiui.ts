// <ascii-piece>: an AsciiUI animation or component on any website, from one script tag. Built to public/v1/asciiui.js by
// scripts/embed.ts (Vite library mode). This file is the whole loader: it holds no piece code and no engine; it loads
// /v1/pieces/<name>.js the first time a piece with that name connects. Versioned path: never a breaking change under v1.
//
//   <script type="module" src="https://asciiui.site/v1/asciiui.js"></script>
//   <ascii-piece name="medusa" preset="specimen"></ascii-piece>

import type { Mount, Mounted } from "./mount";

/** Name → aspect ratio, written in at build time from each piece's meta (keeps the box from jumping while it loads). Components: "". */
declare const __ASCIIUI_PIECES__: Record<string, string>;
const PIECES = __ASCIIUI_PIECES__;
const BASE = new URL(/* @vite-ignore */ ".", import.meta.url);
const loads = new Map<string, Promise<{ mount: Mount }>>();
const load = (name: string) => {
  if (!loads.has(name)) loads.set(name, import(/* @vite-ignore */ new URL(`pieces/${name}.js`, BASE).href));
  return loads.get(name)!;
};

const ATTRS = ["name", "preset", "palette", "color", "speed", "cols", "glow", "paused", "src", "text", "transparent", "fill", "props"] as const;
const CSS = `:host{display:block;position:relative}:host([hidden]){display:none}:host([fill]){height:100%}
[part=stage]{width:100%}
:host([fill]) [part=stage],:host([fill]) [part=stage]>*{height:100%}
:host([transparent]) [part=stage]>*{background:transparent!important}`;

const json = (v: string) => { try { return JSON.parse(v); } catch { return undefined; } };
const num = (v: string | null) => (v === null || v.trim() === "" || !Number.isFinite(Number(v)) ? undefined : Number(v));

class AsciiPiece extends HTMLElement {
  static observedAttributes = ATTRS;
  private stage: HTMLDivElement | null = null;
  private mounted: Mounted | null = null;
  private loading = "";

  /** The piece's props, read from the attributes. Anything else a piece takes goes in props='{"…": …}'. */
  props(): Record<string, unknown> {
    const a = (k: string) => this.getAttribute(k);
    const palette = a("palette"), cols = a("cols"), paused = a("paused");
    const own: Record<string, unknown> = {
      preset: a("preset") ?? undefined,
      palette: palette === null ? undefined : /^[[{]/.test(palette.trim()) ? json(palette) : palette,
      color: a("color") ?? undefined,
      speed: num(a("speed")),
      cols: cols === null ? undefined : cols === "auto" ? "auto" : num(cols),
      glow: num(a("glow")),
      paused: paused === null || paused === "false" ? undefined : true,
      src: a("src") ?? undefined,
      text: a("text") ?? undefined,
      // No background: the page shows through, and on a light page the glyphs turn to dark ink.
      transparent: this.hasAttribute("transparent") && this.getAttribute("transparent") !== "false" ? true : undefined,
      // A filled box sizes the piece; a className tells it not to keep its own aspect ratio.
      className: this.hasAttribute("fill") ? "asciiui-fill" : undefined,
    };
    for (const k of Object.keys(own)) if (own[k] === undefined) delete own[k];
    // An attribute that is set wins over the same key in props; one that is not set leaves props alone.
    const extra = json(a("props") ?? "");
    return { ...(extra && typeof extra === "object" && !Array.isArray(extra) ? extra : {}), ...own };
  }

  /** Light-DOM content (a hero's headline) is passed to the piece through a <slot>. */
  private slotted() { return [...this.childNodes].some((n) => n.nodeType === 1 || (n.nodeType === 3 && n.textContent!.trim())); }

  connectedCallback() {
    if (!this.shadowRoot) {
      const root = this.attachShadow({ mode: "open" });
      const style = document.createElement("style");
      style.textContent = CSS;
      this.stage = document.createElement("div");
      this.stage.setAttribute("part", "stage");
      root.append(style, this.stage);
    }
    this.start();
  }

  disconnectedCallback() {
    this.mounted?.unmount();
    this.mounted = null;
    this.loading = "";
  }

  attributeChangedCallback(attr: string, before: string | null, after: string | null) {
    if (before === after || !this.isConnected) return;
    if (attr === "name") { this.disconnectedCallback(); this.start(); return; }
    this.mounted?.update(this.props(), this.slotted());
  }

  private start() {
    const name = this.getAttribute("name") ?? "";
    if (this.mounted || this.loading === name || !this.stage) return;
    if (!(name in PIECES)) { console.warn(`<ascii-piece>: no piece named "${name}". Pieces: ${Object.keys(PIECES).join(", ")}`); return; }
    this.loading = name;
    // Hold the piece's shape while its code loads, unless the page sizes the box.
    if (!this.hasAttribute("fill") && PIECES[name]) this.stage.style.aspectRatio = PIECES[name];
    load(name).then(({ mount }) => {
      if (this.loading !== name || !this.isConnected || !this.stage) return;
      this.stage.style.aspectRatio = "";
      this.mounted = mount(this.stage, this.props(), this.slotted(), BASE.origin);
      this.loading = "";
    }, (e) => { this.loading = ""; console.error(`<ascii-piece>: could not load "${name}"`, e); });
  }
}

if (!customElements.get("ascii-piece")) customElements.define("ascii-piece", AsciiPiece);
