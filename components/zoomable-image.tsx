"use client";

import Image from "next/image";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/*
  A screenshot you can open. The enlarged image grows out of the spot where
  the thumbnail sits, not out of the middle of the screen, and goes back
  there a little faster than it came. Esc, a click, or the scroll wheel
  closes it.
*/

interface ZoomableImageProps {
  src: string;
  alt: string;
  priority?: boolean;
}

export function ZoomableImage({ src, alt, priority }: ZoomableImageProps) {
  const [phase, setPhase] = useState<"closed" | "open" | "closing">("closed");
  const [origin, setOrigin] = useState("50% 50%");
  const thumb = useRef<HTMLButtonElement>(null);
  const big = useRef<HTMLImageElement>(null);

  const close = useCallback(() => {
    setPhase((current) => (current === "open" ? "closing" : current));
  }, []);

  // Point the zoom's transform-origin at the thumbnail's center.
  useLayoutEffect(() => {
    if (phase !== "open" || !thumb.current || !big.current) return;
    const from = thumb.current.getBoundingClientRect();
    const to = big.current.getBoundingClientRect();
    const x = from.left + from.width / 2 - to.left;
    const y = from.top + from.height / 2 - to.top;
    setOrigin(`${Math.round(x)}px ${Math.round(y)}px`);
  }, [phase]);

  useEffect(() => {
    if (phase === "closed") return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", close, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", close);
    };
  }, [phase, close]);

  return (
    <>
      <button
        ref={thumb}
        type="button"
        className="zoom-thumb outlined relative block aspect-video w-full overflow-hidden rounded-lg bg-well"
        aria-label={`Enlarge: ${alt}`}
        onClick={() => setPhase("open")}
      >
        <Image
          src={src}
          alt={alt}
          fill
          priority={priority}
          className="object-cover object-top"
          sizes="(max-width: 640px) 100vw, 640px"
        />
      </button>

      {phase !== "closed" &&
        createPortal(
          <div
            className="zoom-overlay"
            data-closing={phase === "closing" ? "" : undefined}
            role="dialog"
            aria-modal="true"
            aria-label={alt}
            onClick={close}
            onAnimationEnd={(event) => {
              if (phase === "closing" && event.target === event.currentTarget) {
                setPhase("closed");
                thumb.current?.focus({ preventScroll: true });
              }
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={big}
              src={src}
              alt={alt}
              className="zoom-image outlined"
              style={{ transformOrigin: origin }}
            />
          </div>,
          document.body
        )}
    </>
  );
}
