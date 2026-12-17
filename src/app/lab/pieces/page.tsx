import type { Metadata } from "next";
import { PiecesLab } from "./PiecesLab";

export const metadata: Metadata = {
  title: "Pieces lab",
  description: "Test bench for the AsciiUI animated pieces.",
  robots: { index: false, follow: false },
};

/** Not linked from the site and left out of the sitemap. */
export default function PiecesLabPage() {
  return <PiecesLab />;
}
