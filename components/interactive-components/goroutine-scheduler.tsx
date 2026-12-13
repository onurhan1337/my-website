"use client";

import { useEffect, useId, useMemo, useState } from "react";
import {
  LayoutGroup,
  motion,
  useReducedMotion,
  type Transition,
} from "framer-motion";

/*
  Go's scheduler, one decision at a time.

  Goroutines (G) start in the global run queue. Each processor (P) owns a
  local run queue and runs on its own OS thread (M). An idle P takes a batch
  from the global queue; when that is empty too, it steals half of another
  P's queue. The timeline is computed up front, so playback is just an index.
*/

// A goroutine travelling between queues is movement across the figure.
const TRAVEL: Transition = { duration: 0.5, ease: [0.77, 0, 0.175, 1] };
const FADE: Transition = { duration: 0.2, ease: [0.23, 1, 0.32, 1] };

type Kind = "start" | "fill" | "run" | "done";

interface Frame {
  kind: Kind;
  text: string;
  global: number[];
  queues: number[][];
  running: (number | null)[];
  done: number[];
}

const g = (id: number) => `G${id}`;

function list(items: string[]): string {
  if (items.length < 2) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function buildTimeline(tasks: number, workers: number): Frame[] {
  let global = Array.from({ length: tasks }, (_, i) => i + 1);
  const queues: number[][] = Array.from({ length: workers }, () => []);
  const running: (number | null)[] = Array(workers).fill(null);
  const done: number[] = [];
  const frames: Frame[] = [];

  const push = (kind: Kind, text: string) =>
    frames.push({
      kind,
      text,
      global: [...global],
      queues: queues.map((q) => [...q]),
      running: [...running],
      done: [...done],
    });

  push(
    "start",
    `${tasks === 1 ? "1 goroutine (G) waits" : `${tasks} goroutines (G) wait`} in the global run queue. Each processor (P) runs goroutines on its own OS thread (M).`
  );

  let firstFill = true;
  let firstRun = true;
  let explainedLocal = false;

  for (let guard = 0; done.length < tasks && guard < 64; guard++) {
    // Idle processors look for work: the global queue first, then a neighbour.
    const notes: string[] = [];
    const grabbed = new Set<number>();

    for (let p = 0; p < workers; p++) {
      if (queues[p].length > 0) continue;

      if (global.length > 0) {
        const n = Math.min(Math.floor(global.length / workers) + 1, global.length);
        queues[p] = global.slice(0, n);
        global = global.slice(n);
        grabbed.add(p);
        notes.push(`P${p + 1} takes ${list(queues[p].map(g))} from the global queue.`);
        continue;
      }

      // Steal half, from the front, of the longest queue that has a spare.
      let victim = -1;
      for (let v = 0; v < workers; v++) {
        if (v === p || grabbed.has(v) || queues[v].length < 2) continue;
        if (victim < 0 || queues[v].length > queues[victim].length) victim = v;
      }
      if (victim < 0) continue;

      const from = queues[victim];
      const n = from.length - Math.floor(from.length / 2);
      queues[p] = from.slice(0, n);
      queues[victim] = from.slice(n);
      notes.push(
        `P${p + 1} is out of work and the global queue is empty, so it steals ${list(
          queues[p].map(g)
        )} from P${victim + 1}.`
      );
    }

    if (notes.length > 0) {
      push(
        "fill",
        firstFill && grabbed.size === workers && workers > 1
          ? "Each P takes a batch from the global queue into its own local run queue."
          : notes.join(" ")
      );
      firstFill = false;
    }

    const started: string[] = [];
    for (let p = 0; p < workers; p++) {
      const [next, ...rest] = queues[p];
      if (next === undefined) continue;
      running[p] = next;
      queues[p] = rest;
      started.push(`P${p + 1} runs ${g(next)}`);
    }
    if (started.length === 0) break;

    push(
      "run",
      firstRun && workers > 1 && started.length === workers
        ? "Every P runs the goroutine at the front of its queue, in parallel on separate threads."
        : `${list(started)}.`
    );
    firstRun = false;

    const finished = running.filter((id): id is number => id !== null);
    done.push(...finished);
    running.fill(null);

    // Worth saying once, and only when no P is about to go looking elsewhere.
    let tail = "";
    if (done.length === tasks) {
      tail =
        tasks > workers
          ? ` All ${tasks} goroutines ran on just ${workers} thread${workers === 1 ? "" : "s"}.`
          : " All done.";
    } else if (!explainedLocal && queues.every((q) => q.length > 0)) {
      tail = " Each P takes its next goroutine from its own queue, without locking a shared one.";
      explainedLocal = true;
    }
    push("done", `${list(finished.map(g))} ${finished.length === 1 ? "finishes" : "finish"}.${tail}`);
  }

  return frames;
}

// Long enough to read the caption that came with the step.
const holdFor = (frame: Frame) => 900 + frame.text.length * 22;

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Math.round(Number.isFinite(n) ? n : min)));

type ChipState = "queued" | "running" | "done";

