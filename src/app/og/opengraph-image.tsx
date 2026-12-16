import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { isValidElement, type ReactNode } from "react";
import { ImageResponse } from "next/og";
import BlockBanner from "@/ascii/block-banner";
import { META } from "@/ascii/meta";
import { site } from "@/lib/site";

// Rendered once at build time. It lives in its own /og segment so Next does not
// inject it as an extension-less URL; scripts/postbuild.ts copies it to out/og.png,
// which every page names as its Open Graph and Twitter image (see pageMeta).
export const dynamic = "force-static";
export const alt = "AsciiUI: ASCII art components for your website";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

type Run = { text: string; opacity: number };

/** Flatten the banner's rendered <pre> into lines of text runs, keeping each span's opacity. */
function lines(node: ReactNode, opacity = 1, out: Run[][] = [[]]): Run[][] {
  if (typeof node === "string" || typeof node === "number") {
    String(node)
      .split("\n")
      .forEach((part, i) => {
        if (i > 0) out.push([]);
        if (part) out[out.length - 1].push({ text: part, opacity });
      });
  } else if (Array.isArray(node)) {
    node.forEach((n) => lines(n, opacity, out));
  } else if (isValidElement(node)) {
    const props = node.props as { children?: ReactNode; style?: { opacity?: number } };
    lines(props.children, props.style?.opacity ?? opacity, out);
  }
  return out;
}

export default async function OpengraphImage() {
  const font = await readFile(join(process.cwd(), "src/fonts/jetbrains-mono/og/JetBrainsMono-Medium.ttf"));
  // The same banner component the home page renders (a pure server component, so it can be called directly).
  const banner = lines(BlockBanner({ text: "ASCIIUI" }));
  const cell = 20;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#08080A", color: "#EDEDE8", fontFamily: "JetBrains Mono", padding: 72, border: "1px solid #222228" }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          {banner.map((row, y) => (
            <div key={y} style={{ display: "flex", height: cell, fontSize: cell, lineHeight: 1, whiteSpace: "pre" }}>
              {row.map((r, i) => (
                <span key={i} style={{ opacity: r.opacity }}>
                  {r.text}
                </span>
              ))}
            </div>
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 60, lineHeight: 1.1, letterSpacing: -1 }}>ASCII art components</div>
          <div style={{ fontSize: 60, lineHeight: 1.1, letterSpacing: -1 }}>for your website.</div>
          <div style={{ display: "flex", marginTop: 28, fontSize: 26, color: "#8A8A93" }}>Copy a prompt. Paste it into your AI tool. Ship it.</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, color: "#8A8A93", letterSpacing: 3 }}>
          <span>{site.domain.toUpperCase()}</span>
          <span style={{ display: "flex", alignItems: "center" }}>
            {META.length} FREE COMPONENTS
            <span style={{ display: "flex", width: 13, height: 26, marginLeft: 12, background: "#FFB000" }} />
          </span>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "JetBrains Mono", data: font, weight: 500, style: "normal" }] },
  );
}
