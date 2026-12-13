'use client'

import { useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { highlight } from 'sugar-high';

type Goroutine = 'g1' | 'g2';
type Slot = Goroutine | 'count';
type Point = { x: number; y: number };
type Bezier = [number, number, number, number];

interface Frame {
  count: number;
  /** Each goroutine's local copy of count. */
  v: Record<Goroutine, number | null>;
  /** How many of its two lines each goroutine has run. */
  pc: Record<Goroutine, number>;
  /** Who ran a line in this step. */
  active?: Goroutine;
  /** The value this step copies from one place to another. */
  transfer?: { from: Slot; to: Slot; value: number };
  note: string;
}

interface Flight {
  id: number;
  value: number;
  to: Slot;
  from: Point;
  dest: Point;
}

const EXPECTED = 0;

const GOROUTINES: { id: Goroutine; name: string; code: string[] }[] = [
  { id: 'g1', name: 'Goroutine 1', code: ['v := count', 'count = v + 1'].map((line) => highlight(line)) },
  { id: 'g2', name: 'Goroutine 2', code: ['v := count', 'count = v - 1'].map((line) => highlight(line)) },
];

// The interleaving that loses an update: read, read, write, write.
const FRAMES: Frame[] = [
  {
    count: 0,
    v: { g1: null, g2: null },
    pc: { g1: 0, g2: 0 },
    note: 'Two goroutines share count. One adds 1, the other subtracts 1, so it should end at 0.',
  },
  {
    count: 0,
    v: { g1: 0, g2: null },
    pc: { g1: 1, g2: 0 },
    active: 'g1',
    transfer: { from: 'count', to: 'g1', value: 0 },
    note: 'Goroutine 1 reads count into its own v. It gets 0.',
  },
  {
    count: 0,
    v: { g1: 0, g2: 0 },
    pc: { g1: 1, g2: 1 },
    active: 'g2',
    transfer: { from: 'count', to: 'g2', value: 0 },
    note: 'Goroutine 2 reads count before Goroutine 1 has written back. It gets 0 too.',
  },
  {
    count: 1,
    v: { g1: 0, g2: 0 },
    pc: { g1: 2, g2: 1 },
    active: 'g1',
    transfer: { from: 'g1', to: 'count', value: 1 },
    note: 'Goroutine 1 writes 0 + 1. count is now 1, so the 0 Goroutine 2 is holding is stale.',
  },
  {
    count: -1,
    v: { g1: 0, g2: 0 },
    pc: { g1: 2, g2: 2 },
    active: 'g2',
    transfer: { from: 'g2', to: 'count', value: -1 },
    note: 'Goroutine 2 writes 0 − 1 over the 1. count ends at −1 instead of 0: one update was lost.',
  },
];

const LAST = FRAMES.length - 1;

const EASE_OUT: Bezier = [0.23, 1, 0.32, 1];
const EASE_IN_OUT: Bezier = [0.77, 0, 0.175, 1];

// Values get a typographic minus; the code keeps its ASCII one.
const format = (n: number | null) => (n === null ? '–' : n < 0 ? `−${-n}` : String(n));

const CHIP =
  'inline-flex h-6 min-w-8 items-center justify-center rounded-[6px] bg-paper px-1.5 font-mono text-[13px] tabular-nums shadow-[inset_0_0_0_1px_var(--color-rule)]';

function center(el: Element, origin: DOMRect): Point {
  const r = el.getBoundingClientRect();
  return { x: r.left - origin.left + r.width / 2, y: r.top - origin.top + r.height / 2 };
}

const Lane = ({
  goroutine,
  frame,
  value,
  stale,
  overwrite,
  chipRef,
}: {
  goroutine: (typeof GOROUTINES)[number];
  frame: Frame;
  value: number | null;
  stale: boolean;
  overwrite: boolean;
  chipRef: (el: HTMLSpanElement | null) => void;
}) => (
  <div className="flex min-w-0 flex-col gap-2">
    <div className="flex h-6 items-center justify-between gap-2">
      <span className="truncate text-caption text-ink-2">{goroutine.name}</span>
      <span className="flex shrink-0 items-center gap-2">
        <span
          aria-hidden={!stale}
          className={`text-caption text-attention transition-opacity duration-200 ease-[var(--ease-out)] ${
            stale ? 'opacity-100' : 'opacity-0'
          }`}
        >
          stale
        </span>
        <span className="font-mono text-[13px] text-ink-3">v</span>
        <span
          ref={chipRef}
          className={`${CHIP} transition-colors duration-200 ${
            stale ? 'text-attention' : value === null ? 'text-ink-3' : 'text-ink'
          }`}
        >
          {format(value)}
        </span>
      </span>
    </div>

    <div className="overflow-x-auto rounded-lg bg-code py-2 font-mono text-[13px] leading-[1.375rem]">
      {goroutine.code.map((html, i) => {
        const ran = i < frame.pc[goroutine.id];
        const current = frame.active === goroutine.id && i === frame.pc[goroutine.id] - 1;
        return (
          <div
            key={i}
            className={`whitespace-pre px-3 transition-[opacity,background-color] duration-200 ${
              ran ? 'opacity-100' : 'opacity-40'
            } ${current ? (overwrite ? 'bg-negative/10' : 'bg-ink/5') : ''}`}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      })}
    </div>
  </div>
);

export const RaceConditionVisualizer = () => {
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState(0);
  const [flight, setFlight] = useState<Flight | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const slots = useRef<Partial<Record<Slot, HTMLElement | null>>>({});
  const flights = useRef(0);

  const frame = FRAMES[step];

  // While a value is in the air, the place it's heading still shows what it held before.
  const shown = (slot: Slot) => {
    const source = flight?.to === slot ? FRAMES[step - 1] : frame;
    return slot === 'count' ? source.count : source.v[slot];
  };
  const count = shown('count') as number;
  const lost = step === LAST && flight?.to !== 'count';
  // A copy is stale once it no longer matches shared memory, until it has been written back.
  const isStale = (g: Goroutine) => {
    const v = shown(g);
    const writing = frame.active === g && flight?.to === 'count';
    return (frame.pc[g] === 1 || writing) && v !== null && v !== count;
  };

  const goTo = (next: number) => {
    const { transfer } = FRAMES[next];
    let nextFlight: Flight | null = null;

    // Only stepping forward sends a value across; going back just restores the frame.
    if (next === step + 1 && transfer && !reduceMotion) {
      const origin = bodyRef.current?.getBoundingClientRect();
      const from = slots.current[transfer.from];
      const to = slots.current[transfer.to];
      if (origin && from && to) {
        nextFlight = {
          id: ++flights.current,
          value: transfer.value,
          to: transfer.to,
          from: center(from, origin),
          dest: center(to, origin),
        };
      }
    }

    // Back is about to disable itself at the start; keep keyboard focus in the figure.
    if (next === 0 && document.activeElement === backRef.current) {
      primaryRef.current?.focus();
    }

    setFlight(nextFlight);
    setStep(next);
  };

  return (
    <figure className="figure" aria-label="Race condition between two goroutines">
      <div className="figure-head">
        <span className="figure-title">Race condition</span>
        <div className="flex items-center gap-2">
          <button
            ref={backRef}
            type="button"
            className="figure-button"
            onClick={() => goTo(step - 1)}
            disabled={step === 0}
          >
            Back
          </button>
          <button
            ref={primaryRef}
            type="button"
            className="figure-button min-w-14"
            data-variant="primary"
            onClick={() => goTo(step === LAST ? 0 : step + 1)}
          >
            {step === 0 ? 'Start' : step === LAST ? 'Reset' : 'Next'}
          </button>
        </div>
      </div>

      <div ref={bodyRef} className="figure-body relative">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center sm:gap-6">
          <Lane
            goroutine={GOROUTINES[0]}
            frame={frame}
            value={shown('g1')}
            stale={isStale('g1')}
            overwrite={false}
            chipRef={(el) => {
              slots.current.g1 = el;
            }}
          />

          <div className="flex flex-col items-center gap-1">
            <span className="font-mono text-caption text-ink-2">count</span>
            <span
              ref={(el) => {
                slots.current.count = el;
              }}
              className={`relative inline-flex h-9 min-w-14 items-center justify-center overflow-hidden rounded-lg px-3 font-mono text-body font-medium tabular-nums transition-colors duration-200 ${
                lost ? 'bg-negative/10 text-negative' : 'bg-well text-ink'
              }`}
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={count}
                  initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{
                    opacity: 0,
                    y: reduceMotion ? 0 : -8,
                    transition: { duration: 0.15, ease: EASE_OUT },
                  }}
                  transition={{ duration: 0.22, ease: EASE_OUT }}
                >
                  {format(count)}
                </motion.span>
              </AnimatePresence>
            </span>
            <span
              aria-hidden={!lost}
              className={`text-caption text-ink-2 transition-opacity duration-200 ease-[var(--ease-out)] ${
                lost ? 'opacity-100' : 'opacity-0'
              }`}
            >
              expected {EXPECTED}
            </span>
          </div>

          <Lane
            goroutine={GOROUTINES[1]}
            frame={frame}
            value={shown('g2')}
            stale={isStale('g2')}
            overwrite={step === LAST}
            chipRef={(el) => {
              slots.current.g2 = el;
            }}
          />
        </div>

        {/* A copy of the value travels between shared memory and a goroutine. */}
        <AnimatePresence>
          {flight && (
            <motion.span
              key={flight.id}
              aria-hidden
              className={`${CHIP} pointer-events-none absolute left-0 top-0 z-10 -translate-x-1/2 -translate-y-1/2 text-ink`}
              initial={{ x: flight.from.x, y: flight.from.y, opacity: 0 }}
              animate={{ x: flight.dest.x, y: flight.dest.y, opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.1, ease: EASE_OUT } }}
              transition={{
                default: { duration: 0.55, ease: EASE_IN_OUT },
                opacity: { duration: 0.12, ease: EASE_OUT },
              }}
              onAnimationComplete={() =>
                setFlight((current) => (current?.id === flight.id ? null : current))
              }
            >
              {format(flight.value)}
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <div className="figure-foot flex items-start justify-between gap-4">
        <p aria-live="polite" aria-atomic="true">
          {frame.note}
        </p>
        {step > 0 && (
          <span className="shrink-0 font-mono tabular-nums text-ink-3">
            {step}/{LAST}
          </span>
        )}
      </div>
    </figure>
  );
};
