import type { Metadata, Viewport } from "next";
import { geistPixel, instrumentSans, jetbrainsMono, vt323 } from "./fonts";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Analytics } from "@/components/Analytics";
import { GoogleAnalytics } from "@/components/GoogleAnalytics";
import { ogImage, site } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name}: ASCII art components and animations for React`, template: `%s · ${site.name}` },
  description: site.description,
  applicationName: site.name,
  // Results may show a large picture and as much text as they like. A page that asks not to be listed (robots: { index: false }) replaces this.
  robots: { "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  openGraph: { type: "website", siteName: site.name, locale: "en_US", images: [ogImage] },
  twitter: { card: "summary_large_image", images: [ogImage.url] },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jetbrainsMono.variable} ${instrumentSans.variable} ${geistPixel.variable} ${vt323.variable} h-full`}>
      <body className="flex min-h-full flex-col font-ui text-body">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
        <Analytics />
        <GoogleAnalytics />
      </body>
    </html>
  );
}
