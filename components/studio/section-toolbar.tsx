"use client";

import { ArrowDown, ArrowUp, EyeOff } from "lucide-react";
import { createPortal } from "react-dom";
import type { SectionKey } from "./model";

/*
  The toolbar ikas Studio puts on a selected section: move up, move down,
  and (here, instead of delete) hide. It waits a beat after selection, so
  clicking through sections doesn't flicker toolbars.
*/

interface SectionToolbarProps {
  section: SectionKey;
  first: boolean;
  last: boolean;
  onUp: () => void;
  onDown: () => void;
  onHide: () => void;
}

export function SectionToolbar({ section, first, last, onUp, onDown, onHide }: SectionToolbarProps) {
  // Only ever rendered in the browser (Studio is client-only), so the section
  // can be looked up while rendering.
  const host = document.querySelector<HTMLElement>(`[data-section="${section}"]`);
  if (!host) return null;

  return createPortal(
    <div className="st-toolbar" key={section} onClick={(event) => event.stopPropagation()}>
      <div className="st-toolbar-group">
        <button type="button" data-tip="Move up" aria-label="Move section up" disabled={first} onClick={onUp}>
          <ArrowUp size={16} strokeWidth={1.75} />
        </button>
        <button type="button" data-tip="Move down" aria-label="Move section down" disabled={last} onClick={onDown}>
          <ArrowDown size={16} strokeWidth={1.75} />
        </button>
      </div>
      <div className="st-toolbar-group">
        <button type="button" data-tip="Hide" aria-label="Hide section" onClick={onHide}>
          <EyeOff size={16} strokeWidth={1.75} />
        </button>
      </div>
    </div>,
    host
  );
}
