"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { AddSection } from "./add-section";
import { BuildOnIkas } from "./build";
import { ContextRow } from "./context-row";
import { GlobalSettings } from "./global-settings";
import { Icon } from "./icons";
import { Layers } from "./layers";
import {
  apply,
  DEFAULT_LAYOUT,
  move,
  OPEN_EVENT,
  readPublished,
  same,
  writePublished,
  type Layout,
  type SectionKey,
} from "./model";
import { Navigation, type Place } from "./navigation";
import { PublishButton, PublishCard, PublishGroup, usePublish } from "./publish";
import { SectionToolbar } from "./section-toolbar";
import { Segment } from "./segment";
import { Tips } from "./tips";
import { PHONE, PHONE_LAYOUT, usePreviewWidth, WidthBox } from "./width";

/*
  Studio
  ──────
  ikas Studio is the editor merchants use to shape their stores. This is a
  pocket version of it, pointed at my own home page and built from how the
  real one works, as redesigned in December 2026: one panel, with the page
  on top, the sections and the ones to add in the middle, and the editor's
  other places by name at the foot. On the canvas an orange outline and a
  small toolbar on the selected section; in the bar the preview's width and
  Publish, the only raised control; undo and redo below. P leaves only the
  page.

  Ways in: the Studio line under ikas, typing "ikas" anywhere, or /#studio.
*/

