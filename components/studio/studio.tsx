"use client";

import { Blocks, Layers as LayersIcon, Monitor, Redo2, RotateCw, Smartphone, SwatchBook, Undo2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BuildOnIkas } from "./build";
import { GlobalValues } from "./global-values";
import { Layers } from "./layers";
import {
  apply,
  DEFAULT_LAYOUT,
  move,
  OPEN_EVENT,
  readPublished,
  same,
  writePublished,
  type Device,
  type Layout,
  type SectionKey,
} from "./model";
import { PublishButton, PublishCard, usePublish } from "./publish";
import { SectionToolbar } from "./section-toolbar";

/*
  Studio
  ──────
  At ikas I work on Studio, the editor merchants use to shape their stores.
  This is a pocket version of it, pointed at my own home page and built from
  how the real one works: a rail with Layers and Global Values, a section
  tree you drag to reorder, an orange outline and a small toolbar on the
  selected section, a device toggle, undo and redo, and Publish.

  Ways in: the Studio line under ikas, typing "ikas" anywhere, or /#studio.
*/

type Tab = "layers" | "values" | "build";

interface History {
  past: Layout[];
  present: Layout;
  future: Layout[];
}

function useToast() {
  const [toast, setToast] = useState<{ text: string; leaving: boolean } | null>(null);
  const timers = useRef<number[]>([]);

  const show = useCallback((text: string) => {
    timers.current.forEach(window.clearTimeout);
    setToast({ text, leaving: false });
    timers.current = [
      window.setTimeout(() => setToast((t) => t && { ...t, leaving: true }), 2200),
      window.setTimeout(() => setToast(null), 2420),
    ];
  }, []);

  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);
  return { toast, show };
}

function isTyping(target: EventTarget | null) {
  const node = target as HTMLElement | null;
  return Boolean(node?.isContentEditable || node?.closest?.("input, textarea, select"));
}

