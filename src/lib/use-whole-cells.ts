import { useLayoutEffect, useState, type CSSProperties, type RefObject } from "react";
import { wholeCells } from "./whole-cells";

/** The stage of a scene that fills `box`: give it `cols`, and its holder FILL, which reads `vars`. */
export const FILL = "[&>*]:h-(--h)! [&>*]:w-(--w)!";

/**
 * A scene from edge to edge, whatever the width: pieces stop at 240 columns by themselves and would leave black sides on
 * a wide screen. `cols` is 0 until the box is measured. `drop`: the share of the height kept free above it on narrow screens;
 * `most`: about how many columns to draw at most, fewer for a heavy scene.
 */
export function useWholeCells(box: RefObject<HTMLElement | null>, drop = 0, most = 240) {
  const [size, setSize] = useState({ cols: 0, wide: true, vars: {} as CSSProperties });
  useLayoutEffect(() => {
    const seen = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = box.current!, wide = w >= 1024, c = wholeCells("dots", w, wide ? h : h * (1 - drop), Math.max(5, w / most));
      setSize({ cols: c.cols, wide, vars: { "--w": `${c.box.width}px`, "--h": `${c.box.height}px` } as CSSProperties });
    });
    seen.observe(box.current!);
    return () => seen.disconnect();
  }, [box, drop, most]);
  return size;
}
