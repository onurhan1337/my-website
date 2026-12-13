"use client";

import { useEffect, useRef, useState } from "react";

/** The one share action a note needs. The label blurs into "Copied" and back. */
export function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {}
  }

  const swap = "col-start-1 row-start-1 transition-[opacity,filter] duration-200";

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-grid justify-items-end text-ink-2 transition-colors hover:text-ink"
    >
      <span
        className={swap}
        style={{ opacity: copied ? 0 : 1, filter: copied ? "blur(2px)" : "none" }}
      >
        Copy link
      </span>
      <span
        aria-hidden="true"
        className={swap}
        style={{ opacity: copied ? 1 : 0, filter: copied ? "none" : "blur(2px)" }}
      >
        Copied
      </span>
      <span aria-live="polite" className="sr-only">
        {copied ? "Link copied" : ""}
      </span>
    </button>
  );
}
