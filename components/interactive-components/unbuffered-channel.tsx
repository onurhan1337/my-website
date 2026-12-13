"use client";

import { useId, useState } from "react";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
  type Transition,
} from "framer-motion";

/*
  An unbuffered channel has nowhere to put a value, so a send and a receive
  have to meet. Whichever side arrives first blocks; when the other arrives
  the value crosses in one move and both continue.
*/

// The handoff is the explanation: the value crosses the whole figure.
const TRAVEL: Transition = { duration: 0.5, ease: [0.77, 0, 0.175, 1] };
const ENTER: Transition = { duration: 0.2, ease: [0.23, 1, 0.32, 1] };
const EXIT: Transition = { duration: 0.15, ease: [0.23, 1, 0.32, 1] };

type Tone = "neutral" | "blocked" | "delivered";

interface Rendezvous {
  /** The value the sender holds next. */
  next: number;
  senderBlocked: boolean;
  receiverBlocked: boolean;
  received: number | null;
  note: string;
  tone: Tone;
}

const INITIAL: Rendezvous = {
  next: 1,
  senderBlocked: false,
  receiverBlocked: false,
  received: null,
  note: "No buffer here: a send waits for a receiver, and a receive waits for a sender.",
  tone: "neutral",
};

function send(s: Rendezvous): Rendezvous {
  if (s.senderBlocked) return s;
  if (s.receiverBlocked) {
    return {
      ...s,
      next: s.next + 1,
      receiverBlocked: false,
      received: s.next,
      note: `The waiting receiver took ${s.next} the moment it was sent. Both continue.`,
      tone: "delivered",
    };
  }
  return {
    ...s,
    senderBlocked: true,
    note: "Sender is blocked: nobody is receiving yet.",
    tone: "blocked",
  };
}

function receive(s: Rendezvous): Rendezvous {
  if (s.receiverBlocked) return s;
  if (s.senderBlocked) {
    return {
      ...s,
      next: s.next + 1,
      senderBlocked: false,
      received: s.next,
      note: `Handed ${s.next} to the receiver. The send and the receive finished together.`,
      tone: "delivered",
    };
  }
  return {
    ...s,
    receiverBlocked: true,
    received: null,
    note: "Receiver is blocked: nobody is sending yet.",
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
  fresh?: boolean;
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

export const UnbufferedChannelDemo = () => {
  const [state, setState] = useState(INITIAL);
  const reduce = useReducedMotion() ?? false;
  const scope = useId();
  const { next, received, senderBlocked, receiverBlocked } = state;

  return (
    <LayoutGroup id={scope}>
      <figure className="figure" aria-labelledby={`${scope}-title`}>
        <div className="figure-head flex-wrap">
          <span id={`${scope}-title`} className="figure-title">
            Unbuffered channel
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="figure-button"
              data-variant="primary"
              onClick={() => setState(send)}
              disabled={senderBlocked}
            >
              <span>
                Send<span className="hidden sm:inline"> value</span>
              </span>
            </button>
            <button
              type="button"
              className="figure-button"
              onClick={() => setState(receive)}
              disabled={receiverBlocked}
            >
              <span>
                Receive<span className="hidden sm:inline"> value</span>
              </span>
            </button>
          </div>
        </div>

        <div className="figure-body">
          {/* Nothing sits between them: the channel is only a line. */}
          <div className="mx-auto grid max-w-md grid-cols-[auto_auto] items-center justify-between justify-items-center gap-2">
            <span className="col-start-1 row-start-1 text-caption text-ink-2">Sender</span>
            <span className="col-start-2 row-start-1 text-caption text-ink-2">Receiver</span>

            <span
              aria-hidden="true"
              className="col-span-full row-start-2 mx-5 h-px self-center justify-self-stretch bg-rule"
            />

            <div
              role="group"
              aria-label={`Sender holds ${next}`}
              className="relative col-start-1 row-start-2 size-10 rounded-lg bg-well"
            >
              <div className="absolute inset-1">
                <Value
                  key={next}
                  value={next}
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
              aria-label={
                received === null ? "Receiver holds nothing" : `Receiver got ${received}`
              }
              className={`relative col-start-2 row-start-2 size-10 rounded-lg bg-well transition-shadow duration-200 ${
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
            <span
              className={`col-start-2 row-start-3 ${STATUS} ${receiverBlocked ? "text-attention" : "text-ink-3"}`}
            >
              {receiverBlocked ? "blocked" : "ready"}
            </span>
          </div>
        </div>

        <div className="figure-foot flex items-start gap-2">
          <span
            aria-hidden="true"
            className={`mt-[7px] size-1.5 shrink-0 rounded-full transition-colors duration-200 ${DOT_TONE[state.tone]}`}
          />
          <p aria-live="polite">{state.note}</p>
        </div>
      </figure>
    </LayoutGroup>
  );
};
