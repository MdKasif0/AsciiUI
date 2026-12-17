import { Moved } from "@/components/Moved";
import { MOVED } from "@/lib/moved";

// Ripple field was a component; it is an animation now. This page only sends old links on.
export const metadata = { title: "Ripple field moved", robots: { index: false } };

export default function Page() {
  return <Moved to={MOVED["ripple-field"]} name="Ripple field" />;
}
