'use client'

import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { highlight } from 'sugar-high';

type TaskMode = 'sequential' | 'concurrent';
type Phase = 'idle' | 'running' | 'done';
type Status = 'waiting' | 'running' | 'done';
type Bezier = [number, number, number, number];

const TASKS = [
  { id: 1, duration: 3000 },
  { id: 2, duration: 2000 },
  { id: 3, duration: 4000 },
];

const MODES: { value: TaskMode; label: string }[] = [
  { value: 'sequential', label: 'Sequential' },
  { value: 'concurrent', label: 'Concurrent' },
];

// Both modes are drawn on the same time scale, so the two runs compare by eye.
const SCALE = TASKS.reduce((sum, task) => sum + task.duration, 0);
const TICKS = [0, 1, 2, 3].map((i) => (SCALE * i) / 3);

const EASE_OUT: Bezier = [0.23, 1, 0.32, 1];
const EASE_IN_OUT: Bezier = [0.77, 0, 0.175, 1];
// Order matters when the bars rearrange, so they leave a beat apart.
const STAGGER = [0, 0.04, 0.1];

const GO = highlight('go', { keywords: new Set(['go']) });
const CALLS = TASKS.map((task) => highlight(`task${task.id}()`));

const percent = (ms: number) => `${(ms / SCALE) * 100}%`;
const seconds = (ms: number) => `${(ms / 1000).toFixed(1)}s`;

function schedule(mode: TaskMode) {
  let cursor = 0;
  return TASKS.map((task) => {
    const start = mode === 'sequential' ? cursor : 0;
    cursor += task.duration;
    return { ...task, start, end: start + task.duration };
  });
}

function list(ids: number[]) {
  if (ids.length === 1) return `task ${ids[0]}`;
  return `tasks ${ids.slice(0, -1).join(', ')} and ${ids[ids.length - 1]}`;
}

function describe(
  mode: TaskMode,
  phase: Phase,
  rows: { id: number; status: Status }[],
  total: number
) {
  if (phase === 'idle') {
    return mode === 'sequential'
      ? 'Each task starts only when the one before it has finished.'
      : 'All three tasks start at the same moment.';
  }
  if (phase === 'done') {
    return mode === 'sequential'
      ? `Finished in ${seconds(total)}, every duration added together.`
      : `Finished in ${seconds(total)}, only as long as the slowest task.`;
  }
  const sentence = (['running', 'waiting', 'done'] as const)
    .map((status) => ({ status, ids: rows.filter((row) => row.status === status).map((row) => row.id) }))
    .filter(({ ids }) => ids.length > 0)
    .map(({ status, ids }) => `${list(ids)} ${status}`)
    .join(', ');
  return `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}.`;
}

