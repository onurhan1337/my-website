"use client";

import React, { useId, useState } from "react";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
  type Transition,
} from "framer-motion";

/*
  A buffered channel, the way the runtime treats it.

  A send lands in the buffer while there's room. When the buffer is full the
  sender blocks, holding its value, until a receive frees a slot; then that
  value goes straight in. A receive on an empty buffer blocks until the next
  send, which hands its value over directly.
*/

// A value travelling down the channel is movement across the figure.
const TRAVEL: Transition = { duration: 0.5, ease: [0.77, 0, 0.175, 1] };
const ENTER: Transition = { duration: 0.2, ease: [0.23, 1, 0.32, 1] };
const EXIT: Transition = { duration: 0.15, ease: [0.23, 1, 0.32, 1] };

type Tone = "neutral" | "blocked" | "delivered";

interface Channel {
  /** The value the sender holds next. */
  next: number;
  senderBlocked: boolean;
  /** Oldest first. */
  buffer: number[];
  received: number | null;
  receiverBlocked: boolean;
  note: string;
  tone: Tone;
}

const initial = (cap: number): Channel => ({
  next: 1,
  senderBlocked: false,
  buffer: [],
  received: null,
  receiverBlocked: false,
  note:
    cap === 0
      ? "No buffer: every send waits for a receiver."
      : `The buffer holds ${cap === 1 ? "one value" : `${cap} values`}. Sends finish without a receiver until it fills up.`,
  tone: "neutral",
});

function send(c: Channel, cap: number): Channel {
  if (c.senderBlocked) return c;
  const value = c.next;

  if (c.receiverBlocked) {
    return {
      ...c,
      next: value + 1,
      received: value,
      receiverBlocked: false,
      note: `The waiting receiver took ${value} straight from the sender. Both continue.`,
      tone: "delivered",
    };
  }

  if (c.buffer.length < cap) {
    const buffer = [...c.buffer, value];
    return {
      ...c,
      next: value + 1,
      buffer,
      note:
        buffer.length === cap
          ? `Sent ${value} without waiting. The buffer is full now, so the next send will block.`
          : `Sent ${value} without waiting for a receiver.`,
      tone: "neutral",
    };
  }

  return {
    ...c,
    senderBlocked: true,
    note: "Sender is blocked: the buffer is full until someone receives.",
    tone: "blocked",
  };
}

function receive(c: Channel): Channel {
  if (c.receiverBlocked) return c;

  if (c.buffer.length > 0) {
    const [value, ...rest] = c.buffer;
    if (c.senderBlocked) {
      return {
        ...c,
        buffer: [...rest, c.next],
        next: c.next + 1,
        senderBlocked: false,
        received: value,
        note: `Received ${value}. That freed a slot, so the blocked sender's ${c.next} went in and the sender continues.`,
        tone: "delivered",
      };
    }
    return {
      ...c,
      buffer: rest,
      received: value,
      note:
        rest.length === 0
          ? `Received ${value}. The buffer is empty, so the next receive will block.`
          : `Received ${value}, the oldest value. A channel is first in, first out.`,
      tone: "delivered",
    };
  }

  // Only reachable without a buffer: the receive meets the blocked sender.
  if (c.senderBlocked) {
    return {
      ...c,
      next: c.next + 1,
      senderBlocked: false,
      received: c.next,
      note: `Received ${c.next} straight from the blocked sender. Both continue.`,
      tone: "delivered",
    };
  }

  return {
    ...c,
    received: null,
    receiverBlocked: true,
    note: "Receiver is blocked: the buffer is empty until someone sends.",
    tone: "blocked",
  };
}

const CHIP_TONE: Record<Tone, string> = {
  neutral: "bg-paper text-ink inset-ring inset-ring-rule",
  blocked: "bg-attention/10 text-attention inset-ring inset-ring-attention/30",
  delivered: "bg-positive/10 text-positive inset-ring inset-ring-positive/25",
};

const DOT_TONE: Record<Tone, string> = {
  neutral: "bg-ink-3",
  blocked: "bg-attention",
  delivered: "bg-positive",
};

function Value({
  value,
  tone,
  scope,
  reduce,
  fresh = false,
  lean = false,
}: {
  value: number;
  tone: Tone;
  scope: string;
  reduce: boolean;
  /** A new value appears; everything else arrives from somewhere. */
  fresh?: boolean;
  /** A blocked sender presses its value against the full channel. */
  lean?: boolean;
}) {
  return (
    <motion.span
      layoutId={reduce ? undefined : `${scope}-v${value}`}
      initial={
        reduce ? { opacity: 0 } : fresh ? { opacity: 0, scale: 0.95 } : false
      }
      animate={{ opacity: 1, scale: 1, x: lean && !reduce ? 4 : 0 }}
      exit={{ opacity: 0, scale: reduce ? 1 : 0.95, transition: EXIT }}
      transition={{ layout: TRAVEL, default: ENTER }}
      className={`absolute inset-0 flex items-center justify-center rounded-md font-mono text-small tabular-nums transition-[background-color,color,box-shadow] duration-200 ${CHIP_TONE[tone]}`}
    >
      {value}
    </motion.span>
  );
}

