/** What a page of this site sends a template preview in a frame (?embed=1) to pause or play its scene. The frame sends the same with "?" when it is ready. */
export const PAUSE_MESSAGE = "asciiui:paused";
export const PAUSE_ASK = `${PAUSE_MESSAGE}?`;
/** What a preview in a frame sends once its scene has drawn: until then the page shows a picture of the template. */
export const DRAWN_MESSAGE = "asciiui:drawn";