export const TaskSimulator = ({ tasks = 'sequential' }: { tasks: TaskMode }) => {
  const reduceMotion = useReducedMotion();
  const [mode, setMode] = useState<TaskMode>(tasks);
  const [phase, setPhase] = useState<Phase>('idle');
  const [elapsed, setElapsed] = useState(0);
  const startedAt = useRef(0);

  const plan = schedule(mode);
  const total = Math.max(...plan.map((task) => task.end));

  useEffect(() => {
    if (phase !== 'running') return;

    let frame = 0;
    const tick = (now: number) => {
      const time = Math.min(Math.max(0, now - startedAt.current), total);
      // With reduced motion the clock advances in whole seconds instead of sweeping.
      setElapsed(reduceMotion ? Math.floor(time / 1000) * 1000 : time);
      if (time >= total) {
        setElapsed(total);
        setPhase('done');
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  }, [phase, total, reduceMotion]);

  const run = () => {
    startedAt.current = performance.now();
    setElapsed(0);
    setPhase('running');
  };

  const reset = () => {
    setElapsed(0);
    setPhase('idle');
  };

  const choose = (next: TaskMode) => {
    if (next === mode) return;
    setMode(next);
    reset();
  };

  const rows = plan.map((task) => {
    const status: Status =
      phase === 'idle' || elapsed < task.start ? 'waiting' : elapsed >= task.end ? 'done' : 'running';
    const progress =
      phase === 'idle' ? 0 : Math.min(1, Math.max(0, (elapsed - task.start) / task.duration));
    return { ...task, status, progress };
  });

  const running = phase === 'running';
  const summary = `${mode === 'sequential' ? 'Sequential' : 'Concurrent'} timeline: ${plan
    .map((task) => `task ${task.id} runs from ${task.start / 1000} to ${task.end / 1000} seconds`)
    .join(', ')}.`;

  return (
    <figure className="figure" aria-label="Sequential and concurrent tasks">
      {/* Inline row-gap: the shell's 1rem gap is too loose when the controls wrap. */}
      <div className="figure-head flex-wrap" style={{ rowGap: 8 }}>
        <span className="figure-title hidden sm:inline">Three tasks</span>
        <div
          className="flex flex-1 flex-wrap items-center justify-between gap-2 sm:flex-none sm:justify-end"
        >
          <div className="figure-segment" role="group" aria-label="How the tasks run">
            {MODES.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={mode === value}
                onClick={() => choose(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="figure-button min-w-14"
            data-variant={running ? undefined : 'primary'}
            onClick={running ? reset : run}
          >
            {running ? 'Reset' : 'Run'}
          </button>
        </div>
      </div>

      <div className="figure-body">
        <div role="img" aria-label={summary} className="flex gap-3">
          {/* The code that starts each task. `go` is always laid out, so the column never shifts. */}
          <div className="flex shrink-0 flex-col gap-2 text-right font-mono text-[13px] leading-6">
            {plan.map((task, i) => (
              <div key={task.id} className="h-6 whitespace-pre">
                <span
                  className="transition-opacity duration-200 ease-[var(--ease-out)]"
                  style={{ opacity: mode === 'concurrent' ? 1 : 0 }}
                  dangerouslySetInnerHTML={{ __html: GO }}
                />{' '}
                <span dangerouslySetInnerHTML={{ __html: CALLS[i] }} />
              </div>
            ))}
          </div>

          <div className="min-w-0 flex-1">
            <div className="relative flex flex-col gap-2">
              {rows.map((task, i) => (
                <div key={task.id} className="relative h-6">
                  <motion.div
                    className="absolute top-2 h-2 overflow-hidden rounded-full bg-rule"
                    style={{ width: percent(task.duration) }}
                    initial={false}
                    animate={{ left: percent(task.start) }}
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { duration: 0.5, ease: EASE_IN_OUT, delay: STAGGER[i] }
                    }
                  >
                    <div
                      className="h-full rounded-full bg-ink"
                      style={{ width: `${task.progress * 100}%` }}
                    />
                  </motion.div>
                </div>
              ))}

              {phase !== 'idle' && (
                <motion.div
                  className="pointer-events-none absolute -inset-y-1 w-px bg-ink-3"
                  style={{ left: percent(elapsed) }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                />
              )}
            </div>

            <div className="relative mt-2 h-5 font-mono text-caption text-ink-3 tabular-nums">
              {TICKS.map((ms, i) => (
                <span
                  key={ms}
                  className={`absolute top-0 ${
                    i === 0 ? '' : i === TICKS.length - 1 ? '-translate-x-full' : '-translate-x-1/2'
                  }`}
                  style={{ left: percent(ms) }}
                >
                  {ms / 1000}s
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="figure-foot flex items-start justify-between gap-4">
        <p aria-live="polite" aria-atomic="true">
          {describe(mode, phase, rows, total)}
        </p>
        <span className={`shrink-0 font-mono tabular-nums ${phase === 'idle' ? 'text-ink-3' : ''}`}>
          {seconds(elapsed)}
        </span>
      </div>
    </figure>
  );
};
