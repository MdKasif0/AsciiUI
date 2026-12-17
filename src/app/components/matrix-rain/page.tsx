import { Moved } from "@/components/Moved";
import { MOVED } from "@/lib/moved";

// Matrix rain was a component; it is an animation now. This page only sends old links on.
export const metadata = { title: "Matrix rain moved", robots: { index: false } };

export default function Page() {
  return <Moved to={MOVED["matrix-rain"]} name="Matrix rain" />;
}
