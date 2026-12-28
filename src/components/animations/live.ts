"use client";

import { useEffect, useSyncExternalStore } from "react";

/** At most this many cards in the animations grid run live at once; the rest show their posters. */
export const LIVE_LIMIT = 2;

let live: string[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));

/** Ask for a live slot. When both are taken, the card that started first gives its slot up. */
function request(id: string) {
  if (live.includes(id)) return;
  live = [...live, id].slice(-LIVE_LIMIT);
  emit();
}
function release(id: string) {
  if (!live.includes(id)) return;
  live = live.filter((x) => x !== id);
  emit();
}

/** Whether this card may run now. `id` is the card's, not the piece's: a new piece has two cards. `wants` comes from hover, focus or (on touch) being centred in view. */
export function useLive(id: string, wants: boolean) {
  useEffect(() => {
    if (wants) request(id);
    else release(id);
  }, [id, wants]);
  useEffect(() => () => release(id), [id]);
  return useSyncExternalStore(subscribe, () => live.includes(id), () => false);
}

/** How many cards run now, for the check that the grid never goes over the limit. */
export const liveCount = () => live.length;
