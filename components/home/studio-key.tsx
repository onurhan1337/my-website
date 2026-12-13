"use client";

import { useEffect, useRef, useState } from "react";

import { isStudioKey } from "@/components/studio/model";

import type { Copy } from "./copy";

/*
  The Studio line's shortcut, drawn as the key itself. Nothing else on the
  page is raised, so it reads before the label does.

  It presses itself once, the first time it comes into view: the gesture
  explains the line. After that it only answers: it rises a little under
  the pointer, and goes down while S is held (or the line is pressed), so
  the key on screen moves with the one under your finger as Studio opens.

  Touch screens have no S to press; they get "Try it" and a tappable line.
*/

export function StudioKey({ copy }: { copy: Copy }) {
  const key = useRef<HTMLElement>(null);
  const [down, setDown] = useState(false);

  // Mirror the real key.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (isStudioKey(event)) setDown(true);
    }
    function onKeyUp(event: KeyboardEvent) {
      if (event.key.toLowerCase() === "s") setDown(false);
    }
    const release = () => setDown(false);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", release);
    };
  }, []);

  // Show the gesture once, a beat after the key is fully in view.
  useEffect(() => {
    const node = key.current;
    if (!node || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce), (hover: none)").matches) return;

    let timer: number | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        timer = window.setTimeout(() => {
          node.dataset.demo = "";
          node.addEventListener("animationend", () => delete node.dataset.demo, { once: true });
        }, 900);
      },
      { threshold: 1 }
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, []);

  const { before, after } = copy.studioKey;

  return (
    <span className="when studio-try" aria-hidden="true">
      <span className="studio-try-touch">{copy.tryIt}</span>
      <span className="studio-try-keys">
        {before && <span>{before}</span>}
        <kbd ref={key} className="key" data-down={down ? "" : undefined}>
          S
        </kbd>
        {after && <span>{after}</span>}
      </span>
    </span>
  );
}
