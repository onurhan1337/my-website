"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

import { dayProgress, lastSunset, moon, nextSunEvent, sky, type Sky } from "@/lib/sun";

import type { Copy } from "./copy";

const ZONE = "Europe/Istanbul";
/** Turkey keeps UTC+3 all year. */
const ANKARA_OFFSET = 180;

const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: ZONE,
  hour: "2-digit",
  minute: "2-digit",
});

const partsFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: ZONE,
  weekday: "short",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function ankara(now: number) {
  const parts = Object.fromEntries(partsFormat.formatToParts(now).map((part) => [part.type, part.value]));
  return {
    weekend: parts.weekday === "Sat" || parts.weekday === "Sun",
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
    date: `${parts.month}-${parts.day}`,
  };
}

type DayPart = "night" | "morning" | "work" | "weekend" | "evening";

function dayPart(now: number): DayPart {
  const { weekend, minutes } = ankara(now);
  if (minutes < 7 * 60) return "night";
  if (minutes < 9 * 60) return "morning";
  if (!weekend && minutes < 18 * 60) return "work";
  if (weekend && minutes < 19 * 60) return "weekend";
  return "evening";
}

function span(ms: number, copy: Copy): string {
  const total = Math.max(1, Math.round(ms / 60000));
  return copy.ankara.span(Math.floor(total / 60), total % 60);
}

/** What the sky is doing, in words: the drawing's label and the card's lines. */
function skyLines(now: number, state: Sky, copy: Copy): string[] {
  const next = nextSunEvent(now);
  const time = clock.format(next.at);
  const wait = span(next.at - now, copy);
  if (state === "day") return [copy.ankara.sunset(time, wait)];
  if (state === "dawn") return [copy.ankara.sunrise(time, wait)];
  if (state === "dusk") return [copy.ankara.justSet(clock.format(lastSunset(now)))];
  const { lit, waxing } = moon(now);
  return [copy.ankara.sunrise(time, wait), copy.ankara.moon(Math.round(lit * 100), waxing)];
}

/** The lit part of a moon of radius r at (cx, cy), seen from the north. */
function moonPath(cx: number, cy: number, r: number, phase: number): string {
  const waxing = phase < 0.5;
  const gibbous = phase > 0.25 && phase < 0.75;
  const rx = (r * Math.abs(Math.cos(2 * Math.PI * phase))).toFixed(2);
  const limb = waxing ? 1 : 0;
  const terminator = waxing === gibbous ? 1 : 0;
  return `M${cx} ${cy - r}A${r} ${r} 0 0 ${limb} ${cx} ${cy + r}A${rx} ${r} 0 0 ${terminator} ${cx} ${cy - r}Z`;
}

/*
  A 16×10 drawing of the sky over Ankara. By day, the sun on its arc. In
  the half hour of twilight, the sun half under the horizon, at the end it
  left by or the end it will come up from. At night, tonight's moon, in its
  real phase (not its place in the sky, which the drawing doesn't claim).
  The card says all of it in words, so the drawing stays decorative.
*/
function SkyGlyph({ now, state }: { now: number; state: Sky }) {
  const clip = useId();

  if (state === "night") {
    const { phase } = moon(now);
    return (
      <svg className="sun" width="16" height="10" viewBox="0 0 16 10" aria-hidden="true" data-night="">
        <circle data-moon="" cx="8" cy="5" r="3.6" />
        <path data-lit="" d={moonPath(8, 5, 3.6, phase)} />
      </svg>
    );
  }

  const progress = dayProgress(now);
  const angle = Math.PI * (1 - (progress ?? 0.5));
  const x = state === "dusk" ? 14 : state === "dawn" ? 2 : 8 + 6 * Math.cos(angle);
  const y = state === "day" ? 8.5 - 6 * Math.sin(angle) : 8.5;

  return (
    <svg className="sun" width="16" height="10" viewBox="0 0 16 10" aria-hidden="true">
      <defs>
        <clipPath id={clip}>
          <rect x="-2" y="-2" width="20" height="10.5" />
        </clipPath>
      </defs>
      <path d="M0 8.5H16" />
      <path data-arc="" d="M2 8.5A6 6 0 0 1 14 8.5" />
      <circle cx={x} cy={y} r="1.6" clipPath={state === "day" ? undefined : `url(#${clip})`} />
    </svg>
  );
}

