"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/*
  Every tooltip in Studio, drawn once, above everything. A button only says
  what its tip is (data-tip) and where it would like it (data-tip-side);
  drawn inside the button it would be cut by the panel's edge or slide
  under the bar. It turns to the other side when there's no room, and never
  leaves the window.
*/

type Side = "top" | "bottom" | "right";

const DELAY = 100;
const GAP = 10;
const EDGE = 8;

interface Tip {
  text: string;
  side: Side;
  box: DOMRect;
}

export function Tips() {
  const [tip, setTip] = useState<Tip | null>(null);
  const bubble = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let current: HTMLElement | null = null;
    let timer = 0;

    function hide() {
      current = null;
      window.clearTimeout(timer);
      setTip(null);
    }

    function show(target: HTMLElement, delay: number) {
      window.clearTimeout(timer);
      current = target;
      setTip(null);
      timer = window.setTimeout(() => {
        const text = target.dataset.tip;
        if (!text || !target.isConnected || target.matches(":disabled")) return;
        setTip({ text, side: (target.dataset.tipSide as Side) ?? "bottom", box: target.getBoundingClientRect() });
      }, delay);
    }

    function onOver(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      const target = (event.target as Element).closest?.<HTMLElement>("[data-tip]") ?? null;
      if (target === current) return;
      if (target) show(target, DELAY);
      else hide();
    }

    function onFocus(event: FocusEvent) {
      const target = (event.target as Element).closest?.<HTMLElement>("[data-tip]");
      if (target?.matches(":focus-visible")) show(target, 0);
    }

    // A press answers for itself: the tip steps aside until the next visit.
    function onPress() {
      window.clearTimeout(timer);
      setTip(null);
    }

    document.addEventListener("pointerover", onOver);
    document.documentElement.addEventListener("pointerleave", hide);
    document.addEventListener("pointerdown", onPress, true);
    document.addEventListener("keydown", onPress, true);
    document.addEventListener("focusin", onFocus);
    document.addEventListener("focusout", hide);
    window.addEventListener("scroll", hide, true);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("pointerover", onOver);
      document.documentElement.removeEventListener("pointerleave", hide);
      document.removeEventListener("pointerdown", onPress, true);
      document.removeEventListener("keydown", onPress, true);
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("focusout", hide);
      window.removeEventListener("scroll", hide, true);
    };
  }, []);

  // Placed once its size is known, before it's painted.
  useLayoutEffect(() => {
    const node = bubble.current;
    if (!node || !tip) return;
    const { box } = tip;
    const { offsetWidth: width, offsetHeight: height } = node;

    let side = tip.side;
    if (side === "right" && box.right + GAP + width > window.innerWidth - EDGE) side = "bottom";
    if (side === "bottom" && box.bottom + GAP + height > window.innerHeight - EDGE) side = "top";
    if (side === "top" && box.top - GAP - height < EDGE) side = "bottom";

    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const left = side === "right" ? box.right + GAP : Math.max(EDGE, Math.min(x - width / 2, window.innerWidth - width - EDGE));
    const top = side === "right" ? y - height / 2 : side === "bottom" ? box.bottom + GAP : box.top - GAP - height;

    node.dataset.side = side;
    node.style.left = `${Math.round(left)}px`;
    node.style.top = `${Math.round(top)}px`;
    node.style.setProperty("--arrow", `${Math.round(side === "right" ? height / 2 : x - left)}px`);
  }, [tip]);

  if (!tip) return null;
  return createPortal(
    <div ref={bubble} className="st-tip" aria-hidden="true">
      {tip.text}
    </div>,
    document.body
  );
}
