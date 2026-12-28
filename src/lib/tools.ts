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
    slug: "video-to-ascii",
    name: "Video to ASCII",
    use: "Drop in a clip and watch it play in characters.",
    description: "Turn a video into ASCII art in your browser, with Python and NumPy, in six looks. Your file never leaves your device. Save it as a video, a web page that plays by itself, a PNG or text.",
    tags: ["video", "clip", "movie", "film", "gif", "converter", "convert", "mp4", "mov", "webm", "python", "numpy", "terminal"],
  },
  {
    slug: "image-to-ascii",
    name: "Image to ASCII",
    use: "Drop in a picture and watch it turn into characters.",
    description: "Turn an image into ASCII art in your browser, in ten glyph styles. Your file never leaves your device. Save a PNG, copy it as text, or put it on your site.",
    tags: ["image", "photo", "picture", "converter", "convert", "png", "jpg", "webp", "logo"],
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
