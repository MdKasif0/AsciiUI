import { Moved } from "@/components/Moved";
import { MOVED } from "@/lib/moved";

// Drifting dunes was a component; it is an animation now. This page only sends old links on.
export const metadata = { title: "Drifting dunes moved", robots: { index: false } };

export default function Page() {
  return <Moved to={MOVED["drifting-dunes"]} name="Drifting dunes" />;
}
