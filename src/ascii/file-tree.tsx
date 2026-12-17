"use client";
// AsciiUI · File tree · https://asciiui.site/components/file-tree
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";

export type TreeNode = { name: string; children?: TreeNode[]; note?: string; highlight?: boolean };

export type FileTreeProps = {
  /** The project, top level first. A node with children (even an empty list) is a folder. */
  tree?: TreeNode[];
  /** Folders open at first: a depth (1 opens the top level) or paths like "src/app" (their parents open too). */
  defaultOpen?: number | string[];
  /** Show notes in a dim column on the right ("← your routes live here"); below the name when it doesn't fit. */
  notes?: boolean;
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** What the tree shows, for screen readers. */
  title?: string;
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 is the highlighted path. */
  palette?: string[];
  /** Speed of the open animation: 2 is twice as fast. */
  speed?: number;
  /** No open animation. */
  paused?: boolean;
  color?: string;
  className?: string;
};

type Row = { id: string; path: string; node: TreeNode; depth: number; last: boolean; lasts: boolean[]; parent: string | null; size: number; pos: number; onPath: boolean; laterOnPath: boolean[] };
const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const DIM: CSSProperties = { color: "var(--ascii-dim, currentColor)", opacity: "var(--ascii-dim, 0.45)" as unknown as number };
const HI: CSSProperties = { color: "var(--ascii-1, #2F81F7)" };
const isDir = (n: TreeNode) => Array.isArray(n.children);
const label = (n: TreeNode) => (isDir(n) ? `${n.name.replace(/\/$/, "")}/` : n.name);
const onPath = (n: TreeNode): boolean => !!n.highlight || (n.children ?? []).some(onPath);

/** The rows you can see, each with what its branch lines need: which ancestors still have siblings below, and the path. */
function flatten(tree: TreeNode[], open: Set<string>) {
  const rows: Row[] = [];
  const walk = (nodes: TreeNode[], depth: number, lasts: boolean[], laterOnPath: boolean[], parent: string | null, ppath: string) => nodes.forEach((node, i) => {
    const id = parent === null ? `${i}` : `${parent}.${i}`, path = ppath ? `${ppath}/${node.name.replace(/\/$/, "")}` : node.name.replace(/\/$/, "");
    const last = i === nodes.length - 1, later = nodes.slice(i + 1).some(onPath);
    rows.push({ id, path, node, depth, last, lasts, parent, size: nodes.length, pos: i + 1, onPath: onPath(node), laterOnPath: [...laterOnPath, later] });
    if (isDir(node) && open.has(id)) walk(node.children!, depth + 1, [...lasts, last], [...laterOnPath, later], id, path);
  });
  walk(tree, 0, [], [], null, "");
  return rows;
}
/** Folder ids open at first. */
function initial(tree: TreeNode[], defaultOpen: number | string[]) {
  const open = new Set<string>();
  const walk = (nodes: TreeNode[], depth: number, parent: string | null, ppath: string, chain: string[]) => nodes.forEach((n, i) => {
    const id = parent === null ? `${i}` : `${parent}.${i}`, path = ppath ? `${ppath}/${n.name.replace(/\/$/, "")}` : n.name.replace(/\/$/, "");
    if (!isDir(n)) return;
    if (typeof defaultOpen === "number" ? depth < defaultOpen : defaultOpen.some((p) => p.replace(/\/$/, "") === path)) [...chain, id].forEach((c) => open.add(c));
    walk(n.children!, depth + 1, id, path, [...chain, id]);
  });
  walk(tree, 0, null, "", []);
  return open;
}

