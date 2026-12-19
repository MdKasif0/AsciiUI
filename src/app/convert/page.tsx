import { Moved } from "@/components/Moved";

export const metadata = { title: "Image to ASCII moved", robots: { index: false } };

/** The old address of the converter, now one of the tools. */
export default function Page() {
  return <Moved to="/tools/image-to-ascii/" name="Image to ASCII" where="Tools">It is the same converter, at a new address.</Moved>;
}
