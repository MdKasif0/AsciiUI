// What a search result says about a detail page: the title, and the line or two under it. Both are made from the item's own
// words, so a new item gets them by itself. Google shows about 60 characters of a title (the site's name is added to it) and
// 155 of a description; tests/search.spec.ts holds every page of the site to these. Pure: no React, no Node.
import type { AsciiCategory } from "../ascii/meta.ts";

export const DESCRIPTION_MAX = 160;

/** A name inside a sentence: "Line spinner" becomes "line spinner"; "QR code", "404 screen" and "Gantt chart" stay as they are. */
export const inSentence = (name: string) => (/^[A-Z][a-z ]/.test(name) && !/^(Gantt|Sankey|Git)\b/.test(name) ? name[0].toLowerCase() + name.slice(1) : name);

/** The text's first sentences, whole, as many as fit, then the longest ending that still does. A first sentence too long for the space stops at a comma. */
export function snippet(text: string, endings: readonly string[]) {
  const sentences = text.split(/(?<=[.!?]) (?=[A-Z0-9“])/);
  const shortest = Math.min(...endings.map((e) => e.length));
  let out = sentences.shift()!;
  if (out.length > DESCRIPTION_MAX) {
    const cut = out.slice(0, DESCRIPTION_MAX - 1);
    out = cut.slice(0, Math.max(cut.lastIndexOf(", "), cut.lastIndexOf("; "), cut.lastIndexOf(": "))) + ".";
  }
  for (const s of sentences) {
    if (out.length + s.length + shortest + 2 > DESCRIPTION_MAX) break;
    out += ` ${s}`;
  }
  const ending = [...endings].sort((a, b) => b.length - a.length).find((e) => out.length + e.length + 1 <= DESCRIPTION_MAX);
  return ending ? `${out} ${ending}` : out;
}

export const componentSeo = (m: { name: string; category: AsciiCategory; description: string }) => ({
  title: `ASCII ${inSentence(m.name)} ${m.category === "loaders" ? "loader" : "component"} for React`,
  description: snippet(m.description, [
    "A free ASCII component for React: see it live, then copy one prompt.",
    "A free ASCII component for React, in one file.",
    "Free ASCII component for React.",
  ]),
});

/** What a piece's poster shows, for image search and screen readers. */
export const posterAlt = (m: { name: string; use: string }) => `${m.name}, animated ASCII art: ${inSentence(m.use)}`;
/** The same for a template's picture. Its one-line use is "A quiet studio hero: a lily pond and a radio". */
export const stillAlt = (t: { name: string; use: string }) => `${t.name}, a website hero section in ASCII art: ${t.use.split(": ").slice(1).join(": ") || inSentence(t.use)}`;

/** What each of the four jobs is called in a title. */
const PIECE_KIND: Record<string, string> = { "Hero backgrounds": "animated ASCII background", "Interaction and states": "interactive ASCII animation" };

/** The one-line use on the piece's card comes first: it names what is in the picture. */
export const pieceSeo = (m: { name: string; job: string; use: string; description: string }) => ({
  title: `${m.name}: ${PIECE_KIND[m.job] ?? "ASCII animation for React"}`,
  description: snippet(`${m.use}. ${m.description}`, [
    "Free animated ASCII art for React or any website: set it up live, then copy one prompt.",
    "Free animated ASCII art for React or any website.",
    "Free animated ASCII art for React.",
  ]),
});

export const templateSeo = (t: { name: string; use: string }) => ({
  title: `${t.name}: ASCII hero section for React`,
  description: snippet(`${t.use}.`, [
    "A free landing page section in animated ASCII art. Copy one prompt or download the files.",
    "A free landing page section in animated ASCII art, for React.",
  ]),
});
