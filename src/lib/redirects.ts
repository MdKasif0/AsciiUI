/** The rules of public/_redirects: from, to and status, one per line. */
export const redirects = (text: string): [from: string, to: string, status: number][] =>
  text.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#")).map((l) => l.split(/\s+/)).map(([from, to, status]) => [from, to, Number(status ?? 301)]);