/** HH:MM, each digit its own box, so only the ones that change roll in. */
function Digits({ text }: { text: string }) {
  return (
    <time className="clock tabular-nums">
      {[...text].map((char, index) => (
        <span key={`${index}${char}`} className="digit">
          {char}
        </span>
      ))}
    </time>
  );
}

function useMinute(): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    let timer: number;
    const tick = () => {
      setNow(Date.now());
      timer = window.setTimeout(tick, 60_000 - (Date.now() % 60_000));
    };
    tick();
    return () => window.clearTimeout(timer);
  }, []);
  return now;
}

/*
  The time in Ankara, and behind it a small card: what part of the day it
  is here (or which holiday), the sun or the moon, and how far this clock
  is from the reader's. Hover opens it on a mouse; a tap or Enter
  everywhere else.
*/
export function AnkaraTime({ copy }: { copy: Copy }) {
  const now = useMinute();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const hover = useRef<number | undefined>(undefined);
  const id = useId();

  const later = useCallback((next: boolean, delay: number) => {
    window.clearTimeout(hover.current);
    hover.current = window.setTimeout(() => setOpen(next), delay);
  }, []);

  useEffect(() => () => window.clearTimeout(hover.current), []);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const state = now ? sky(now) : "day";
  const lines = now ? skyLines(now, state, copy) : [];
  const local = now ? ankara(now) : null;
  const holiday = local && copy.ankara.holidays[local.date];
  const part = now ? dayPart(now) : "work";
  const first = holiday && part !== "night" ? copy.ankara.holiday(holiday) : copy.ankara.day[part];

  let offset = "";
  if (now) {
    const difference = ANKARA_OFFSET + new Date(now).getTimezoneOffset();
    const size = span(Math.abs(difference) * 60000, copy);
    offset = difference === 0 ? copy.ankara.same : difference > 0 ? copy.ankara.ahead(size) : copy.ankara.behind(size);
  }

  const mouse = (event: React.PointerEvent) => event.pointerType === "mouse";

  return (
    <span
      ref={root}
      className="ankara transition-opacity duration-500"
      style={{ opacity: now ? 1 : 0 }}
      onPointerEnter={(event) => mouse(event) && later(true, 150)}
      onPointerLeave={(event) => mouse(event) && later(false, 200)}
    >
      <button
        ref={button}
        type="button"
        className="ankara-time"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          window.clearTimeout(hover.current);
          setOpen((value) => !value);
        }}
      >
        {now && <SkyGlyph now={now} state={state} />}
        Ankara{" "}
        {now && <Digits text={clock.format(now)} />}
      </button>

      <span id={id} role="group" aria-label={copy.ankara.label} className="ankara-card" data-open={open ? "" : undefined}>
        {now && (
          <>
            <span className="ankara-line" data-strong="">{first}</span>
            {lines.map((line) => (
              <span key={line} className="ankara-line">
                {line}
              </span>
            ))}
            <span className="ankara-line">{offset}</span>
          </>
        )}
      </span>
    </span>
  );
}

/*
  Çetele: the old way of keeping count, a notch cut into a stick for each
  one. Here the stick is the line under my name, and each visit is a notch.
  Every fifth crosses the four before it.
*/
const MAX = 25;

function jitter(index: number): number {
  return Math.sin(index * 12.9898) * 0.45;
}

export function Cetele({ visits, fresh, copy }: { visits: number; fresh: boolean; copy: Copy }) {
  const count = Math.min(visits, MAX);
  const groups = Math.ceil(count / 5);
  const width = groups * 15;
  const paths: { d: string; key: number }[] = [];

  for (let index = 0; index < count; index++) {
    const group = Math.floor(index / 5);
    const slot = index % 5;
    const x0 = group * 15 + 1;
    if (slot < 4) {
      const x = x0 + slot * 3;
      paths.push({
        key: index,
        d: `M${(x + jitter(index)).toFixed(2)} 0.75L${x.toFixed(2)} 8.25`,
      });
    } else {
      paths.push({
        key: index,
        d: `M${x0 - 1.5} 7L${x0 + 10.5} 1.75`,
      });
    }
  }

  const label = visits === 1 ? copy.firstVisit : copy.visit(visits);

  return (
    <svg
      className="cetele"
      width={width}
      height="9"
      viewBox={`0 0 ${width} 9`}
      role="img"
      aria-label={label}
    >
      <title>{label}</title>
      {paths.map((path, index) => (
        <path
          key={path.key}
          d={path.d}
          pathLength={1}
          data-fresh={fresh && index === paths.length - 1 ? "" : undefined}
        />
      ))}
    </svg>
  );
}
