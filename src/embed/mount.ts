// What every /v1/pieces/<name>.js exports: mount(), which renders the piece (its own source file, unchanged) into the
// <ascii-piece> element. The script build aliases react to preact/compat, a small React-compatible renderer, so the
// same file that the site previews and the registry installs runs here, with no React on the page.
import { createElement, type ComponentType } from "react";
import { createRoot } from "react-dom/client";

export type Mounted = { update(props: Record<string, unknown>, slotted: boolean): void; unmount(): void };
export type Mount = (container: Element, props: Record<string, unknown>, slotted: boolean, assets: string) => Mounted;

/** A mount() for one piece. Its demo media (/media/…) is read from asciiui.site, not the page's own site. */
export function mounter(Component: ComponentType<Record<string, unknown>>, defaults: Record<string, unknown>): Mount {
  return (container, props, slotted, assets) => {
    const root = createRoot(container);
    const demo = typeof defaults.src === "string" && defaults.src.startsWith("/") ? new URL(defaults.src, assets).href : undefined;
    const render = (p: Record<string, unknown>, s: boolean) =>
      root.render(createElement(Component, { ...(demo && p.src === undefined ? { src: demo } : {}), ...p }, s ? createElement("slot") : undefined));
    render(props, slotted);
    return { update: render, unmount: () => root.unmount() };
  };
}