export function Studio({ outline }: { outline: Record<SectionKey, string[]> }) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [tab, setTab] = useState<Tab>("layers");
  const [device, setDevice] = useState<Device>("desktop");
  const [published, setPublished] = useState<Layout>(DEFAULT_LAYOUT);
  const [history, setHistory] = useState<History>({ past: [], present: DEFAULT_LAYOUT, future: [] });
  const [selected, setSelected] = useState<SectionKey | null>(null);
  const [replaying, setReplaying] = useState(false);
  const { toast, show: showToast } = useToast();

  const layout = history.present;
  const dirty = !same(layout, published);

  const commit = useCallback((next: Layout) => {
    setHistory((h) => (same(h.present, next) ? h : { past: [...h.past, h.present].slice(-50), present: next, future: [] }));
  }, []);

  const undo = useCallback(() => {
    setHistory((h) => {
      if (!h.past.length) return h;
      return { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] };
    });
  }, []);

  const redo = useCallback(() => {
    setHistory((h) => {
      if (!h.future.length) return h;
      return { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) };
    });
  }, []);

  const draft = useRef(layout);
  useEffect(() => {
    draft.current = layout;
  });

  // Publishing commits whatever the draft is when the last step finishes.
  const publish = usePublish(
    useCallback(() => {
      writePublished(draft.current);
      setPublished(draft.current);
    }, [])
  );

  // Every change to the draft goes straight onto the page.
  useEffect(() => {
    if (open) apply(layout);
  }, [layout, open]);

  const start = useCallback(() => {
    if (document.documentElement.hasAttribute("data-studio")) return;
    const current = readPublished();
    setPublished(current);
    setHistory({ past: [], present: current, future: [] });
    setSelected(null);
    setTab("layers");
    setDevice("desktop");
    setClosing(false);
    setOpen(true);
  }, []);

  const finish = useCallback(() => {
    setOpen(false);
    setClosing(false);
    setSelected(null);
  }, []);

  const latest = useRef({ layout, published, running: publish.running });
  useEffect(() => {
    latest.current = { layout, published, running: publish.running };
  });

  const close = useCallback(() => {
    const { layout, published, running } = latest.current;
    if (running) return;
    if (!same(layout, published)) {
      apply(published);
      showToast("Changes discarded");
    }
    const root = document.documentElement;
    delete root.dataset.studio;
    delete root.dataset.device;
    setClosing(true);
  }, [showToast]);

  // Ways in.
  useEffect(() => {
    function fromHash() {
      if (window.location.hash !== "#studio") return;
      history_replace();
      start();
    }
    window.addEventListener(OPEN_EVENT, start);
    window.addEventListener("hashchange", fromHash);
    fromHash();
    return () => {
      window.removeEventListener(OPEN_EVENT, start);
      window.removeEventListener("hashchange", fromHash);
    };
  }, [start]);

  // While open, the page knows it's being edited.
  useEffect(() => {
    if (!open || closing) return;
    const root = document.documentElement;
    root.dataset.studio = "";
    return () => {
      delete root.dataset.studio;
    };
  }, [open, closing]);

  useEffect(() => {
    if (!open || closing) return;
    document.documentElement.dataset.device = device;
  }, [open, closing, device]);

  // Opening: each section lights up once, top to bottom, with its row in the tree.
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    latest.current.layout.order.forEach((key, index) => {
      document
        .querySelector<HTMLElement>(`[data-section="${key}"]`)
        ?.style.setProperty("--scan", String(index));
    });
    root.dataset.intro = "";
    const timer = window.setTimeout(() => delete root.dataset.intro, 1600);
    return () => {
      window.clearTimeout(timer);
      delete root.dataset.intro;
    };
  }, [open]);

  // Selection: click a section on the page, or empty canvas to clear it.
  useEffect(() => {
    if (!open || closing) return;
    function onClick(event: MouseEvent) {
      const target = event.target as Element;
      if (target.closest(".st-chrome, .st-toolbar")) return;
      const section = target.closest("[data-section]");
      if (section) {
        event.preventDefault();
        setSelected(section.getAttribute("data-section") as SectionKey);
      } else if (target.closest(".site")) {
        event.preventDefault();
        setSelected(null);
      }
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [open, closing]);

  // Mirror the selection onto the page and bring it into view.
  useEffect(() => {
    document
      .querySelectorAll("[data-section][data-selected]")
      .forEach((node) => node.removeAttribute("data-selected"));
    if (!selected || !open) return;
    const node = document.querySelector(`[data-section="${selected}"]`);
    node?.setAttribute("data-selected", "");
    node?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selected, open]);

  const nudge = useCallback(
    (key: SectionKey, delta: -1 | 1) => {
      const index = layout.order.indexOf(key);
      commit({ ...layout, order: move(layout.order, key, index + delta) });
    },
    [commit, layout]
  );

  const toggle = useCallback(
    (key: SectionKey) => {
      const hidden = layout.hidden.includes(key)
        ? layout.hidden.filter((item) => item !== key)
        : [...layout.hidden, key];
      commit({ ...layout, hidden });
    },
    [commit, layout]
  );

  // Shortcuts, as in the real editor. None of them animate.
  useEffect(() => {
    if (!open || closing) return;
    function onKeyDown(event: KeyboardEvent) {
      if (isTyping(event.target) || publish.running) return;
      const mod = event.metaKey || event.ctrlKey;
      if (event.key === "Escape") {
        if (publish.phase === "done") publish.dismiss();
        else if (selected) setSelected(null);
        else close();
        return;
      }
      if (mod && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
        return;
      }
      if (!selected) return;
      if (event.altKey && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
        event.preventDefault();
        nudge(selected, event.key === "ArrowUp" ? -1 : 1);
      }
      if (event.key === "Backspace" || event.key === "Delete") {
        event.preventDefault();
        toggle(selected);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, closing, selected, publish, undo, redo, nudge, toggle, close]);

  // "Refresh preview" plays the first-visit entrance again.
  function replay() {
    const root = document.documentElement;
    setReplaying(true);
    delete root.dataset.seen;
    root.querySelectorAll<HTMLElement>("[data-in]").forEach((node) => {
      node.style.animation = "none";
      void node.offsetHeight;
      node.style.animation = "";
    });
    window.setTimeout(() => {
      root.dataset.seen = "";
      setReplaying(false);
    }, 900);
  }

  if (!open && !toast) return null;

  const tabs: { key: Tab; label: string; Icon: typeof LayersIcon }[] = [
    { key: "layers", label: "Layers", Icon: LayersIcon },
    { key: "values", label: "Global Values", Icon: SwatchBook },
    { key: "build", label: "Build on ikas", Icon: Blocks },
  ];

  return createPortal(
    <>
      {open && (
        <div
          className="st-chrome"
          data-closing={closing ? "" : undefined}
          data-locked={publish.running ? "" : undefined}
          onAnimationEnd={(event) => {
            if (closing && event.target === event.currentTarget) finish();
          }}
        >
          <aside className="st-panel" aria-label="Studio">
            <nav className="st-rail" aria-label="Studio tabs">
              <span className="st-logo" aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element -- a 16px SVG mark */}
                <img src="/logo.svg" alt="" width={16} height={16} />
              </span>
              <div className="st-rail-tabs" style={{ "--tab": tabs.findIndex((item) => item.key === tab) } as React.CSSProperties}>
                <span className="st-pill" aria-hidden="true" />
                {tabs.map(({ key, label, Icon }) => (
                  <button
                    key={key}
                    type="button"
                    data-tip={label}
                    data-tip-side="right"
                    aria-label={label}
                    aria-pressed={tab === key}
                    onClick={() => setTab(key)}
                  >
                    <Icon size={16} strokeWidth={1.75} />
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="st-rail-close"
                data-tip="Close Studio · Esc"
                data-tip-side="right"
                aria-label="Close Studio"
                onClick={close}
              >
                <X size={16} strokeWidth={1.75} />
              </button>
            </nav>

            <div className="st-side" key={tab}>
              {tab === "build" ? (
                <BuildOnIkas />
              ) : tab === "layers" ? (
                <Layers
                  layout={layout}
                  outline={outline}
                  selected={selected}
                  onSelect={setSelected}
                  onMove={(key, to) => commit({ ...layout, order: move(layout.order, key, to) })}
                  onToggle={toggle}
                />
              ) : (
                <GlobalValues
                  layout={layout}
                  onFont={(font) => commit({ ...layout, font })}
                  onScheme={(scheme) => commit({ ...layout, scheme })}
                />
              )}
              <p className="st-note">
                A pocket version of ikas Studio. What you publish stays in this browser.
              </p>
              <div className="st-side-publish">
                <PublishButton dirty={dirty} running={publish.running} onClick={publish.start} />
              </div>
            </div>
          </aside>

          <header className="st-bar">
            <div className="st-devices" role="radiogroup" aria-label="Device" style={{ "--tab": device === "desktop" ? 0 : 1 } as React.CSSProperties}>
              <span className="st-pill" aria-hidden="true" />
              <button type="button" role="radio" aria-checked={device === "desktop"} data-tip="Desktop" aria-label="Desktop" onClick={() => setDevice("desktop")}>
                <Monitor size={16} strokeWidth={1.75} />
              </button>
              <button type="button" role="radio" aria-checked={device === "mobile"} data-tip="Mobile · 380" aria-label="Mobile" onClick={() => setDevice("mobile")}>
                <Smartphone size={16} strokeWidth={1.75} />
              </button>
            </div>
            <div className="st-bar-end">
              <PublishButton dirty={dirty} running={publish.running} onClick={publish.start} />
              <PublishCard
                phase={publish.phase}
                onClose={publish.dismiss}
                onBuild={() => {
                  publish.dismiss();
                  setTab("build");
                }}
              />
            </div>
          </header>

          <div className="st-history" role="toolbar" aria-label="History">
            <button type="button" data-tip="Undo ⌘Z" data-tip-side="top" aria-label="Undo" disabled={!history.past.length} onClick={undo}>
              <Undo2 size={16} strokeWidth={1.75} />
            </button>
            <button type="button" data-tip="Redo ⌘⇧Z" data-tip-side="top" aria-label="Redo" disabled={!history.future.length} onClick={redo}>
              <Redo2 size={16} strokeWidth={1.75} />
            </button>
            <span className="st-divider" aria-hidden="true" />
            <button type="button" data-tip="Refresh preview" data-tip-side="top" aria-label="Refresh preview" data-spinning={replaying ? "" : undefined} onClick={replay}>
              <RotateCw size={16} strokeWidth={1.75} />
            </button>
          </div>
        </div>
      )}

      {open && !closing && selected && (
        <SectionToolbar
          section={selected}
          first={layout.order.indexOf(selected) === 0}
          last={layout.order.indexOf(selected) === layout.order.length - 1}
          onUp={() => nudge(selected, -1)}
          onDown={() => nudge(selected, 1)}
          onHide={() => {
            toggle(selected);
            setSelected(null);
          }}
        />
      )}

      {toast && (
        <div className="toast" role="status" data-leaving={toast.leaving ? "" : undefined}>
          {toast.text}
        </div>
      )}
    </>,
    document.body
  );
}

function history_replace() {
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
}
