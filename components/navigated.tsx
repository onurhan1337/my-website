"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { clearTravelling, noteIntent } from "@/components/shared-title";

/*
  Two things that happen around a navigation.

  Before it: pressing an internal link notes which title, if any, should
  travel into the next page (see components/shared-title.tsx). The
  listeners capture, so they run before the link starts the navigation.

  After it: the home page assembles itself once a session
  (html:not([data-seen])). The boot script marks the session on the next
  full load, but a reader who moves around by links never reloads, so
  coming back home would replay the entrance on top of the page
  transition. The first navigation marks it instead. Landing also clears
  the travelling title.
*/
export function Navigated() {
  const pathname = usePathname();
  const first = useRef(pathname);

  useEffect(() => {
    document.addEventListener("pointerdown", noteIntent, true);
    document.addEventListener("click", noteIntent, true);
    return () => {
      document.removeEventListener("pointerdown", noteIntent, true);
      document.removeEventListener("click", noteIntent, true);
    };
  }, []);

  useEffect(() => {
    clearTravelling();
    if (pathname !== first.current) document.documentElement.dataset.seen = "";
  }, [pathname]);

  return null;
}