type Tab = "sections" | "add" | Place;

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
  const [tab, setTab] = useState<Tab>("sections");
  // null: as wide as the page is on its own.
  const [width, setWidth] = useState<number | null>(null);
  const [published, setPublished] = useState<Layout>(DEFAULT_LAYOUT);
  const [history, setHistory] = useState<History>({ past: [], present: DEFAULT_LAYOUT, future: [] });
  const [selected, setSelected] = useState<SectionKey | null>(null);
  const [replaying, setReplaying] = useState(false);
  // Preview: the page alone, without the panel and the outlines.
  const [previewing, setPreviewing] = useState(false);
  // Add section, opened from a section on the canvas: what it adds goes after that one.
  const [addAfter, setAddAfter] = useState<SectionKey | null>(null);
  const { toast, show: showToast } = useToast();

  const measured = usePreviewWidth(open);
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
    setTab("sections");
    setWidth(null);
    setPreviewing(false);
    setAddAfter(null);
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
    root.style.removeProperty("--st-width");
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
    const { style } = document.documentElement;
    if (width === null) style.removeProperty("--st-width");
    else style.setProperty("--st-width", `${width}px`);
  }, [open, closing, width]);

  useEffect(() => {
    if (!open || closing) return;
    document.documentElement.toggleAttribute("data-preview", previewing);
    return () => document.documentElement.removeAttribute("data-preview");
  }, [open, closing, previewing]);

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
      if (target.closest(".st-chrome, .st-toolbar, .st-add-after")) return;
      const section = target.closest("[data-section]");
      if (previewing) {
        // Only looked at: a click neither selects nor leaves with the draft.
        if (target.closest(".site")) event.preventDefault();
      } else if (section) {
        event.preventDefault();
        setSelected(section.getAttribute("data-section") as SectionKey);
      } else if (target.closest(".site")) {
        event.preventDefault();
        setSelected(null);
      }
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [open, closing, previewing]);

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
      // P, as in the real editor. There's no bar to come back from on a narrow screen.
      if (event.key.toLowerCase() === "p" && !mod && !event.altKey && !event.repeat) {
        if (window.matchMedia("(min-width: 960px)").matches) setPreviewing(!previewing);
        return;
      }
      if (event.key === "Escape") {
        if (previewing) setPreviewing(false);
        else if (publish.phase === "done") publish.dismiss();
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
      if (!selected || previewing) return;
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
  }, [open, closing, selected, publish, undo, redo, nudge, toggle, close, previewing]);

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
          <aside className="st-panel" aria-label="Studio" inert={previewing}>
            <ContextRow pristine={same(layout, DEFAULT_LAYOUT)} onReset={() => commit(DEFAULT_LAYOUT)} onClose={close}>
              <div className="st-context-publish">
                <PublishButton dirty={dirty} running={publish.running} onClick={publish.start} />
              </div>
            </ContextRow>

            <div className="st-tabs">
              <Segment
                label="Sections"
                options={[
                  { key: "sections", label: "Sections" },
                  { key: "add", label: "Add section", icon: "plusSquare" },
                ]}
                value={tab === "sections" || tab === "add" ? tab : null}
                onChange={(next) => {
                  setAddAfter(null);
                  setTab(next);
                }}
              />
            </div>

            <div className="st-side" key={tab}>
              {tab === "sections" && (
                <>
                  <Layers
                    layout={layout}
                    outline={outline}
                    selected={selected}
                    onSelect={setSelected}
                    onMove={(key, to) => commit({ ...layout, order: move(layout.order, key, to) })}
                    onToggle={toggle}
                  />
                  <p className="st-note">A pocket version of ikas Studio. What you publish stays in this browser.</p>
                </>
              )}
              {tab === "add" && (
                <AddSection
                  layout={layout}
                  after={addAfter}
                  onAdd={(key) => {
                    const at = addAfter ? layout.order.filter((item) => item !== key).indexOf(addAfter) + 1 : -1;
                    commit({
                      ...layout,
                      order: at > 0 ? move(layout.order, key, at) : layout.order,
                      hidden: layout.hidden.filter((item) => item !== key),
                    });
                    setAddAfter(null);
                    setSelected(key);
                    setTab("sections");
                  }}
                />
              )}
              {tab === "values" && (
                <GlobalSettings
                  layout={layout}
                  onFont={(font) => commit({ ...layout, font })}
                  onScheme={(scheme) => commit({ ...layout, scheme })}
                />
              )}
              {tab === "build" && <BuildOnIkas />}
            </div>

            <Navigation current={tab} onOpen={setTab} />
          </aside>

          <header className="st-bar">
            {previewing && (
              <button type="button" className="st-back" onClick={() => setPreviewing(false)}>
                <Icon name="arrowLeft" />
                Back
              </button>
            )}
            <div className="st-device">
              <Segment
                label="Device"
                options={[
                  { key: "desktop", label: "Desktop", icon: "monitor" },
                  { key: "mobile", label: "Mobile", icon: "phone", tip: `Mobile · ${PHONE}` },
                ]}
                value={width !== null && width < PHONE_LAYOUT ? "mobile" : "desktop"}
                onChange={(device) => setWidth(device === "mobile" ? PHONE : null)}
                compact
                radio
              />
              <WidthBox width={measured} onChange={setWidth} />
              {!previewing && (
                <button type="button" className="st-tool st-play" data-tip="Preview · P" aria-label="Preview" onClick={() => setPreviewing(true)}>
                  <Icon name="play" />
                </button>
              )}
            </div>
            <div className="st-bar-end" hidden={previewing}>
              <PublishGroup dirty={dirty} running={publish.running} onClick={publish.start} />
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

          <div className="st-history" role="toolbar" aria-label="History" inert={previewing}>
            <button type="button" data-tip="Undo ⌘Z" data-tip-side="top" aria-label="Undo" disabled={!history.past.length} onClick={undo}>
              <Icon name="undo" size={18} />
            </button>
            <button type="button" data-tip="Redo ⌘⇧Z" data-tip-side="top" aria-label="Redo" disabled={!history.future.length} onClick={redo}>
              <Icon name="redo" size={18} />
            </button>
            <span className="st-divider" aria-hidden="true" />
            <button type="button" data-tip="Refresh preview" data-tip-side="top" aria-label="Refresh preview" data-spinning={replaying ? "" : undefined} onClick={replay}>
              <Icon name="refresh" size={18} />
            </button>
          </div>
        </div>
      )}

      {open && !closing && !previewing && selected && (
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
          onAdd={
            layout.hidden.length
              ? () => {
                  setAddAfter(selected);
                  setTab("add");
                }
              : undefined
          }
        />
      )}

      {open && !closing && <Tips />}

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
