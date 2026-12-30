"use client";

import { useEffect, useRef, useState } from "react";

/*
  The preview's width, joined to the device buttons as in the product. It
  reads the page itself, so it counts along while the page narrows, and it
  takes a number: arrows step by one, with Shift by ten.
*/

export const PHONE = 380;
/** Below this the page's rows lay out for a phone (the container query in globals.css). */
export const PHONE_LAYOUT = 540;
const MIN = 320;
const MAX = 640;

export function usePreviewWidth(open: boolean) {
  const [measured, setMeasured] = useState(MAX);

  useEffect(() => {
    if (!open) return;
    const site = document.querySelector<HTMLElement>(".site");
    if (!site) return;
    const observer = new ResizeObserver(() => setMeasured(site.offsetWidth));
    observer.observe(site);
    return () => observer.disconnect();
  }, [open]);

  return measured;
}

export function WidthBox({ width, onChange }: { width: number; onChange: (width: number | null) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const cancelled = useRef(false);

  function commit(value: number) {
    if (!Number.isFinite(value)) return;
    const next = Math.min(MAX, Math.max(MIN, Math.round(value)));
    onChange(next === MAX ? null : next);
  }

  return (
    <label className="st-width">
      <span aria-hidden="true">W</span>
      <input
        inputMode="numeric"
        aria-label="Preview width in pixels"
        value={draft ?? width}
        onFocus={(event) => {
          setDraft(String(width));
          event.currentTarget.select();
        }}
        onChange={(event) => setDraft(event.target.value.replace(/\D/g, "").slice(0, 4))}
        onBlur={() => {
          if (!cancelled.current && draft && Number(draft) !== width) commit(Number(draft));
          cancelled.current = false;
          setDraft(null);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
          if (event.key === "Escape") {
            cancelled.current = true;
            event.currentTarget.blur();
          }
          if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
          event.preventDefault();
          const step = (event.shiftKey ? 10 : 1) * (event.key === "ArrowUp" ? 1 : -1);
          const next = Math.min(MAX, Math.max(MIN, (Number(draft) || width) + step));
          setDraft(String(next));
          commit(next);
        }}
      />
    </label>
  );
}
