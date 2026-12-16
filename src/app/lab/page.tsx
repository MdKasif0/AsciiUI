import type { Metadata } from "next";
import { Lab } from "./Lab";

export const metadata: Metadata = {
  title: "Engine lab",
  description: "Test bench for the AsciiStage render engine.",
  robots: { index: false, follow: false },
};

/** Not linked from the site and left out of the sitemap. */
export default function LabPage() {
  return <Lab />;
}
