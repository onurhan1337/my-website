"use client";

import { ArrowRight, Check } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { Icon } from "./icons";

/*
  Publishing, after ikas Studio's: a card under the button walks through the
  steps (a dot, then a ring, then a tick), and morphs in place into the
  result. While it runs, editing is locked. Here it only writes to this
  browser, so the steps say so.
*/

const STEPS = ["Packaging sections", "Saving to this browser", "Updating onurhan.dev"];
const STEP_MS = 520;

export type PublishPhase = { step: number } | "done" | null;

export function usePublish(onCommit: () => void) {
  const [phase, setPhase] = useState<PublishPhase>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);

  function start() {
    timers.current.forEach(window.clearTimeout);
    setPhase({ step: 0 });
    timers.current = [
      window.setTimeout(() => setPhase({ step: 1 }), STEP_MS),
      window.setTimeout(() => setPhase({ step: 2 }), STEP_MS * 2),
      window.setTimeout(() => {
        onCommit();
        setPhase("done");
      }, STEP_MS * 3),
      window.setTimeout(() => setPhase(null), STEP_MS * 3 + 2600),
    ];
  }

  function dismiss() {
    if (phase === "done") {
      timers.current.forEach(window.clearTimeout);
      setPhase(null);
    }
  }

  return { phase, start, dismiss, running: typeof phase === "object" && phase !== null };
}

export function PublishButton({
  dirty,
  running,
  onClick,
}: {
  dirty: boolean;
  running: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="st-primary"
      disabled={!dirty || running}
      data-busy={running ? "" : undefined}
      onClick={onClick}
    >
      {running && <span className="st-spinner" aria-hidden="true" />}
      {running ? "Publishing" : "Publish"}
    </button>
  );
}

/*
  Publish and, beside it, the site as a visitor gets it, in a new tab. The
  two share one width: while publishing there is nothing to open yet, so
  Publish flows out over the whole of it and back.
*/
export function PublishGroup({ dirty, running, onClick }: { dirty: boolean; running: boolean; onClick: () => void }) {
  return (
    <div className="st-publish-group" data-busy={running ? "" : undefined}>
      {!running && (
        <a className="st-tool st-open-site" href="/" target="_blank" rel="noopener" data-tip="Open site" aria-label="Open site in a new tab">
          <Icon name="external" />
        </a>
      )}
      <PublishButton dirty={dirty} running={running} onClick={onClick} />
    </div>
  );
}

function StepIcon({ state }: { state: "waiting" | "running" | "done" }) {
  if (state === "done") {
    return (
      <span className="st-step-icon" data-state="done">
        <Check size={12} strokeWidth={2.5} />
      </span>
    );
  }
  return <span className="st-step-icon" data-state={state} />;
}

export function PublishCard({
  phase,
  onClose,
  onBuild,
}: {
  phase: PublishPhase;
  onClose: () => void;
  onBuild: () => void;
}) {
  const inner = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | null>(null);

  // The card's height flows between the running list and the result.
  const visible = phase !== null;
  useLayoutEffect(() => {
    const node = inner.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setHeight(node.offsetHeight));
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  if (phase === null) return null;
  const done = phase === "done";
  const step = done ? STEPS.length : phase.step;

  return (
    <div
      className="st-publish"
      role="status"
      aria-live="polite"
      style={{ height: height ?? undefined }}
    >
      <div ref={inner} className="st-publish-inner">
        {/* One grid for the whole card: a 32px column for the tile and the step
            icons, one text edge for everything else. */}
        <div className="st-publish-head">
          <span className="st-publish-tile" data-done={done ? "" : undefined} key={done ? "done" : "run"}>
            {done ? (
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <circle className="st-draw-ring" cx="12" cy="12" r="9" pathLength={1} />
                <path className="st-draw-tick" d="m8 12.5 2.8 2.8L16.2 9.6" pathLength={1} />
              </svg>
            ) : (
              <span className="st-spinner" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0" key={done ? "copy-done" : "copy-run"}>
            <p className="st-publish-title st-fade" style={{ "--n": 0 } as React.CSSProperties}>
              {done ? "Layout published" : "Publishing your layout"}
            </p>
            <p className="st-publish-sub st-fade" style={{ "--n": 1 } as React.CSSProperties}>
              {done
                ? "onurhan.dev was just updated, in this browser only. Want the real thing?"
                : "Editing is locked until it finishes."}
            </p>
          </div>
        </div>

        {!done && (
          <ol className="st-steps">
            {STEPS.map((label, index) => (
              <li key={label} data-state={index < step ? "done" : index === step ? "running" : "waiting"}>
                <StepIcon state={index < step ? "done" : index === step ? "running" : "waiting"} />
                {label}
              </li>
            ))}
          </ol>
        )}

        {done && (
          <div className="st-publish-foot st-fade" style={{ "--n": 2 } as React.CSSProperties}>
            <button type="button" className="st-inline-link" onClick={onBuild}>
              Build on ikas
              <ArrowRight size={12} strokeWidth={2} aria-hidden="true" />
            </button>
            <button type="button" className="st-secondary" onClick={onClose}>
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
