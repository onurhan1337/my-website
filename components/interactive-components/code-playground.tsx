"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Transition,
} from "framer-motion";
import { highlight } from "sugar-high";
import type { CodePlaygroundProps } from "@/types";

/*
  Code that changes one step at a time.

  Reads like an article code block (same surface, same GitHub colors). Lines
  a step keeps glide to their new place, lines it adds fade in and stay
  marked, lines it drops leave. The step's state sits underneath, the way a
  debugger would show it.
*/

// Lines shifting inside the block: movement, so ease-in-out.
const MOVE: Transition = { duration: 0.35, ease: [0.77, 0, 0.175, 1] };
const ENTER: Transition = { duration: 0.2, ease: [0.23, 1, 0.32, 1] };
const RESIZE: Transition = { duration: 0.25, ease: [0.23, 1, 0.32, 1] };

interface Line {
  key: string;
  html: string;
  fresh: boolean;
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function toLines(code: string, previous: string | null): Line[] {
  const source = code.split("\n");
  const highlighted = highlight(code).split("\n");
  const html = highlighted.length === source.length ? highlighted : source.map(escapeHtml);

  // What the previous step didn't have is what this step is about.
  const before = new Map<string, number>();
  for (const line of previous?.split("\n") ?? []) {
    const text = line.trim();
    if (text) before.set(text, (before.get(text) ?? 0) + 1);
  }

  const seen = new Map<string, number>();
  const lines = source.map((line, i): Line => {
    const text = line.trim();
    const occurrence = seen.get(text) ?? 0;
    seen.set(text, occurrence + 1);

    let fresh = false;
    if (previous !== null && text) {
      const left = before.get(text) ?? 0;
      if (left > 0) before.set(text, left - 1);
      else fresh = true;
    }

    // Keyed by content, so a kept line is the same element in the next step.
    return { key: `${text}\u0000${occurrence}`, html: html[i], fresh };
  });

  // A whole new snippet isn't a change to the last one; don't light it all up.
  const written = source.filter((line) => line.trim()).length;
  const added = lines.filter((line) => line.fresh).length;
  if (added > written * 0.6) return lines.map((line) => ({ ...line, fresh: false }));

  return lines;
}

function inline(value: unknown): string {
  if (value === null || value === undefined) return "nil";
  if (Array.isArray(value)) return `[${value.map(inline).join(", ")}]`;
  if (typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .map(([key, v]) => `${key}: ${inline(v)}`)
      .join(", ");
  }
  return String(value);
}

/** One line per value, or one per item for a list of records. */
function rows(value: unknown): string[] {
  if (!Array.isArray(value)) return [inline(value)];
  if (value.length === 0) return ["none"];
  if (value.every((v) => v === null || typeof v !== "object")) {
    return [value.map(inline).join(", ")];
  }
  return value.map(inline);
}

// Only problems get a color.
function toneOf(text: string): string {
  if (/deadlock/i.test(text)) return "text-negative";
  if (/\b(blocked|waiting)\b/i.test(text)) return "text-attention";
  return "text-ink-2";
}

function StatePane({ state }: { state: Record<string, unknown> }) {
  const entries = Object.entries(state);
  if (entries.length === 0) return null;

  return (
    <div className="flex flex-col gap-2 rounded-lg bg-well px-4 py-3">
      <span className="text-caption text-ink-3">State</span>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 font-mono text-caption">
        {entries.map(([key, value]) => (
          <Fragment key={key}>
            <dt className="text-ink-3">{key}</dt>
            <dd className="flex min-w-0 flex-col">
              {rows(value).map((row, i) => (
                <span key={i} className={`break-words ${toneOf(row)}`}>
                  {row}
                </span>
              ))}
            </dd>
          </Fragment>
        ))}
      </dl>
    </div>
  );
}

export const CodePlayground = ({
  steps,
  language = "go",
}: CodePlaygroundProps) => {
  const [index, setIndex] = useState(0);
  const reduce = useReducedMotion() ?? false;

  const count = steps?.length ?? 0;
  const at = Math.min(index, Math.max(0, count - 1));
  const step = steps?.[at];
  const previous = at > 0 ? steps[at - 1].code : null;

  const lines = useMemo(
    () => (step ? toLines(step.code, previous) : []),
    [step, previous]
  );

  // The card grows and shrinks with the step instead of jumping.
  const body = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | null>(null);
  useEffect(() => {
    const node = body.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setHeight(node.offsetHeight));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  if (!step) {
    return (
      <figure className="figure">
        <div className="figure-body text-ink-2">
          No steps provided to the CodePlayground component.
        </div>
      </figure>
    );
  }

  const isLast = at === count - 1;

  return (
    <figure className="figure" aria-label="Code walkthrough">
      <div className="figure-head flex-wrap">
        <span className="font-mono text-caption text-ink-2">{language}</span>
        {count > 1 && (
          <div className="flex items-center gap-2">
            <div className="figure-segment" role="group" aria-label="Steps">
              {steps.map((s, i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={i === at}
                  aria-label={`Step ${i + 1}${s.title ? `: ${s.title}` : ""}`}
                  onClick={() => setIndex(i)}
                  className="tabular-nums"
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="figure-button min-w-[4.5rem]"
              data-variant="primary"
              onClick={() => setIndex(isLast ? 0 : at + 1)}
            >
              {isLast ? "Restart" : "Next"}
            </button>
          </div>
        )}
      </div>

      <motion.div
        initial={false}
        animate={{ height: height ?? "auto" }}
        transition={reduce ? { duration: 0 } : RESIZE}
        className="overflow-hidden"
      >
        <div ref={body} className="figure-body flex flex-col gap-3">
          <pre
            data-language={language}
            className="overflow-x-auto overflow-y-hidden overscroll-x-contain rounded-lg bg-code font-mono text-[13px] leading-[1.375rem]"
          >
            <code>
              <span className="relative grid w-max min-w-full py-4">
                <AnimatePresence initial={false} mode="popLayout">
                  {lines.map((line) => (
                    <motion.span
                      key={line.key}
                      layout={reduce ? false : "position"}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0, transition: { duration: 0.12 } }}
                      transition={{
                        layout: MOVE,
                        opacity: { ...ENTER, delay: reduce ? 0 : 0.15 },
                      }}
                      className={`block min-h-[1.375rem] px-5 transition-[background-color,box-shadow] duration-200 ${
                        line.fresh
                          ? "bg-info/10 shadow-[inset_2px_0_0_var(--color-info)]"
                          : ""
                      }`}
                      dangerouslySetInnerHTML={{ __html: line.html }}
                    />
                  ))}
                </AnimatePresence>
              </span>
            </code>
          </pre>

          {step.state && (
            <motion.div
              key={at}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={ENTER}
            >
              <StatePane state={step.state} />
            </motion.div>
          )}
        </div>
      </motion.div>

      <div className="figure-foot" aria-live="polite" aria-atomic="true">
        {step.title && <p className="font-medium text-ink">{step.title}</p>}
        <p>{step.explanation}</p>
      </div>
    </figure>
  );
};