const STATUS = "text-caption transition-colors duration-200";

export const ChannelSimulator = React.memo(
  ({ bufferSize = 1 }: { bufferSize: number }) => {
    const cap = Math.max(0, Math.floor(bufferSize));
    const [channel, setChannel] = useState(() => initial(cap));
    const reduce = useReducedMotion() ?? false;
    const scope = useId();

    const { buffer, received, senderBlocked, receiverBlocked } = channel;

    return (
      <LayoutGroup id={scope}>
        <figure className="figure" aria-labelledby={`${scope}-title`}>
          <div className="figure-head flex-wrap">
            <span id={`${scope}-title`} className="figure-title">
              Buffered channel
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="figure-button"
                data-variant="primary"
                onClick={() => setChannel((c) => send(c, cap))}
                disabled={senderBlocked}
              >
                <span>
                  Send<span className="hidden sm:inline"> value</span>
                </span>
              </button>
              <button
                type="button"
                className="figure-button"
                onClick={() => setChannel((c) => receive(c))}
                disabled={receiverBlocked}
              >
                <span>
                  Receive<span className="hidden sm:inline"> value</span>
                </span>
              </button>
            </div>
          </div>

          <div className="figure-body">
            {/* Three columns; one hairline behind the middle row is the channel itself. */}
            <div className="mx-auto grid max-w-md grid-cols-[auto_minmax(0,auto)_auto] items-center justify-between justify-items-center gap-2">
              <span className="col-start-1 row-start-1 text-caption text-ink-2">Sender</span>
              <span className="col-start-2 row-start-1 text-caption text-ink-2">Buffer</span>
              <span className="col-start-3 row-start-1 text-caption text-ink-2">Receiver</span>

              <span
                aria-hidden="true"
                className="col-span-full row-start-2 mx-5 h-px self-center justify-self-stretch bg-rule"
              />

              <div
                role="group"
                aria-label={`Sender holds ${channel.next}`}
                className="relative col-start-1 row-start-2 size-10 rounded-lg bg-well"
              >
                <div className="absolute inset-1">
                  <Value
                    key={channel.next}
                    value={channel.next}
                    tone={senderBlocked ? "blocked" : "neutral"}
                    scope={scope}
                    reduce={reduce}
                    fresh
                    lean={senderBlocked}
                  />
                </div>
              </div>

              <div
                role="group"
                aria-label={`Buffer: ${buffer.length ? buffer.join(", ") : "empty"}`}
                className="col-start-2 row-start-2 flex min-h-10 min-w-10 flex-row-reverse flex-wrap gap-1 rounded-lg bg-well p-1"
              >
                {Array.from({ length: cap }, (_, slot) => (
                  // Slot 0 holds the oldest value and sits nearest the receiver.
                  <div key={slot} className="relative size-8">
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 rounded-md border border-dashed border-ink-3/30"
                    />
                    {buffer[slot] !== undefined && (
                      <Value
                        key={buffer[slot]}
                        value={buffer[slot]}
                        tone="neutral"
                        scope={scope}
                        reduce={reduce}
                      />
                    )}
                  </div>
                ))}
              </div>

              <div
                role="group"
                aria-label={
                  received === null ? "Receiver holds nothing" : `Receiver got ${received}`
                }
                className={`relative col-start-3 row-start-2 size-10 rounded-lg bg-well transition-shadow duration-200 ${
                  receiverBlocked ? "inset-ring inset-ring-attention/40" : ""
                }`}
              >
                <div className="absolute inset-1">
                  <AnimatePresence initial={false}>
                    {received !== null && (
                      <Value
                        key={received}
                        value={received}
                        tone="delivered"
                        scope={scope}
                        reduce={reduce}
                      />
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <span
                className={`col-start-1 row-start-3 ${STATUS} ${senderBlocked ? "text-attention" : "text-ink-3"}`}
              >
                {senderBlocked ? "blocked" : "ready"}
              </span>
              <span className={`col-start-2 row-start-3 ${STATUS} tabular-nums text-ink-3`}>
                {buffer.length} of {cap}
              </span>
              <span
                className={`col-start-3 row-start-3 ${STATUS} ${receiverBlocked ? "text-attention" : "text-ink-3"}`}
              >
                {receiverBlocked ? "blocked" : "ready"}
              </span>
            </div>
          </div>

          <div className="figure-foot flex items-start gap-2">
            <span
              aria-hidden="true"
              className={`mt-[7px] size-1.5 shrink-0 rounded-full transition-colors duration-200 ${DOT_TONE[channel.tone]}`}
            />
            <p aria-live="polite">{channel.note}</p>
          </div>
        </figure>
      </LayoutGroup>
    );
  }
);

ChannelSimulator.displayName = "ChannelSimulator";
