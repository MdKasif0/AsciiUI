import { Moved } from "@/components/Moved";
import { MOVED } from "@/lib/moved";

// Starfield was a component; it is an animation now. This page only sends old links on.
export const metadata = { title: "Starfield moved", robots: { index: false } };

export default function Page() {
  return <Moved to={MOVED["starfield"]} name="Starfield" />;
}
