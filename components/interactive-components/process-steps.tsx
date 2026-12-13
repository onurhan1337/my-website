"use client";

import {
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { highlight } from "sugar-high";
import { cn } from "@/lib/utils";

export interface ProcessStep {
  label: string;
  title: string;
  description: string;
  code?: string;
  meta?: Array<{ label: string; value: string }>;
}

export interface ProcessStepsProps {
  title?: string;
  steps: ProcessStep[];
}

/*
  Shell reads better unhighlighted, as in the site's own code blocks: a JS
  tokenizer turns the "//" in every URL into a comment. Comment lines still
  step back.
*/
const SHELL =
  /^\s*(\$\s+)?(curl|bunx?|npm|npx|pnpm|yarn|git|wrangler|openssl|docker|cd|export)\b/;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function highlightShell(code: string): string {
  return code
    .split("\n")
    .map((line) =>
      /^\s*#/.test(line)
        ? `<span class="sh__token--comment">${escapeHtml(line)}</span>`
        : escapeHtml(line)
    )
    .join("\n");
}

/**
 * Code inside a figure: GitHub colors on the code surface, and its own
 * horizontal scroll so a long line never widens the page. The padding sits
 * on a wrapper because prose resets it on <pre> inside figures.
 */
export function CodePane({ code }: { code: string }) {
  const html = useMemo(
    () => (SHELL.test(code) ? highlightShell(code) : highlight(code)),
    [code]
  );

  return (
    <div className="overflow-x-auto overscroll-x-contain rounded-lg bg-code">
      <div className="w-max min-w-full px-4 py-3">
        <pre className="font-mono text-[13px] leading-[1.375rem] text-ink">
          <code dangerouslySetInnerHTML={{ __html: html }} />
        </pre>
      </div>
    </div>
  );
}

const STEP_ROW =
  "flex items-baseline gap-3 rounded-md px-2 py-[5px] text-left transition-[color,background-color,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]";

const LIST_WIDTH = {
  narrow: "sm:grid-cols-[9rem_minmax(0,1fr)]",
  wide: "sm:grid-cols-[11rem_minmax(0,1fr)]",
} as const;

interface StepsFigureProps {
  title: string;
  labels: string[];
  panels: ReactNode[];
  /** Back and Next in the head, and the position in the foot. */
  stepper?: boolean;
  listWidth?: keyof typeof LIST_WIDTH;
}

/**
 * A quiet list of steps beside (or, when narrow, above) the step it shows.
 * Readers click through these many times, so the detail swaps at once and
 * only fades in over 120ms. Every panel is laid out in the same cell, so the
 * figure keeps the height of its tallest step and the page never jumps.
 */
export function StepsFigure({
  title,
  labels,
  panels,
  stepper = false,
  listWidth = "narrow",
}: StepsFigureProps) {
  const [active, setActive] = useState(0);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const id = useId();
  const count = labels.length;
  const current = Math.min(active, count - 1);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const targets: Record<string, number> = {
      ArrowDown: current + 1,
      ArrowRight: current + 1,
      ArrowUp: current - 1,
      ArrowLeft: current - 1,
      Home: 0,
      End: count - 1,
    };
    const target = targets[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const next = (target + count) % count;
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <div className="figure">
      <div className="figure-head">
        <span className="figure-title">{title}</span>
        {stepper && (
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              className="figure-button"
              onClick={() => setActive(current - 1)}
              disabled={current === 0}
            >
              Back
            </button>
            <button
              type="button"
              className="figure-button"
              onClick={() => setActive(current + 1)}
              disabled={current === count - 1}
            >
              Next
            </button>
          </div>
        )}
      </div>

      <div
        className={cn(
          "figure-body grid grid-cols-[minmax(0,1fr)] gap-5 sm:gap-6",
          LIST_WIDTH[listWidth]
        )}
      >
        <div
          role="tablist"
          aria-label={title}
          aria-orientation="vertical"
          className="-mx-2 flex flex-col gap-0.5 self-start"
        >
          {labels.map((label, index) => {
            const selected = index === current;
            return (
              <button
                key={index}
                ref={(element) => {
                  tabs.current[index] = element;
                }}
                type="button"
                role="tab"
                id={`${id}-tab-${index}`}
                aria-selected={selected}
                aria-controls={`${id}-panel-${index}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActive(index)}
                onKeyDown={onKeyDown}
                className={cn(
                  STEP_ROW,
                  selected ? "bg-well text-ink" : "text-ink-2 hover:text-ink"
                )}
              >
                <span className="w-4 shrink-0 text-caption tabular-nums text-ink-3">
                  {index + 1}
                </span>
                <span className="min-w-0">{label}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)]">
          {panels.map((panel, index) => {
            const selected = index === current;
            return (
              <div
                key={index}
                role="tabpanel"
                id={`${id}-panel-${index}`}
                aria-labelledby={`${id}-tab-${index}`}
                tabIndex={selected ? 0 : -1}
                className={cn(
                  "col-start-1 row-start-1 flex min-w-0 flex-col gap-4 transition-opacity duration-[120ms] ease-[cubic-bezier(0.23,1,0.32,1)]",
                  selected ? "opacity-100" : "invisible opacity-0"
                )}
              >
                {panel}
              </div>
            );
          })}
        </div>
      </div>

      {stepper && (
        <div className="figure-foot tabular-nums" aria-live="polite">
          Step {current + 1} of {count}
        </div>
      )}
    </div>
  );
}

function Meta({ items }: { items: NonNullable<ProcessStep["meta"]> }) {
  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-caption">
      {items.map((item) => (
        <div key={`${item.label}-${item.value}`} className="contents">
          <dt className="text-ink-2">{item.label}</dt>
          <dd className="font-mono text-ink [overflow-wrap:anywhere]">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function ProcessSteps({ title, steps }: ProcessStepsProps) {
  if (!steps?.length) return null;

  return (
    <StepsFigure
      title={title ?? "How the request flows"}
      labels={steps.map((step) => step.label)}
      panels={steps.map((step) => (
        <>
          <div className="flex flex-col gap-1">
            <p className="font-medium text-ink">{step.title}</p>
            <p className="text-ink-2">{step.description}</p>
          </div>
          {step.meta?.length ? <Meta items={step.meta} /> : null}
          {step.code ? <CodePane code={step.code} /> : null}
        </>
      ))}
    />
  );
}
