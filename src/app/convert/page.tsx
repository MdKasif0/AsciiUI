import type { Metadata } from "next";
import Link from "next/link";
import { pieceFiles } from "@/lib/animation-files";
import { readPieceDefaults, readPieceMeta } from "@/lib/animation-meta";
import { pageMeta } from "@/lib/site";
import { Studio } from "@/app/animations/[slug]/Studio";
import type { Sample } from "./DropZone";

export const metadata: Metadata = pageMeta({
  title: "Image to ASCII art converter",
  description: "Turn an image or video into ASCII art in your browser, in ten glyph styles. Your file never leaves your device. Save a PNG or WebM, copy it as text, or put it on your site.",
  path: "/convert/",
});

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
];

const FAQ = [
  ["Is my file uploaded anywhere?", "No. The converter reads your file in this browser tab and draws it on a canvas on your device. Nothing is sent to a server, and the file is gone when you close the tab."],
  ["Which files can I use?", "Images in JPG, PNG or WebP, and videos in MP4 or MOV. Videos can be up to 60 seconds long and up to 1080p (1920 × 1080, either way up); trim or export a smaller copy if yours is bigger. Images can be up to 8000 pixels on their longest side."],
  ["Why doesn't my MOV play?", "Some MOV files hold a codec that the browser can't decode. Safari plays most of them; elsewhere, export the clip as MP4 (H.264) and drop that instead."],
  ["Can I get the ASCII art as text?", "Yes, for still images: Copy as text puts the characters on your clipboard, one line per row. Styles drawn with shapes (dots, tiles, bricks) are copied as the nearest characters."],
  ["How do I put it on my website?", "The Install tab adds the ASCII video piece with the shadcn CLI, the HTML tab gives a script tag for any site, and the Prompt tab hands the whole thing to your AI coding tool, all with your settings. Put your file in your site's public folder and set src to its name."],
  ["Does it work on a white page?", "Yes. Switch the stage to White or Checkerboard to check: the art draws with no background, light glyphs turn to dark ink of the same contrast, and the Printed page preset prints it in halftone dots."],
] as const;

export default function ConvertPage() {
  const slug = "ascii-video", { files, component } = pieceFiles(slug);
  const jsonLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
  return (
    <article className="mx-auto max-w-[1440px] px-2 pt-4 pb-10 font-ui text-ink sm:px-3 sm:pt-6">
      <h1 className="heading text-[clamp(32px,4vw,52px)] leading-[1.05]">Image to <span className="text-accent">ASCII</span> art converter</h1>
      <p className="mt-1 max-w-[70ch] text-[16px] leading-relaxed text-ink-2">
        Turn a picture or a short video into ASCII art, live, in ten glyph styles. It runs in your browser, so your file stays on your device. Then save it, copy it as text, or put it on your site as an <Link href={`/animations/${slug}/`} className="text-ink underline underline-offset-2">ASCII video</Link> piece.
      </p>
      <Studio entry={{ meta: readPieceMeta(slug), defaults: readPieceDefaults(slug) }} component={component} files={files} convert={{ samples: SAMPLES }} />

      <section aria-labelledby="how" className="mt-8 border-t border-line pt-4">
        <h2 id="how" className="heading text-[20px]">How to turn an image into ASCII art</h2>
        <ol className="mt-2 grid gap-2 sm:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="rounded-lg border border-line bg-panel p-2">
              <span className="text-[13px] text-ink-2 tabular-nums">Step {i + 1}</span>
              <h3 className="mt-[2px] text-[16px] text-ink">{title}</h3>
              <p className="mt-1 text-[14px] leading-relaxed text-ink-2">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="faq" className="mt-8 border-t border-line pt-4">
        <h2 id="faq" className="heading text-[20px]">Questions</h2>
        <dl className="mt-2 grid max-w-[80ch] gap-3">
          {FAQ.map(([q, a]) => (
            <div key={q}>
              <dt className="text-[16px] text-ink">{q}</dt>
              <dd className="mt-[4px] text-[15px] leading-relaxed text-ink-2">{a}</dd>
            </div>
          ))}
        </dl>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </article>
  );
}
