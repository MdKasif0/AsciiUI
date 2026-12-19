// The clicks the site counts, each with the slug of what was copied or exported (/privacy lists them). They go to Google
// Analytics unless the visitor turned it off (src/lib/google.ts), and to Umami, which is not in use: its tracker only loads
// when NEXT_PUBLIC_UMAMI_WEBSITE_ID is set at build time, and /privacy stops that build until it describes Umami too.

export const EVENTS = ["copy_prompt", "copy_install", "copy_html", "install_mcp", "export_png", "export_webm", "convert_used", "download_template", "tool_export"] as const;
export type EventName = (typeof EVENTS)[number];
/** The events that count as a copy, for the "Most copied" sort (scripts/stats.ts). */
export const COPY_EVENTS: EventName[] = ["copy_prompt", "copy_install", "copy_html"];

export const UMAMI_WEBSITE_ID = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID ?? "";
export const UMAMI_SCRIPT = "https://cloud.umami.is/script.js";
/** Only the production domain is counted: local runs and preview URLs send nothing. */
export const UMAMI_DOMAINS = "asciiui.site,www.asciiui.site";

declare global {
  interface Window { umami?: { track: (event: string, data?: Record<string, string>) => void } }
}

/** Counts one event. Does nothing when no analytics is running (turned off, blocked or a local copy). */
export function track(event: EventName, slug: string) {
  try { window.gtag?.("event", event, { slug }); window.umami?.track(event, { slug }); } catch { /* analytics never breaks the page */ }
}
