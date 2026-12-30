"use client";

import { useEffect, useRef, useState } from "react";

import { IkasMark } from "@/components/ikas-mark";

import { Icon } from "./icons";
import { useEscape } from "./use-escape";

/*
  The panel's first row. In the product the ikas mark lives inside the page
  selector: under the pointer it turns into a menu icon, and opens the menu
  that leads out of the editor. Here there is one page to edit, so the
  selector names it and doesn't pretend to open. Next to it, where the
  product keeps Errors, is the way out.
*/

interface ContextRowProps {
  pristine: boolean;
  onReset: () => void;
  onClose: () => void;
  /** Publish, on screens too narrow for the bar. */
  children?: React.ReactNode;
}

export function ContextRow({ pristine, onReset, onClose, children }: ContextRowProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  function dismiss() {
    setOpen(false);
    trigger.current?.focus();
  }

  useEscape(open, dismiss);

  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
    function onPointerDown(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const items = Array.from(menu.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []);
    const step = event.key === "ArrowDown" ? 1 : -1;
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    items[(at + step + items.length) % items.length]?.focus();
  }

  return (
    <div className="st-context">
      <div className="st-selector" ref={root}>
        <button
          ref={trigger}
          type="button"
          className="st-logo"
          aria-label="Studio menu"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <IkasMark size={16} />
          <Icon name="menu" />
        </button>
        <Icon name="home" className="st-selector-icon" />
        <span className="st-selector-name">Homepage</span>

        {open && (
          <div ref={menu} className="st-menu" role="menu" aria-label="Studio menu" onKeyDown={onKeyDown}>
            <button type="button" role="menuitem" onClick={onClose}>
              <Icon name="arrowLeft" />
              Back to the site
              <kbd>Esc</kbd>
            </button>
            <span className="st-menu-line" role="separator" />
            <button
              type="button"
              role="menuitem"
              disabled={pristine}
              onClick={() => {
                onReset();
                dismiss();
              }}
            >
              <Icon name="reset" />
              Reset layout
            </button>
          </div>
        )}
      </div>
      {children}
      <button type="button" className="st-tool" data-tip="Close Studio · Esc" data-tip-side="right" aria-label="Close Studio" onClick={onClose}>
        <Icon name="close" />
      </button>
    </div>
  );
}
