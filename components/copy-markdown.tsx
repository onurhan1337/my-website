"use client";

import { useEffect, useRef, useState } from "react";

/*
  For pasting a post into a model: copies the page's Markdown twin. The label
  blurs into "Copied", the same way every copy on the site answers.
*/
export function CopyMarkdown({ path }: { path: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    try {
      const response = await fetch(`/md${path}.md`);
      if (!response.ok) throw new Error(String(response.status));
      await navigator.clipboard.writeText(await response.text());
      setState("copied");
    } catch {
      setState("failed");
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 1800);
  }

  const swap = "col-start-1 row-start-1 transition-[opacity,filter] duration-200";
  const label = state === "copied" ? "Copied" : state === "failed" ? "Couldn’t copy" : "Copy as Markdown";

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-grid justify-items-start text-ink-2 transition-colors hover:text-ink"
    >
      <span className={swap} style={{ opacity: state === "idle" ? 1 : 0, filter: state === "idle" ? "none" : "blur(2px)" }}>
        Copy as Markdown
      </span>
      <span aria-hidden="true" className={swap} style={{ opacity: state === "idle" ? 0 : 1, filter: state === "idle" ? "blur(2px)" : "none" }}>
        {label}
      </span>
      <span aria-live="polite" className="sr-only">
        {state === "copied" ? "Markdown copied" : state === "failed" ? "Couldn’t copy" : ""}
      </span>
    </button>
  );
}
