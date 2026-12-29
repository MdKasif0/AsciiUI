// What a visitor types in a library's search box is kept after the # of the address (/components/#q=box), not in ?q=:
// a link to a search still works, but that part never leaves the browser, so no analytics tool can read it.

const hashParams = () => new URLSearchParams(window.location.hash.slice(1));

/**
 * The filters in the address, and the search: after the #, or in ?q= on an older link. For an effect, when a library
 * page opens: the server writes the page without them, and Next's `useSearchParams` would make the browser throw that
 * page away and draw every card again.
 */
export function readParams() {
  const params = new URLSearchParams(window.location.search);
  return { params, q: params.get("q") || hashParams().get("q") || "" };
}

/** Replace the filters in place: no history entry per keystroke. Empty values are dropped. */
export function writeParams({ q, ...filters }: Record<string, string>) {
  const url = new URL(window.location.href);
  url.searchParams.delete("q");
  for (const [k, v] of Object.entries(filters)) {
    if (v) url.searchParams.set(k, v);
    else url.searchParams.delete(k);
  }
  window.history.replaceState(null, "", url.pathname + url.search + (q ? `#${new URLSearchParams({ q })}` : ""));
}

/** Moves an older link's ?q= behind the #. */
export function tuckSearch() {
  const params = new URLSearchParams(window.location.search), q = params.get("q");
  if (q !== null) writeParams({ q });
}
