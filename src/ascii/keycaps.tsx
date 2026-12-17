"use client";
// AsciiUI · Keycaps · https://asciiui.site/components/keycaps
// MIT licence. Free for personal and commercial use. No credit needed.

import { Fragment, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";

export type KeycapsProps = {
  /** The shortcuts: keys like ["Mod", "K"] ("Mod" is ⌘ on a Mac and Ctrl elsewhere), and what they do. */
  shortcuts?: { keys: string[]; label: string }[];
  /** Which keyboard to draw: "auto" reads it from the browser after it loads. */
  platform?: "auto" | "mac" | "win";
  /** Press a listed shortcut and its keys press down. The page's own shortcuts still work. */
  listen?: boolean;
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** What the list is, for screen readers. */
  title?: string;
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 is the flash when a shortcut is pressed. */
  palette?: string[];
  /** Speed of the press: 2 is twice as fast. */
  speed?: number;
  /** Don't react to key presses. */
  paused?: boolean;
  color?: string;
  className?: string;
};

type Seg = [string, CSSProperties | undefined];
const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const HIDDEN: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
const DIM: CSSProperties = { color: "var(--ascii-dim, currentColor)", opacity: "var(--ascii-dim, 0.45)" as unknown as number };
const HOT: CSSProperties = { color: "var(--ascii-1, #2F81F7)" };
const MODS = ["mod", "cmd", "command", "meta", "ctrl", "control", "alt", "option", "shift"];
// What each key shows, and what a screen reader hears, on each keyboard.
const MAC: Record<string, [string, string]> = { mod: ["⌘", "Command"], cmd: ["⌘", "Command"], command: ["⌘", "Command"], meta: ["⌘", "Command"], ctrl: ["⌃", "Control"], control: ["⌃", "Control"], alt: ["⌥", "Option"], option: ["⌥", "Option"], shift: ["⇧", "Shift"], enter: ["↵", "Return"], backspace: ["⌫", "Delete"], escape: ["esc", "Escape"], esc: ["esc", "Escape"], tab: ["⇥", "Tab"] };
const WIN: Record<string, [string, string]> = { mod: ["Ctrl", "Control"], cmd: ["Ctrl", "Control"], command: ["Ctrl", "Control"], meta: ["Win", "Windows"], ctrl: ["Ctrl", "Control"], control: ["Ctrl", "Control"], alt: ["Alt", "Alt"], option: ["Alt", "Alt"], shift: ["Shift", "Shift"], enter: ["Enter", "Enter"], backspace: ["Backspace", "Backspace"], escape: ["Esc", "Escape"], esc: ["Esc", "Escape"], tab: ["Tab", "Tab"] };
const ARROWS: Record<string, [string, string]> = { arrowup: ["↑", "Up"], arrowdown: ["↓", "Down"], arrowleft: ["←", "Left"], arrowright: ["→", "Right"], up: ["↑", "Up"], down: ["↓", "Down"], left: ["←", "Left"], right: ["→", "Right"], space: ["Space", "Space"] };
const keyName = (k: string, mac: boolean) => (mac ? MAC : WIN)[k.toLowerCase()] ?? ARROWS[k.toLowerCase()] ?? [k.length === 1 ? k.toUpperCase() : k, k];
const isMacOS = () => /mac|iphone|ipad/i.test((navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform || navigator.platform || navigator.userAgent);
const noop = () => () => {};

/** Whether a key press is this shortcut: the same modifiers, and its one other key. */
function matches(keys: string[], e: KeyboardEvent, mac: boolean) {
  const lower = keys.map((k) => k.toLowerCase()), mods = lower.filter((k) => MODS.includes(k)), rest = lower.filter((k) => !MODS.includes(k));
  if (rest.length !== 1) return false;
  const want = (names: string[]) => mods.some((m) => names.includes(m));
  const meta = want(["meta", "cmd", "command"]) || (mac && want(["mod"])), ctrl = want(["ctrl", "control"]) || (!mac && want(["mod"]));
  // Shift must match too, except for a symbol that needs Shift to type at all, like "?".
  const shiftOk = e.shiftKey === want(["shift"]) || /^[^a-z0-9]$/.test(rest[0]);
  if (e.metaKey !== meta || e.ctrlKey !== ctrl || e.altKey !== want(["alt", "option"]) || !shiftOk) return false;
  const k = rest[0], key = e.key.toLowerCase();
  return key === k || key === ({ space: " ", esc: "escape", up: "arrowup", down: "arrowdown", left: "arrowleft", right: "arrowright" } as Record<string, string>)[k] || e.code.toLowerCase() === `key${k}` || e.code.toLowerCase() === `digit${k}`;
}

/** Keyboard shortcuts as drawn keycaps; press one and its keys press down and flash. */
export default function Keycaps({ shortcuts = [], platform = "auto", listen = true, width = "auto", title = "Keyboard shortcuts", palette, speed = 1, paused = false, color, className }: KeycapsProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null);
  const [autoCols, setAutoCols] = useState(72);
  const [pressed, setPressed] = useState(-1);
  const detected = useSyncExternalStore(noop, isMacOS, () => false);
  const mac = platform === "mac" || (platform === "auto" && detected);
  const W = width === "auto" ? autoCols : Math.max(20, Math.round(width));

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(20, Math.floor(el.clientWidth / ch))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  // Listens without preventDefault, so the page's own shortcuts still run. Plain keys are ignored while typing in a field.
  useEffect(() => {
    if (!listen || paused) return;
    let id = 0;
    const down = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null, typing = !!t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName));
      if (typing && !e.metaKey && !e.ctrlKey && !e.altKey) return;
      const k = shortcuts.findIndex((s) => matches(s.keys, e, mac));
      if (k < 0) return;
      setPressed(k);
      window.clearTimeout(id);
      id = window.setTimeout(() => setPressed(-1), 180 / Math.max(0.1, speed));
    };
    window.addEventListener("keydown", down);
    return () => { window.removeEventListener("keydown", down); window.clearTimeout(id); };
  }, [listen, paused, shortcuts, mac, speed]);

  // Each shortcut: a 3-row keycap per key, joined by +, and its label in a column after the widest set (or above, when narrow).
  const caps = shortcuts.map((s) => s.keys.map((k) => keyName(k, mac)[0]));
  const capsW = caps.map((c) => c.reduce((a, k) => a + Math.max(3, [...k].length + 2) + 2, 0) + Math.max(0, c.length - 1) * 3);
  const labelCol = Math.max(0, ...capsW) + 3, inline = labelCol + Math.max(0, ...shortcuts.map((s) => s.label.length)) <= W;
  const reduce = typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  const lines: Seg[][] = [];
  shortcuts.forEach((s, i) => {
    const hot = pressed === i, down = hot && !reduce, st = hot ? HOT : undefined;
    if (!inline) lines.push([[s.label, st]]);
    const rows: Seg[][] = [[], [], []];
    caps[i].forEach((k, j) => {
      const w = Math.max(3, [...k].length + 2), pad = w - [...k].length, l = Math.floor(pad / 2);
      if (j) { rows[0].push(["   ", undefined]); rows[1].push([" + ", DIM]); rows[2].push(["   ", undefined]); }
      rows[0].push([`┌${"─".repeat(w)}┐`, st]); rows[1].push([`│${" ".repeat(l)}${k}${" ".repeat(pad - l)}│`, st]); rows[2].push([`└${"─".repeat(w)}┘`, st]);
    });
    // Pressed: the caps sit one row lower for a moment, in the gap below; the label stays on its line.
    if (inline) rows[down ? 0 : 1].push([" ".repeat(labelCol - capsW[i]), undefined], [s.label, st]);
    lines.push(...(down ? [[], ...rows] : [...rows, []]));
  });

  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));
  return (
    <div ref={box} className={className} style={{ position: "relative", width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <ul aria-label={title} style={HIDDEN}>
        {shortcuts.map((s, i) => <li key={i}>{s.keys.map((k, j) => <span key={j}>{j ? " + " : ""}<kbd>{keyName(k, mac)[1]}</kbd></span>)}: {s.label}</li>)}
      </ul>
      <pre aria-hidden="true" style={{ ...PRE, paddingBlock: 4 }}>
        {shortcuts.length ? lines.map((segs, y) => <Fragment key={y}><span style={{ display: "inline-block", height: "1em", verticalAlign: "top" }}>{segs.map(([t, st], k) => <span key={k} style={st}>{t}</span>)}</span>{y < lines.length - 1 ? "\n" : ""}</Fragment>) : <span style={DIM}>┆ no shortcuts</span>}
      </pre>
    </div>
  );
}
