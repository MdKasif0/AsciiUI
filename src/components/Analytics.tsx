import Script from "next/script";
import { UMAMI_DOMAINS, UMAMI_SCRIPT, UMAMI_WEBSITE_ID } from "@/lib/analytics";

/**
 * The Umami tracker (src/lib/analytics.ts). No cookies; it honours Do Not Track, ignores the query string and hash (so
 * a search never leaves the browser) and only counts on asciiui.site.
 */
export function Analytics() {
  if (!UMAMI_WEBSITE_ID) return null;
  return (
    <Script
      src={UMAMI_SCRIPT}
      data-website-id={UMAMI_WEBSITE_ID}
      data-domains={UMAMI_DOMAINS}
      data-do-not-track="true"
      data-exclude-search="true"
      data-exclude-hash="true"
      strategy="afterInteractive"
    />
  );
}
