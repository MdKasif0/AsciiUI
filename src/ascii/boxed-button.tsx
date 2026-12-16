"use client";

import { Fragment, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from "react";

type Cell = [glyph: string, opacity: number];

/** One <span> per run of equal opacity keeps the DOM small. */
function paint(rows: Cell[][]): ReactNode[] {
  return rows.map((row, y) => {
    const out: ReactNode[] = [];
    let run = "";
    let op = -1;
    const flush = () => {
      if (run) out.push(<span key={out.length} style={{ opacity: op }}>{run}</span>);
      run = "";
    };
    for (const [ch, o] of row) {
      if (o !== op) flush();
      op = o;
      run += ch;
    }
    flush();
    return <Fragment key={y}>{out}{y < rows.length - 1 ? "\n" : null}</Fragment>;
  });
}

// Light frame at rest, heavy frame on hover or focus.
const LIGHT = { tl: "┌", tr: "┐", bl: "└", br: "┘", h: "─", v: "│" };
const HEAVY = { tl: "┏", tr: "┓", bl: "┗", br: "┛", h: "━", v: "┃" };

export type BoxedButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "color"> & {
  label?: string;
  color?: string;
  className?: string;
};

/**
 * A real <button> drawn as a box sitting on a dithered offset shadow.
 * Hover and focus thicken the frame; pressing pushes the box down onto its shadow.
 */
export default function BoxedButton({ label = "Get started", color = "currentColor", className, type = "button", style: styleProp, onPointerEnter, onPointerLeave, onPointerDown, onPointerUp, onFocus, onBlur, onKeyDown, onKeyUp, ...rest }: BoxedButtonProps) {
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [down, setDown] = useState(false);
  const off = rest.disabled;
  const f = (hover || focus) && !off ? HEAVY : LIGHT;
  const W = label.length + 8;
  const pressed = down && !off;

  const box: Cell[][] = [
    [[f.tl + f.h.repeat(W - 2) + f.tr, 1]],
    [[f.v, 1], [" ".repeat(3) + label + " ".repeat(3), 1], [f.v, 1]],
    [[f.bl + f.h.repeat(W - 2) + f.br, 1]],
  ];
  const sh: Cell = [hover || focus ? "▒" : "░", 1]; // opaque: stacked translucent blocks stripe
  const rows: Cell[][] = pressed
    ? [[[" ".repeat(W + 1), 1]], ...box.map((r): Cell[] => [[" ", 1], ...r])]
    : [[...box[0], [" ", 1]], [...box[1], sh], [...box[2], sh], [[" ", 1], [sh[0].repeat(W), sh[1]]]];

  const style: CSSProperties = { margin: 0, padding: 0, border: 0, background: "transparent", textAlign: "left", whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", fontSize: "inherit", color, cursor: off ? "not-allowed" : "pointer", opacity: off ? 0.4 : 1, outline: focus ? "1px dashed currentColor" : "none", outlineOffset: 4, touchAction: "manipulation", ...styleProp };
  const press = (k: string) => k === " " || k === "Enter";

  return (
    <button
      type={type}
      className={className}
      style={style}
      aria-label={label}
      onPointerEnter={(e) => { setHover(true); onPointerEnter?.(e); }}
      onPointerLeave={(e) => { setHover(false); setDown(false); onPointerLeave?.(e); }}
      onPointerDown={(e) => { setDown(true); onPointerDown?.(e); }}
      onPointerUp={(e) => { setDown(false); onPointerUp?.(e); }}
      onFocus={(e) => { setFocus(e.currentTarget.matches(":focus-visible")); onFocus?.(e); }}
      onBlur={(e) => { setFocus(false); setDown(false); onBlur?.(e); }}
      onKeyDown={(e) => { if (press(e.key)) setDown(true); onKeyDown?.(e); }}
      onKeyUp={(e) => { if (press(e.key)) setDown(false); onKeyUp?.(e); }}
      {...rest}
    >
      <span aria-hidden="true" style={{ display: "block" }}>{paint(rows)}</span>
    </button>
  );
}
