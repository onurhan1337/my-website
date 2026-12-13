"use client";

import { ViewTransition, useSyncExternalStore } from "react";

import { MOTION, titleName } from "@/components/transitions";

/*
  Which title travels on the next navigation. Only one does: the line the
  reader clicked, into the page it opens. Lists don't trade titles with
  each other, and nothing flies back down to a line that may be off screen.

  It is noted on pointerdown, not on click: a prefetched page commits
  almost as soon as the click lands, and the line needs its name in place
  before that. The click is noted too, for keyboards (and to clear a
  stale press). Landing on the new page clears it.
*/

let travelling: string | null = null;
const listeners = new Set<() => void>();

function set(next: string | null) {
  if (next === travelling) return;
  travelling = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Call from capturing pointerdown and click listeners, before the link's own handler runs. */
export function noteIntent(event: MouseEvent) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
  if (!link || link.target === "_blank") return;
  const url = new URL(link.href);
  if (url.origin !== window.location.origin) return;
  set(titleName(url.pathname) ? url.pathname : null);
}

export function clearTravelling() {
  set(null);
}

/** A line's title: plain, unless it is the one being opened. */
export function SharedTitle({ href, children }: { href: string; children: React.ReactNode }) {
  const current = useSyncExternalStore(
    subscribe,
    () => travelling,
    () => null
  );
  const name = current === href ? titleName(href) : null;
  if (!name) return children;
  return (
    <ViewTransition name={name} share="morph" enter={MOTION} exit={MOTION} default="none">
      {children}
    </ViewTransition>
  );
}
