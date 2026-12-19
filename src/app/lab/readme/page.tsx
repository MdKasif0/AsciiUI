import type { Metadata } from "next";
import { Readme } from "./Readme";

export const metadata: Metadata = { title: "README art", robots: { index: false, follow: false } };

/** The README's charts, for scripts/readme.ts to capture. Not linked from the site and left out of the sitemap. */
export default function ReadmePage() {
  return <Readme />;
}
