import { useEffect, useState } from "react";

/** True while the page is at its top. A scene that runs up behind the header sets `data-header` with it, which makes the header see-through (globals.css). */
export function useAtTop() {
  const [top, setTop] = useState(true);
  useEffect(() => {
    const onScroll = () => setTop(window.scrollY < 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return top;
}
