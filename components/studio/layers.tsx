"use client";

import {
  AtSign,
  Box,
  Briefcase,
  ChevronRight,
  Code,
  Eye,
  EyeOff,
  Home,
  PenLine,
  StickyNote,
  type LucideIcon,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { SECTIONS, type Layout, type SectionKey } from "./model";

/*
  The Layers tab, after ikas Studio's: sections in page order with what they
  hold folded underneath, rows that drag to reorder. Like the real editor,
  the drag is hand-rolled: the row you pick up dims, a copy follows the
  pointer, and a hairline with a ring shows where it will land.
*/

const ICONS: Record<SectionKey, LucideIcon> = {
  work: Briefcase,
  software: Code,
  writing: PenLine,
  notes: StickyNote,
  elsewhere: AtSign,
};

interface Drag {
  key: SectionKey;
  x: number;
  y: number;
  to: number;
  line: number;
}

interface LayersProps {
  layout: Layout;
  outline: Record<SectionKey, string[]>;
  selected: SectionKey | null;
  onSelect: (key: SectionKey) => void;
  onMove: (key: SectionKey, to: number) => void;
  onToggle: (key: SectionKey) => void;
}

export function Layers({ layout, outline, selected, onSelect, onMove, onToggle }: LayersProps) {
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState<Partial<Record<SectionKey, boolean>>>({});
  const [drag, setDrag] = useState<Drag | null>(null);
  const pending = useRef<{ key: SectionKey; y: number; id: number } | null>(null);


  const target = useCallback(
    (key: SectionKey, y: number) => {
      const nodes = Array.from(
        list.current?.querySelectorAll<HTMLElement>(":scope > li") ?? []
      ).filter((node) => node.dataset.key !== key);
      const box = list.current!.getBoundingClientRect();
      let to = 0;
      for (const node of nodes) {
        const rect = node.getBoundingClientRect();
        if (y > rect.top + rect.height / 2) to++;
      }
      const edge =
        to < nodes.length
          ? nodes[to].getBoundingClientRect().top - 3
          : nodes[nodes.length - 1].getBoundingClientRect().bottom + 3;
      return { to, line: Math.round(edge - box.top) };
    },
    []
  );

  // Handlers read the drag from a ref: a quick flick can release before
  // React has rendered the drag that started it.
  const dragRef = useRef<Drag | null>(null);
  const latest = useRef({ order: layout.order, onMove, onSelect });
  useEffect(() => {
    latest.current = { order: layout.order, onMove, onSelect };
  });

  useEffect(() => {
    function handleMove(event: PointerEvent) {
      const start = pending.current;
      if (!start || event.pointerId !== start.id) return;
      if (!dragRef.current && Math.abs(event.clientY - start.y) < 4) return;
      const next = { key: start.key, x: event.clientX, y: event.clientY, ...target(start.key, event.clientY) };
      dragRef.current = next;
      setDrag(next);
    }

    function handleUp(event: PointerEvent) {
      const start = pending.current;
      if (!start || event.pointerId !== start.id) return;
      pending.current = null;
      const current = dragRef.current;
      dragRef.current = null;
      const { order, onMove, onSelect } = latest.current;
      if (current) {
        // `to` counts positions without the dragged row, so its old index means no move.
        if (current.to !== order.indexOf(current.key)) onMove(current.key, current.to);
        setDrag(null);
      } else {
        onSelect(start.key);
      }
    }

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleUp);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleUp);
    };
  }, [target]);

  useEffect(() => {
    document.documentElement.toggleAttribute("data-grabbing", Boolean(drag));
    return () => document.documentElement.removeAttribute("data-grabbing");
  }, [drag]);

  const DragIcon = drag ? ICONS[drag.key] : null;

  return (
    <div className="st-layers">
      <div className="st-page">
        <Home size={16} strokeWidth={1.75} aria-hidden="true" />
        <span>Homepage</span>
      </div>

      <p className="st-heading">
        Sections <span>({layout.order.length})</span>
      </p>

      <div className="relative">
        <ul ref={list} className="st-tree" role="tree" aria-label="Sections">
          {layout.order.map((key, index) => {
            const Icon = ICONS[key];
            const hidden = layout.hidden.includes(key);
            // A selected section unfolds, the way the real tree follows the
            // canvas, unless it was folded by hand.
            const expanded = open[key] ?? selected === key;
            const isSelected = selected === key;

            return (
              <li
                key={key}
                data-key={key}
                className="st-node"
                style={{ "--scan": index } as React.CSSProperties}
                data-selected={isSelected ? "" : undefined}
                data-dragging={drag?.key === key ? "" : undefined}
                role="treeitem"
                aria-selected={isSelected}
                aria-expanded={expanded}
              >
                <div
                  className="st-item"
                  data-hidden={hidden ? "" : undefined}
                  tabIndex={0}
                  onPointerDown={(event) => {
                    if ((event.target as Element).closest("button")) return;
                    if (event.button !== 0) return;
                    pending.current = { key, y: event.clientY, id: event.pointerId };
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onSelect(key);
                    }
                  }}
                >
                  <button
                    type="button"
                    className="st-chevron"
                    aria-label={expanded ? `Fold ${SECTIONS[key]}` : `Unfold ${SECTIONS[key]}`}
                    data-open={expanded ? "" : undefined}
                    onClick={() => setOpen((current) => ({ ...current, [key]: !expanded }))}
                  >
                    <ChevronRight size={14} strokeWidth={2} />
                  </button>
                  <Icon className="st-icon" data-kind="section" size={16} strokeWidth={2} aria-hidden="true" />
                  <span className="st-name">{SECTIONS[key]}</span>
                  <button
                    type="button"
                    className="st-action"
                    data-tip={hidden ? "Show" : "Hide"}
                    aria-label={hidden ? `Show ${SECTIONS[key]}` : `Hide ${SECTIONS[key]}`}
                    onClick={() => onToggle(key)}
                  >
                    {hidden ? <EyeOff size={14} strokeWidth={1.75} /> : <Eye size={14} strokeWidth={1.75} />}
                  </button>
                </div>

                <div className="st-children" data-open={expanded ? "" : undefined}>
                  <div>
                    <ul role="group">
                      {outline[key].map((label, index) => (
                        <li key={label + index} className="st-item st-child" data-hidden={hidden ? "" : undefined}>
                          <span className="st-chevron" aria-hidden="true" />
                          <Box className="st-icon" data-kind="component" size={16} strokeWidth={2} aria-hidden="true" />
                          <span className="st-name">{label}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        {drag && <span className="st-drop" style={{ top: drag.line }} aria-hidden="true" />}
      </div>

      {drag &&
        DragIcon &&
        createPortal(
          <div className="st-ghost" style={{ left: drag.x + 12, top: drag.y - 15 }} aria-hidden="true">
            <DragIcon className="st-icon" data-kind="section" size={16} strokeWidth={2} />
            {SECTIONS[drag.key]}
          </div>,
          document.body
        )}
    </div>
  );
}
