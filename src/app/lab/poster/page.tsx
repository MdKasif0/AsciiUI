import type { Metadata } from "next";
import { Poster } from "./Poster";

export const metadata: Metadata = { title: "Poster", robots: { index: false, follow: false } };

/** One piece, full bleed, for scripts/posters.ts to capture. Not linked from the site and left out of the sitemap. */
export default function PosterPage() {
  return <Poster />;
}
