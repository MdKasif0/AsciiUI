// Turns a drawing into what people take away: text for a file, a comment or a terminal, HTML, a React component, and
// pictures (SVG, and a canvas for PNG). Everything runs in the browser.
import { runs, toLines, type Art } from "./art.ts";
import { drawn } from "./shapes.ts";

// ── As text ─────────────────────────────────────────────────────────────────

const prefix = (p: string) => (l: string[]) => l.map((r) => (p + r).trimEnd()).join("\n");
/** Ways to copy the art as text, each ready to paste where its name says. */
export const TEXT_FORMATS = {
  plain: { label: "Plain text", make: (l: string[]) => l.join("\n") },
  markdown: { label: "Markdown block", make: (l: string[]) => "```text\n" + l.join("\n") + "\n```" },
  slashes: { label: "Comment, //", make: prefix("// ") },
  hash: { label: "Comment, #", make: prefix("# ") },
  dashes: { label: "Comment, --", make: prefix("-- ") },
  block: { label: "Comment, /* */", make: (l: string[]) => "/*\n" + l.map((r) => ` * ${r.replace(/\*\//g, "* /")}`.trimEnd()).join("\n") + "\n */" },
  markup: { label: "Comment, <!-- -->", make: (l: string[]) => "<!--\n" + l.map((r) => r.replace(/--(?=-*>)/g, "- -")).join("\n") + "\n-->" },
  js: { label: "JavaScript console.log", make: (l: string[]) => "console.log(`\n" + l.join("\n").replace(/[\\`]|\$(?=\{)/g, "\\$&") + "\n`);" },
  python: { label: "Python print", make: (l: string[]) => 'print("""\n' + l.join("\n").replace(/\\/g, "\\\\").replace(/"""/g, '""\\"').replace(/"$/, '\\"') + '\n""")' },
  shell: { label: "Shell script", make: (l: string[]) => "cat <<'ASCII_ART'\n" + l.join("\n") + "\nASCII_ART" },
} as const;
export type TextFormat = keyof typeof TEXT_FORMATS;
export const toText = (a: Art, format: TextFormat = "plain") => TEXT_FORMATS[format].make(toLines(a));

const channel = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(";");
/** Text with colour codes for a terminal: cat the file to see it. */
export function toAnsi(a: Art): string {
  return runs(a).map((row) => {
    let out = "", on = false;
    for (const r of row) {
      const codes = [r.fg && `38;2;${channel(r.fg)}`, r.bg && `48;2;${channel(r.bg)}`].filter(Boolean);
      if (on) out += "\x1b[0m";
      on = codes.length > 0;
      out += (on ? `\x1b[${codes.join(";")}m` : "") + r.text;
    }
    return out + (on ? "\x1b[0m" : "");
  }).join("\n") + "\n";
}

const FONT_STACK = "'JetBrains Mono', ui-monospace, Menlo, Consolas, 'DejaVu Sans Mono', monospace";
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export type Paper = { ink: string; paper: string | null };

/** A <pre> with its colours in spans: paste it into any page. */
export function toHtml(a: Art, { ink, paper }: Paper, label: string): string {
  const body = runs(a).map((row) => row.map((r) => {
    const css = [r.fg && `color:${r.fg}`, r.bg && `background:${r.bg}`].filter(Boolean).join(";");
    return css ? `<span style="${css}">${esc(r.text)}</span>` : esc(r.text);
  }).join("")).join("\n");
  const style = `margin:0;${paper ? `padding:1em;background:${paper};` : ""}color:${ink};font:14px/${a.lh} ${FONT_STACK};white-space:pre;overflow-x:auto;font-variant-ligatures:none`;
  return `<pre role="img" aria-label="${esc(label)}" style="${style}">\n${body}</pre>`;
}
/** The same, as a page that opens on its own. */
export const toHtmlPage = (a: Art, p: Paper, label: string) =>
  `<!doctype html>\n<html lang="en">\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width">\n<title>${esc(label)}</title>\n<body style="margin:0;${p.paper ? `background:${p.paper}` : ""}">\n${toHtml(a, p, label)}\n</body>\n</html>\n`;

/** A React component in one file, with no packages. */
export function toReact(a: Art, label: string): string {
  const rows = runs(a), coloured = rows.some((r) => r.some((x) => x.fg || x.bg));
  const style = `{ margin: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", lineHeight: ${a.lh}, whiteSpace: "pre", fontVariantLigatures: "none" }`;
  const pre = (inner: string) => `    <pre role="img" aria-label=${JSON.stringify(label).includes("\\") || label.includes('"') ? `{${JSON.stringify(label)}}` : `"${label}"`} style={${style}}>\n      ${inner}\n    </pre>`;
  if (!coloured) return `const ART = [\n${toLines(a).map((l) => `  ${JSON.stringify(l)},`).join("\n")}\n].join("\\n");\n\nexport default function AsciiArt() {\n  return (\n${pre("{ART}")}\n  );\n}\n`;
  const data = rows.map((row) => `  [${row.map((r) => `[${[r.text, r.fg, ...(r.bg ? [r.bg] : [])].map((v) => JSON.stringify(v)).join(", ")}]`).join(", ")}],`).join("\n");
  return `// Each row is a list of runs: the text, its colour and its background.\nconst ROWS: [text: string, color: string, background?: string][][] = [\n${data}\n];\n\nexport default function AsciiArt() {\n  return (\n${pre(`{ROWS.map((row, y) => (\n        <span key={y}>\n          {row.map(([text, color, background], x) => <span key={x} style={{ color: color || undefined, background }}>{text}</span>)}\n          {"\\n"}\n        </span>\n      ))}`)}\n  );\n}\n`;
}

// ── As a picture ────────────────────────────────────────────────────────────

/** A character is 0.6 as wide as the font size: JetBrains Mono's own proportion. */
export const CELL = 0.6;
const num = (v: number) => String(Math.round(v * 100) / 100);

/** An SVG that looks the same everywhere: blocks, lines and dots are shapes, and every letter has its own position. */
export function toSvg(a: Art, { ink, paper }: Paper, label: string, size = 20): string {
  const cw = size * CELL, ch = size * a.lh, aspect = cw / ch, pad = size, W = a.w * cw + pad * 2, H = a.h * ch + pad * 2;
  const fills = new Map<string, string[]>(), strokes = new Map<string, string[]>(), letters = new Map<string, { xs: string[]; text: string }>(), back: string[] = [];
  const add = (m: Map<string, string[]>, key: string, d: string) => { const l = m.get(key); if (l) l.push(d); else m.set(key, [d]); };
  for (let y = 0; y < a.h; y++) {
    const oy = pad + y * ch;
    for (let x = 0; x < a.w; x++) {
      const i = y * a.w + x, c = a.ch[i], ox = pad + x * cw;
      if (a.bg?.[i]) { let e = x; while (e + 1 < a.w && a.bg[y * a.w + e + 1] === a.bg[i]) e++; if (!x || a.bg[i - 1] !== a.bg[i]) back.push(`<path fill="${a.bg[i]}" d="M${num(ox)} ${num(oy)}h${num((e - x + 1) * cw)}v${num(ch)}h${num(-(e - x + 1) * cw)}z"/>`); }
      if (c === " " || c === "\u2800") continue;
      const colour = a.fg?.[i] || ink, d = drawn(c, aspect);
      if (!d) {
        const key = `${y}|${colour}`, l = letters.get(key);
        if (l) { l.xs.push(num(ox)); l.text += c; } else letters.set(key, { xs: [num(ox)], text: c });
        continue;
      }
      for (const s of d.shapes) {
        if (s[0] === "r") {
          // A run of the same block is one rectangle, so no seam can show.
          const same = (k: number) => k >= 0 && k < a.w && a.ch[y * a.w + k] === c && (a.fg?.[y * a.w + k] || ink) === colour;
          let n = 1;
          if (s[1] === 0 && s[3] === 1) { if (same(x - 1)) continue; while (same(x + n)) n++; }
          add(fills, `${colour}|${d.alpha}`, `M${num(ox + s[1] * cw)} ${num(oy + s[2] * ch)}h${num((s[3] + n - 1) * cw)}v${num(s[4] * ch)}h${num(-(s[3] + n - 1) * cw)}z`);
        } else if (s[0] === "c") { const r = num(s[3] * size); add(fills, `${colour}|1`, `M${num(ox + s[1] * cw - s[3] * size)} ${num(oy + s[2] * ch)}a${r} ${r} 0 1 0 ${num(s[3] * size * 2)} 0a${r} ${r} 0 1 0 ${num(-s[3] * size * 2)} 0z`); }
        else if (s[0] === "l") add(strokes, `${colour}|${num(s[5] * size)}`, `M${num(ox + s[1] * cw)} ${num(oy + s[2] * ch)}L${num(ox + s[3] * cw)} ${num(oy + s[4] * ch)}`);
        else add(strokes, `${colour}|${num(s[7] * size)}`, `M${num(ox + s[1] * cw)} ${num(oy + s[2] * ch)}Q${num(ox + s[3] * cw)} ${num(oy + s[4] * ch)} ${num(ox + s[5] * cw)} ${num(oy + s[6] * ch)}`);
      }
    }
  }
  const out = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${num(W)} ${num(H)}" width="${num(W)}" height="${num(H)}" role="img" aria-label="${esc(label)}">`];
  if (paper) out.push(`<rect width="100%" height="100%" fill="${paper}"/>`);
  out.push(...back);
  for (const [k, d] of fills) { const [c, al] = k.split("|"); out.push(`<path fill="${c}"${al === "1" ? "" : ` fill-opacity="${al}"`} d="${d.join("")}"/>`); }
  for (const [k, d] of strokes) { const [c, w] = k.split("|"); out.push(`<path fill="none" stroke="${c}" stroke-width="${w}" d="${d.join("")}"/>`); }
  if (letters.size) {
    out.push(`<g font-family="${FONT_STACK}" font-size="${size}" xml:space="preserve">`);
    for (const [k, l] of letters) { const [y, c] = k.split("|"); out.push(`<text fill="${c}" y="${num(pad + Number(y) * ch + ch / 2 + size * 0.35)}" x="${l.xs.join(" ")}">${esc(l.text)}</text>`); }
    out.push("</g>");
  }
  return out.join("\n") + "\n</svg>\n";
}

/** The largest canvas every browser still draws. */
const MAX_SIDE = 8192, MAX_AREA = 40e6;
/** The font size that keeps a picture within what browsers can draw. */
export function fitSize(a: Art, size: number, pad: number): number {
  const w = (a.w + 2 * pad / CELL) * CELL, h = (a.h + 2 * pad) * a.lh;
  return Math.max(4, Math.floor(Math.min(size, MAX_SIDE / w, MAX_SIDE / h, Math.sqrt(MAX_AREA / (w * h)))));
}

/**
 * Draws onto a canvas, sized to the art. `size` is the font size in pixels; `pad` is the margin in ems; `family` is a
 * real font family (a canvas can't read a CSS variable).
 */
export function paint(canvas: HTMLCanvasElement, a: Art, { ink, paper }: Paper, size: number, pad: number, family: string): void {
  // Whole pixels, so blocks meet without a hairline.
  const cw = Math.max(1, Math.round(size * CELL)), ch = Math.max(1, Math.round(size * a.lh)), aspect = cw / ch, m = Math.round(size * pad);
  canvas.width = a.w * cw + m * 2;
  canvas.height = a.h * ch + m * 2;
  const g = canvas.getContext("2d")!;
  if (paper) { g.fillStyle = paper; g.fillRect(0, 0, canvas.width, canvas.height); }
  g.font = `${size}px ${family}`;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.lineCap = "butt";
  let last = "";
  for (let y = 0; y < a.h; y++)
    for (let x = 0; x < a.w; x++) {
      const i = y * a.w + x, c = a.ch[i], ox = m + x * cw, oy = m + y * ch, bg = a.bg?.[i];
      if (bg) { g.fillStyle = bg; g.fillRect(ox, oy, cw, ch); last = ""; }
      if (c === " " || c === "\u2800") continue;
      const colour = a.fg?.[i] || ink;
      if (colour !== last) { g.fillStyle = colour; g.strokeStyle = colour; last = colour; }
      const d = drawn(c, aspect);
      if (!d) { g.fillText(c, ox + cw / 2, oy + ch / 2 + size * 0.35); continue; }
      g.globalAlpha = d.alpha;
      for (const s of d.shapes) {
        if (s[0] === "r") { const x0 = Math.round(s[1] * cw), y0 = Math.round(s[2] * ch); g.fillRect(ox + x0, oy + y0, Math.round((s[1] + s[3]) * cw) - x0, Math.round((s[2] + s[4]) * ch) - y0); }
        else if (s[0] === "c") { g.beginPath(); g.arc(ox + s[1] * cw, oy + s[2] * ch, Math.max(0.5, s[3] * size), 0, Math.PI * 2); g.fill(); }
        else {
          g.lineWidth = Math.max(1, Math.round((s[0] === "l" ? s[5] : s[7]) * size));
          g.beginPath();
          g.moveTo(ox + s[1] * cw, oy + s[2] * ch);
          if (s[0] === "l") g.lineTo(ox + s[3] * cw, oy + s[4] * ch); else g.quadraticCurveTo(ox + s[3] * cw, oy + s[4] * ch, ox + s[5] * cw, oy + s[6] * ch);
          g.stroke();
        }
      }
      g.globalAlpha = 1;
    }
}

/** Saves a file from this tab. */
export function download(data: Blob | string, name: string, type = "text/plain;charset=utf-8") {
  const url = URL.createObjectURL(typeof data === "string" ? new Blob([data], { type }) : data);
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