/** A project's structure with branch lines, folders that open and close from the keyboard, and notes in a column. */
export default function FileTree({ tree = [], defaultOpen = 2, notes = true, width = "auto", title = "Project files", palette, speed = 1, paused = false, color, className }: FileTreeProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), els = useRef(new Map<string, HTMLElement>()), opened = useRef<string | null>(null);
  const [autoCols, setAutoCols] = useState(72);
  const [open, setOpen] = useState(() => initial(tree, defaultOpen));
  const [focus, setFocus] = useState("0");
  const [ring, setRing] = useState(false);
  const W = width === "auto" ? autoCols : Math.max(24, Math.round(width));
  const rows = flatten(tree, open);
  const current = rows.find((r) => r.id === focus) ?? rows[0];
  // Notes sit in one column after the longest line, or under their names when that column doesn't fit.
  const lineLen = (r: Row) => r.depth * 4 + label(r.node).length;
  const noteCol = Math.max(0, ...rows.map(lineLen)) + 3, noteMax = Math.max(0, ...rows.map((r) => (r.node.note ? r.node.note.length + 2 : 0)));
  const below = notes && noteCol + noteMax > W;

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(24, Math.floor(el.clientWidth / ch))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  // A folder that just opened draws its rows in from top to bottom over 150 ms.
  useEffect(() => {
    const id = opened.current;
    opened.current = null;
    if (!id || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const fresh = rows.filter((r) => r.id.startsWith(`${id}.`)), each = 150 / Math.max(1, fresh.length) / Math.max(0.1, speed);
    fresh.forEach((r, i) => els.current.get(r.id)?.animate([{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: each * 1.5, delay: i * each, easing: "ease-out", fill: "backwards" }));
  });

  const toggle = (r: Row, to?: boolean) => {
    if (!isDir(r.node)) return;
    const next = new Set(open), now = to ?? !open.has(r.id);
    if (now) { next.add(r.id); opened.current = r.id; } else next.delete(r.id);
    setOpen(next);
  };
  const move = (r: Row | undefined) => { if (r) { setFocus(r.id); els.current.get(r.id)?.focus(); } };
  const key = (e: KeyboardEvent, r: Row) => {
    const i = rows.indexOf(r), dir = isDir(r.node), isOpen = open.has(r.id);
    const act: Record<string, () => void> = {
      ArrowDown: () => move(rows[i + 1]), ArrowUp: () => move(rows[i - 1]), Home: () => move(rows[0]), End: () => move(rows[rows.length - 1]),
      ArrowRight: () => (dir && !isOpen ? toggle(r, true) : dir && r.node.children!.length ? move(rows[i + 1]) : undefined),
      ArrowLeft: () => (dir && isOpen ? toggle(r, false) : move(rows.find((p) => p.id === r.parent))),
      Enter: () => toggle(r),
    };
    if (act[e.key]) { e.preventDefault(); act[e.key](); }
  };

  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));
  return (
    <div ref={box} className={className} style={{ position: "relative", width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      {!rows.length ? <pre style={{ ...PRE, ...DIM }}>┆ no files</pre> : null}
      <div role="tree" aria-label={title} style={{ ...PRE, paddingBlock: 4 }}>
        {rows.map((r) => {
          // Branch lines: a column per ancestor (│ while it has siblings below), then this row's ├── or └──.
          const cols = r.lasts.slice(1).map((l, k) => <span key={k} style={r.laterOnPath[k + 1] ? HI : DIM}>{l ? "    " : "│   "}</span>);
          const own = r.depth ? (r.onPath ? <span style={HI}>{r.last ? "└── " : "├── "}</span> : <><span style={r.laterOnPath[r.depth] ? HI : DIM}>{r.last ? "└" : "├"}</span><span style={DIM}>{"── "}</span></>) : null;
          const name = label(r.node), note = notes && r.node.note ? `← ${r.node.note}` : "";
          const cont = r.depth ? r.lasts.slice(1).map((l) => (l ? "    " : "│   ")).join("") + (r.last ? "    " : "│   ") : "";
          return (
            <div key={r.id} ref={(el) => { if (el) els.current.set(r.id, el); else els.current.delete(r.id); }} role="treeitem" aria-level={r.depth + 1} aria-setsize={r.size} aria-posinset={r.pos}
              aria-expanded={isDir(r.node) ? open.has(r.id) : undefined} aria-selected={r === current} tabIndex={r === current ? 0 : -1}
              onKeyDown={(e) => key(e, r)} onClick={() => { setFocus(r.id); toggle(r); }} onFocus={() => { setFocus(r.id); setRing(true); }} onBlur={() => setRing(false)}
              style={{ cursor: isDir(r.node) ? "pointer" : "default", outline: ring && r === current ? "1px solid currentColor" : "none", outlineOffset: -1, width: "fit-content", minWidth: "100%" }}>
              <span style={{ display: "block", height: "1em", overflow: "clip" }}>{cols}{own}<span style={r.onPath ? HI : undefined}>{name}</span>{note && !below ? <span style={DIM}>{" ".repeat(Math.max(2, noteCol - lineLen(r)))}{note}</span> : null}</span>
              {note && below ? <span style={{ ...DIM, display: "block", height: "1em", overflow: "clip" }}>{cont}{isDir(r.node) && open.has(r.id) && r.node.children!.length ? "│ " : "  "}{note}</span> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
