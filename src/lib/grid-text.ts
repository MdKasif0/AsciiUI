/**
 * The art as plain text, read from where each character is drawn. For components that lay rows and
 * layers over each other (they carry data-copy="grid"), where reading the markup in order would mix them up.
 * What can't be seen is left out: hidden panels, text for screen readers, rows scrolled away.
 */
export function gridText(root: HTMLElement): string {
  const em = parseFloat(getComputedStyle(root).fontSize), home = root.getBoundingClientRect(), range = document.createRange(), marks: { x: number; y: number; c: string }[] = [];
  const seen = (el: Element | null, y: number) => {
    for (let e = el; e && e !== root.parentElement; e = e.parentElement) {
      const s = getComputedStyle(e), r = e.getBoundingClientRect();
      if (e.matches('[data-copy="skip"]') || s.visibility === "hidden" || s.opacity === "0" || (s.position === "absolute" && s.overflow === "hidden" && r.width <= 1)) return false;
      if (/auto|scroll|hidden/.test(s.overflowY) && (y < r.top || y > r.bottom)) return false;
    }
    return true;
  };
  let ch = 0;
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const text = n.textContent ?? "", el = n.parentElement;
    for (let i = 0; i < text.length; i++) {
      if (/\s/.test(text[i])) continue;
      range.setStart(n, i);
      range.setEnd(n, i + 1);
      const r = range.getBoundingClientRect(), y = r.top + r.height / 2;
      if (!r.width || !seen(el, y)) continue;
      ch ||= r.width;
      marks.push({ x: r.left - home.left, y: y - home.top, c: text[i] });
    }
  }
  for (const f of root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea")) {
    const r = f.getBoundingClientRect(), first = f.type === "password" ? "•".repeat(f.value.length) : f.value.split("\n")[0];
    [...first].slice(0, Math.floor(r.width / (ch || 1))).forEach((c, i) => marks.push({ x: r.left - home.left + i * ch, y: (f.tagName === "TEXTAREA" ? r.top + em * 0.75 : r.top + r.height / 2) - home.top, c }));
  }
  const rows: string[][] = [];
  for (const m of marks) {
    const y = Math.max(0, Math.floor(m.y / em - 0.02)), x = Math.max(0, Math.round(m.x / ch));
    const row = (rows[y] ??= []);
    while (row.length <= x) row.push(" ");
    row[x] = m.c;
  }
  return Array.from(rows, (r) => (r ?? []).join("").trimEnd()).join("\n").replace(/^\n+|\n+$/g, "");
}
