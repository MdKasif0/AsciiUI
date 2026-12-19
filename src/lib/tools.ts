// The free tools at /tools/. Pure data: the hub, the header's count, search, the sitemap, the footer and llms.txt all
// read this list, so a new tool is one entry here and one page in src/app/tools/<slug>/.

export type Tool = {
  slug: string;
  name: string;
  /** One line for the hub's card and for search. */
  use: string;
  description: string;
  tags: string[];
};

export const TOOLS: Tool[] = [
  {
    slug: "image-to-ascii",
    name: "Image to ASCII",
    use: "Drop a picture or a short video and watch it turn into characters.",
    description: "Turn an image or video into ASCII art in your browser, in ten glyph styles. Your file never leaves your device. Save a PNG or WebM, copy it as text, or put it on your site.",
    tags: ["image", "photo", "picture", "video", "clip", "converter", "convert", "png", "jpg", "mp4", "mov", "logo"],
  },
  {
    slug: "text-to-ascii",
    name: "Text to ASCII",
    use: "Type anything and see it in every font at once.",
    description: "Turn words into ASCII art in original fonts, from keyboard letters to blocks, box lines, braille and real typefaces. Copy it as text or code, or save a PNG, SVG, HTML or terminal file.",
    tags: ["text", "font", "banner", "generator", "letters", "figlet", "comment", "readme", "morse", "binary"],
  },
];
export const toolBySlug = (slug: string) => TOOLS.find((t) => t.slug === slug)!;
