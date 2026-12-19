import { useEffect, type RefObject } from "react";

/**
 * Under reduced motion the engine holds a piece on its poster until the visitor presses the stage's own Play button.
 * Where that button is hidden and ours replaces it (`.own-controls`), this passes our press on: while `on`, it presses
 * the stage's button inside `root`, now and whenever a new stage shows one (its code loaded, or it was made again).
 */
export function useStagePlay(root: RefObject<HTMLElement | null>, on: boolean) {
  useEffect(() => {
    const el = root.current;
    if (!el || !on || !matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const press = () => el.querySelector<HTMLButtonElement>('button[aria-label="Play animation"]')?.click();
    press();
    const mo = new MutationObserver(press);
    mo.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-label"] });
    return () => mo.disconnect();
  }, [root, on]);
}
