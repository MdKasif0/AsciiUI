import type { Metadata } from "next";
import { TextTool } from "@/components/tools/TextTool";
import { ToolPage } from "@/components/tools/ToolPage";
import { pageMeta } from "@/lib/site";
import { toolBySlug } from "@/lib/tools";
import { FONTS } from "@/tools/fonts";

export const metadata: Metadata = pageMeta({ title: "Text to ASCII art generator, free online", description: toolBySlug("text-to-ascii").description, path: "/tools/text-to-ascii/" });

const DRAWN = FONTS.filter((f) => !f.type && f.group !== "code").length;

const STEPS = [
  ["Type", "A word, a name or a few lines. Every font redraws as you type."],
  ["Pick", "Choose a font by how it looks with your own words, then set spacing, width, a frame or colour."],
  ["Take it", "Copy it as text, a code comment, HTML or a React component. Or save a TXT, PNG, SVG, HTML or ANSI file."],
] as const;

const FAQ = [
  ["Are the fonts original?", `Yes. The ${DRAWN} ASCII fonts were drawn for AsciiUI and are not copies of FIGlet fonts. The typeface group is different: it turns real fonts, from this site and from your device, into characters.`],
  ["Can I use the art in my project?", "Yes, anywhere, commercial work included, with no credit needed."],
  ["Why does it look broken where I pasted it?", "ASCII art needs a font in which every character is equally wide. Put it in a code block, or save it as a PNG or SVG where that is not possible."],
  ["Which font is safest for code comments and emails?", "One from the Keyboard group. Those use only characters found on every keyboard, so they survive old terminals, logs and plain-text email."],
  ["Can it draw accents and other alphabets?", "The typefaces can draw any language your device has a font for. The drawn fonts cover the keyboard's own characters; accents are dropped, and the tool tells you when it has to leave a character out."],
  ["Is what I type sent anywhere?", "No. Everything is drawn in this browser tab. If you copy a link to your art, the words are in the part of the address that browsers do not send to the server."],
] as const;

export default function TextToAsciiPage() {
  return (
    <ToolPage slug="text-to-ascii" title={<>Text to <span className="text-accent">ASCII</span></>} lede={<>Type something and see it in {FONTS.length} styles at once. Copy the one you like, or save it as a file.</>} steps={STEPS} faq={FAQ}>
      <TextTool />
    </ToolPage>
  );
}
