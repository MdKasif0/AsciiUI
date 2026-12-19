import type { Metadata } from "next";
import { Studio } from "@/app/animations/[slug]/Studio";
import { TextLink } from "@/components/page/Page";
import type { Sample } from "@/components/tools/DropZone";
import { ToolPage } from "@/components/tools/ToolPage";
import { pieceFiles } from "@/lib/animation-files";
import { readPieceDefaults, readPieceMeta } from "@/lib/animation-meta";
import { pageMeta } from "@/lib/site";
import { toolBySlug } from "@/lib/tools";

export const metadata: Metadata = pageMeta({ title: "Image to ASCII art converter", description: toolBySlug("image-to-ascii").description, path: "/tools/image-to-ascii/" });

/** Drawn for AsciiUI by scripts/convert-samples.ts: one per image format the converter takes. */
const SAMPLES: Sample[] = [
  { name: "peaks", label: "Peaks (JPG)", src: "/convert/peaks.jpg", alt: "Mountain ridges at dusk under a low sun, drawn in text characters" },
  { name: "spheres", label: "Spheres (PNG)", src: "/convert/spheres.png", alt: "Three shaded spheres on a grey floor, drawn in text characters" },
  { name: "fern", label: "Fern (WebP)", src: "/convert/fern.webp", alt: "A fern frond on a pale green ground, drawn in text characters" },
];

const STEPS = [
  ["Drop your file", "Drag an image or a short video onto the box, choose one, or paste an image you copied. A JPG, PNG, WebP, MP4 or MOV works."],
  ["Pick a look", "Try the presets under the stage, then fine-tune the glyph style, palette, detail, contrast and the rest in the settings."],
  ["Take it with you", "Save the frame as a PNG, record 6 seconds of video, or copy a still as plain text. To put it on your site, use the Install, HTML or Prompt tab."],
] as const;

const FAQ = [
  ["Is my file uploaded anywhere?", "No. The converter reads your file in this browser tab and draws it on a canvas on your device. Nothing is sent to a server, and the file is gone when you close the tab."],
  ["Which files can I use?", "Images in JPG, PNG or WebP, and videos in MP4 or MOV. Videos can be up to 60 seconds long and up to 1080p (1920 × 1080, either way up); trim or export a smaller copy if yours is bigger. Images can be up to 8000 pixels on their longest side."],
  ["Why doesn't my MOV play?", "Some MOV files hold a codec that the browser can't decode. Safari plays most of them; elsewhere, export the clip as MP4 (H.264) and drop that instead."],
  ["Can I get the ASCII art as text?", "Yes, for still images: Copy as text puts the characters on your clipboard, one line per row. Styles drawn with shapes (dots, tiles, bricks) are copied as the nearest characters."],
  ["How do I put it on my website?", "The Install tab adds the ASCII video piece with the shadcn CLI, the HTML tab gives a script tag for any site, and the Prompt tab hands the whole thing to your AI coding tool, all with your settings. Put your file in your site's public folder and set src to its name."],
  ["Does it work on a white page?", "Yes. Switch the stage to White or Checkerboard to check: the art draws with no background, light glyphs turn to dark ink of the same contrast, and the Printed page preset prints it in halftone dots."],
] as const;

export default function ImageToAsciiPage() {
  const slug = "ascii-video", { files, component } = pieceFiles(slug);
  return (
    <ToolPage slug="image-to-ascii" title={<>Image to <span className="text-accent">ASCII</span></>} lede={<>Turn a picture or a short video into ASCII art, live, in ten glyph styles. Then save it, copy it as text, or put it on your site as an <TextLink href={`/animations/${slug}/`}>ASCII video</TextLink> piece.</>} steps={STEPS} faq={FAQ}>
      <Studio entry={{ meta: readPieceMeta(slug), defaults: readPieceDefaults(slug) }} component={component} files={files} convert={{ samples: SAMPLES }} />
    </ToolPage>
  );
}
