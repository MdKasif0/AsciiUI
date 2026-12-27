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
  // Drawings set at half size have four characters to a cell. They are put back together as one quarter block.
  const HALVES = " ▘▝▀▖▌▞▛▗▚▐▜▄▙▟█", fine = new Map<string, number>();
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
      if (r.width < ch * 0.7 && HALVES.includes(text[i])) {
        const px = [1, 2, 4, 8].filter((b) => HALVES.indexOf(text[i]) & b).length, hx = Math.round((r.left - home.left) / r.width), hy = Math.floor(((y - home.top) / em) * 2), key = `${Math.floor(hx / 2)},${Math.floor(hy / 2)}`;
        if (px > 1) fine.set(key, (fine.get(key) ?? 0) | (1 << ((hx % 2) + (hy % 2) * 2)));
        continue;
      }
      marks.push({ x: r.left - home.left, y: y - home.top, c: text[i] });
    }
  }
  for (const f of root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("input, textarea, select")) {
    const r = f.getBoundingClientRect(), first = f instanceof HTMLSelectElement ? f.selectedOptions[0]?.text ?? "" : f.type === "password" ? "•".repeat(f.value.length) : f.value.split("\n")[0];
    [...first].slice(0, Math.floor(r.width / (ch || 1))).forEach((c, i) => marks.push({ x: r.left - home.left + i * ch, y: (f.tagName === "TEXTAREA" ? r.top + em * 0.75 : r.top + r.height / 2) - home.top, c }));
  }
  fine.forEach((bits, key) => { const [x, y] = key.split(",").map(Number); marks.unshift({ x: x * ch, y: (y + 0.5) * em, c: HALVES[bits] }); });
  const rows: string[][] = [];
  for (const m of marks) {
    const y = Math.max(0, Math.floor(m.y / em - 0.02)), x = Math.max(0, Math.round(m.x / ch));
    const row = (rows[y] ??= []);
    while (row.length <= x) row.push(" ");
    row[x] = m.c;
  }
  return Array.from(rows, (r) => (r ?? []).join("").trimEnd()).join("\n").replace(/^\n+|\n+$/g, "");
}
