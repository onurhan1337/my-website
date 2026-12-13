"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

type Mode = "streaming" | "batch";
type Phase = "idle" | "running" | "done";
type StageState = "idle" | "busy" | "done";

/*
  Milliseconds until each stage hands something to the next: its first chunk
  when streaming, its whole result in batch. Illustrative numbers, set
  against the post's thresholds (under 200ms feels human, past 500ms robotic).
*/
const STAGES = [
  { name: "Speech", ms: { streaming: 20, batch: 600 } },
  { name: "STT", ms: { streaming: 50, batch: 400 } },
  { name: "LLM", ms: { streaming: 70, batch: 1600 } },
  { name: "TTS", ms: { streaming: 40, batch: 700 } },
  { name: "Output", ms: { streaming: 10, batch: 10 } },
] as const;

const MODES: Array<{ id: Mode; label: string }> = [
  { id: "streaming", label: "Streaming" },
  { id: "batch", label: "Batch" },
];

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const;

/*
  Explanatory motion, so slower than UI. A stage holds in proportion to its
  latency, never so briefly it can't be seen; the hop to the next stage is
  one steady move.
*/
const holdFor = (ms: number) => Math.max(240, ms * 0.6);
const TRAVEL_MS = 280;

const formatMs = (ms: number) => `${ms.toLocaleString("en-US")} ms`;

function verdict(total: number) {
  if (total < 200) return "feels human";
  if (total < 500) return "noticeable, but acceptable";
  return "feels robotic";
}

export function RealtimeAudioFlow() {
  const [mode, setMode] = useState<Mode>("streaming");
  const [phase, setPhase] = useState<Phase>("idle");
  /* Even ticks: stage tick/2 is working. Odd ticks: its output is on the way to the next. */
  const [tick, setTick] = useState(-1);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (phase !== "running") return;

    const timers: number[] = [];
    let at = 0;

    STAGES.forEach((stage, index) => {
      timers.push(window.setTimeout(() => setTick(2 * index), at));
      at += holdFor(stage.ms[mode]);

      if (index < STAGES.length - 1) {
        timers.push(window.setTimeout(() => setTick(2 * index + 1), at));
        at += TRAVEL_MS;
      }
    });

    timers.push(window.setTimeout(() => setPhase("done"), at));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [phase, mode]);

  const play = () => {
    setTick(-1);
    setPhase(phase === "running" ? "idle" : "running");
  };

  const choose = (next: Mode) => {
    if (next === mode) return;
    setMode(next);
    setPhase("idle");
    setTick(-1);
  };

  /*
    Streaming: a stage keeps working after it hands on its first chunk, so
    the whole chain is busy at once. Batch: a stage finishes before the next
    one starts.
  */
  const stateOf = (index: number): StageState => {
    if (phase === "done") return "done";
    if (phase === "idle" || tick < 2 * index) return "idle";
    if (tick === 2 * index || mode === "streaming") return "busy";
    return "done";
  };

  const carried = (index: number) =>
    phase === "done" || (phase === "running" && tick >= 2 * index + 1);

  const total = STAGES.reduce((sum, stage) => sum + stage.ms[mode], 0);

  return (
    <div className="figure">
      <div className="figure-head">
        <span className="figure-title">Realtime audio</span>
        <button
          type="button"
          className="figure-button min-w-[4.5rem] shrink-0"
          data-variant="primary"
          onClick={play}
        >
          {phase === "running" ? "Stop" : phase === "done" ? "Replay" : "Play"}
        </button>
      </div>

      <div className="figure-body flex flex-col items-center gap-8">
        <div
          className="figure-segment"
          role="group"
          aria-label="How each stage hands off"
        >
          {MODES.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={mode === option.id}
              onClick={() => choose(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>

        <ol aria-label="Pipeline" className="grid w-full grid-cols-5">
          {STAGES.map((stage, index) => {
            const state = stateOf(index);
            const isCarried = carried(index);

            return (
              <li
                key={stage.name}
                className="relative flex flex-col items-center text-center"
              >
                {index < STAGES.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute left-[calc(50%+12px)] top-[6px] h-px w-[calc(100%-24px)] bg-rule"
                  >
                    <motion.span
                      className="absolute inset-0 origin-left bg-ink"
                      initial={false}
                      animate={
                        reduceMotion
                          ? { scaleX: 1, opacity: isCarried ? 1 : 0 }
                          : { scaleX: isCarried ? 1 : 0, opacity: 1 }
                      }
                      transition={
                        isCarried
                          ? reduceMotion
                            ? { duration: 0.2, ease: EASE_OUT }
                            : { duration: TRAVEL_MS / 1000, ease: EASE_IN_OUT }
                          : { duration: 0 }
                      }
                    />
                  </span>
                )}

                <span
                  aria-hidden="true"
                  className={cn(
                    "relative size-[13px] rounded-full border transition-[background-color,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
                    state === "idle" && "border-ink-3 bg-paper",
                    state === "busy" && "border-ink bg-paper",
                    state === "done" && "border-ink bg-ink"
                  )}
                >
                  {state === "busy" && !reduceMotion && (
                    <motion.span
                      className="absolute -inset-px rounded-full border border-ink"
                      initial={{ scale: 1, opacity: 0.6 }}
                      animate={{ scale: 2.4, opacity: 0 }}
                      transition={{
                        duration: 1.2,
                        ease: EASE_OUT,
                        repeat: Infinity,
                      }}
                    />
                  )}
                </span>

                <span
                  className={cn(
                    "mt-3 text-caption transition-colors duration-200",
                    state === "idle" ? "text-ink-2" : "text-ink"
                  )}
                >
                  {stage.name}
                </span>
                <span className="whitespace-nowrap text-caption tabular-nums text-ink-2">
                  {formatMs(stage.ms[mode])}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="figure-foot" aria-live="polite">
        {mode === "streaming"
          ? "Every stage passes its first partial result straight on."
          : "Every stage waits for the one before it to finish."}{" "}
        First sound after{" "}
        <span className="tabular-nums text-ink">{formatMs(total)}</span>:{" "}
        {verdict(total)}.
      </div>
    </div>
  );
}