const CHIP_STYLE: Record<ChipState, string> = {
  queued: "bg-paper text-ink inset-ring inset-ring-rule",
  running: "bg-ink text-paper",
  done: "bg-paper text-ink-3 inset-ring inset-ring-rule",
};

function Chip({
  id,
  state,
  scope,
  reduce,
}: {
  id: number;
  state: ChipState;
  scope: string;
  reduce: boolean;
}) {
  return (
    <motion.span
      layoutId={reduce ? undefined : `${scope}-g${id}`}
      initial={reduce ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      transition={{ layout: TRAVEL, opacity: FADE }}
      className={`flex size-7 shrink-0 items-center justify-center rounded-md font-mono text-caption ${CHIP_STYLE[state]}`}
    >
      {g(id)}
    </motion.span>
  );
}

function Lane({
  label,
  ids,
  state,
  scope,
  reduce,
}: {
  label: string;
  ids: number[];
  state: ChipState;
  scope: string;
  reduce: boolean;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex min-h-10 min-w-0 flex-wrap items-center gap-1.5 rounded-lg bg-well p-1.5"
    >
      {ids.map((id) => (
        <Chip key={id} id={id} state={state} scope={scope} reduce={reduce} />
      ))}
    </div>
  );
}

// Processor · running slot · local queue. Fits four queued goroutines at 320px.
const ROW = "grid grid-cols-[1.5rem_3.5rem_minmax(0,1fr)] items-center gap-x-2";

export const GoroutineScheduler = ({
  tasks = 4,
  workers = 2,
}: {
  tasks?: number;
  workers?: number;
}) => {
  const taskCount = clamp(tasks, 1, 8);
  const workerCount = clamp(workers, 1, 4);
  const frames = useMemo(
    () => buildTimeline(taskCount, workerCount),
    [taskCount, workerCount]
  );
  const last = frames.length - 1;

  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reduce = useReducedMotion() ?? false;
  const scope = useId();

  const at = Math.min(index, last);
  const frame = frames[at];

  useEffect(() => {
    if (!playing || at >= last) return;
    const timer = window.setTimeout(
      () => {
        setIndex(at + 1);
        if (at + 1 >= last) setPlaying(false);
      },
      // From a replay, let everything settle back into the global queue first.
      at === 0 ? 700 : holdFor(frames[at])
    );
    return () => window.clearTimeout(timer);
  }, [playing, at, last, frames]);

  const toggle = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (at >= last) setIndex(0);
    else if (at === 0) setIndex(1);
    setPlaying(true);
  };

  const reset = () => {
    setPlaying(false);
    setIndex(0);
  };

  const label = playing ? "Pause" : at >= last ? "Replay" : "Run";

  return (
    <LayoutGroup id={scope}>
      <figure className="figure" aria-labelledby={`${scope}-title`}>
        <div className="figure-head flex-wrap">
          <span id={`${scope}-title`} className="figure-title">
            Go scheduler
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="figure-button"
              onClick={reset}
              disabled={at === 0}
            >
              Reset
            </button>
            <button
              type="button"
              className="figure-button min-w-16"
              data-variant="primary"
              onClick={toggle}
            >
              {label}
            </button>
          </div>
        </div>

        <div className="figure-body flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <span aria-hidden="true" className="text-caption text-ink-2">
              Global run queue
            </span>
            <Lane
              label="Global run queue"
              ids={frame.global}
              state="queued"
              scope={scope}
              reduce={reduce}
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className={`${ROW} text-caption text-ink-2`} aria-hidden="true">
              <span />
              <span>Running</span>
              <span>Local queue</span>
            </div>
            {frame.queues.map((queue, p) => {
              const current = frame.running[p];
              return (
                <div key={p} className={ROW}>
                  <span className="flex flex-col">
                    <span className="text-small font-medium text-ink">P{p + 1}</span>
                    <span className="font-mono text-caption text-ink-3">M{p + 1}</span>
                  </span>
                  <div
                    role="group"
                    aria-label={`P${p + 1} running`}
                    className="flex size-10 items-center justify-center rounded-lg bg-well"
                  >
                    {current !== null && (
                      <Chip
                        key={current}
                        id={current}
                        state="running"
                        scope={scope}
                        reduce={reduce}
                      />
                    )}
                  </div>
                  <Lane
                    label={`P${p + 1} local run queue`}
                    ids={queue}
                    state="queued"
                    scope={scope}
                    reduce={reduce}
                  />
                </div>
              );
            })}
          </div>

          <div className="flex flex-col gap-2">
            <span aria-hidden="true" className="text-caption text-ink-2">
              Done
            </span>
            <Lane
              label="Finished goroutines"
              ids={frame.done}
              state="done"
              scope={scope}
              reduce={reduce}
            />
          </div>
        </div>

        <div className="figure-foot flex items-start justify-between gap-4">
          <p aria-live="polite">{frame.text}</p>
          <span className="shrink-0 tabular-nums text-ink-3">
            {at + 1}/{frames.length}
          </span>
        </div>
      </figure>
    </LayoutGroup>
  );
};
