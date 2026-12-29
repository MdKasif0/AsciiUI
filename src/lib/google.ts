// Google Analytics, through the owner's Tag Manager container. It runs for everyone on asciiui.site, with no banner (the
// owner's choice, 2026-12-19), unless the visitor turns it off on /privacy or their browser asks sites not to track.
// /privacy says exactly what it sends. Change that page with this file.
import { tuckSearch } from "@/lib/search-url";

const CONTAINER = "GTM-T78QF5P6", PROPERTY = "G-35JJCEZS8X";
const HOSTS = ["asciiui.site", "www.asciiui.site"];
const KEY = "asciiui-analytics", COOKIE_DAYS = 180;

/** yes (the default), no, or off (a test copy of the site, a frame, the server). */
export type Choice = "yes" | "no" | "off";

declare global {
  interface Window { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void }
}

const listeners = new Set<() => void>();
let here: Choice | null = null; // this page's answer, for browsers that refuse storage
let ready = false; // its queue is set up
let added = false; // its script is on the page

/** Do Not Track and Global Privacy Control both count as a no. */
const asksNotTo = () => navigator.doNotTrack === "1" || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;

export function readChoice(): Choice {
  if (!HOSTS.includes(location.hostname) || window.top !== window) return "off";
  if (here) return here;
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "yes" || saved === "no") return saved;
  } catch { /* storage is blocked */ }
  return asksNotTo() ? "no" : "yes";
}

export function choose(choice: "yes" | "no") {
  try { localStorage.setItem(KEY, choice); here = null; } catch { here = choice; }
  listeners.forEach((l) => l());
}

/** Tells `onChange` about an answer given here or in another tab. */
export function watchChoice(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => { listeners.delete(onChange); window.removeEventListener("storage", onChange); };
}

const disable = (off: boolean) => { (window as unknown as Record<string, boolean>)[`ga-disable-${PROPERTY}`] = off; };

export function startGoogle() {
  disable(false);
  addScript();
  if (ready) return;
  ready = true;
  tuckSearch(); // what someone searched for leaves the address before Google can read it
  window.dataLayer = window.dataLayer ?? [];
  // Google's script reads the arguments object itself: an array is ignored.
  // eslint-disable-next-line prefer-rest-params
  const gtag = function () { window.dataLayer!.push(arguments); } as (...args: unknown[]) => void;
  window.gtag = gtag;
  gtag("consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
  gtag("set", { allow_google_signals: false, allow_ad_personalization_signals: false, cookie_expires: COOKIE_DAYS * 86_400 });
  // A page of this site that linked here may have had a search in its address.
  if (document.referrer.startsWith(location.origin)) gtag("set", { page_referrer: document.referrer.split(/[?#]/)[0] });
  gtag("js", new Date());
}

/** Adds Google's script once the page has a moment to spare, unless the visitor has turned it off by then. */
function addScript() {
  whenQuiet(() => {
    if (added || readChoice() !== "yes") return;
    added = true;
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${CONTAINER}`;
    document.head.append(script);
  });
}

/** Once the page has loaded and has a moment to spare: Google's script is bigger than most pages here, and nobody waits for it. What happens before then is kept in dataLayer. */
function whenQuiet(run: () => void) {
  const soon = () => { if (typeof window.requestIdleCallback === "function") requestIdleCallback(run, { timeout: 4000 }); else setTimeout(run, 1500); }; // Safari has no idle callback
  if (document.readyState === "complete") soon();
  else window.addEventListener("load", soon, { once: true });
}

/** Stops Google for the rest of this page and deletes its cookies. The next page doesn't load it at all. */
export function stopGoogle() {
  if (ready) disable(true);
  for (const { 0: name } of document.cookie.split("; ").map((c) => c.split("="))) {
    if (name !== "_ga" && !name.startsWith("_ga_")) continue;
    for (const domain of ["", "; domain=asciiui.site"]) document.cookie = `${name}=; path=/; max-age=0${domain}`;
  }
}
