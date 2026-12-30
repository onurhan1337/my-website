"use client";

import { Fragment } from "react";
import { createPortal } from "react-dom";

import { Icon } from "./icons";
import type { SectionKey } from "./model";

/*
  The toolbar ikas Studio puts on a selected section: move up, move down,
  and (here, instead of delete) hide. On the section's lower edge, Add
  section, for what should come right after it; only when something is
  hidden, since there's nothing else to add. Both wait a beat after
  selection, so clicking through sections doesn't flicker them.
*/

interface SectionToolbarProps {
  section: SectionKey;
  first: boolean;
  last: boolean;
  onUp: () => void;
  onDown: () => void;
  onHide: () => void;
  /** Left out when there is nothing to add. */
  onAdd?: () => void;
}

export function SectionToolbar({ section, first, last, onUp, onDown, onHide, onAdd }: SectionToolbarProps) {
  // Only ever rendered in the browser (Studio is client-only), so the section
  // can be looked up while rendering.
  const host = document.querySelector<HTMLElement>(`[data-section="${section}"]`);
  if (!host) return null;

  return createPortal(
    <Fragment key={section}>
      <div className="st-toolbar" onClick={(event) => event.stopPropagation()}>
        <div className="st-toolbar-group">
          <button type="button" data-tip="Move up" data-tip-side="right" aria-label="Move section up" disabled={first} onClick={onUp}>
            <Icon name="arrowUp" />
          </button>
          <button type="button" data-tip="Move down" data-tip-side="right" aria-label="Move section down" disabled={last} onClick={onDown}>
            <Icon name="arrowDown" />
          </button>
        </div>
        <div className="st-toolbar-group">
          <button type="button" data-tip="Hide" data-tip-side="right" aria-label="Hide section" onClick={onHide}>
            <Icon name="eyeOff" />
          </button>
        </div>
      </div>
      {onAdd && (
        <button
          type="button"
          className="st-add-after"
          onClick={(event) => {
            event.stopPropagation();
            onAdd();
          }}
        >
          <Icon name="plusCircle" />
          Add section
        </button>
      )}
    </Fragment>,
    host
  );
}
