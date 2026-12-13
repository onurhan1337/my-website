"use client";

import { useEffect, useState } from "react";
import { dayProgress, nextSunEvent } from "@/lib/sun";
import type { Copy } from "./copy";

const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Istanbul",
  hour: "2-digit",
  minute: "2-digit",
});

/** A 16×9 drawing of today's sky over Ankara: the arc, and where the sun is on it. */
function Sun({ now, copy }: { now: number; copy: Copy }) {
  const progress = dayProgress(now);
  const next = nextSunEvent(now);
  const angle = Math.PI * (1 - (progress ?? 0.5));
  const x = progress === null ? 8 : 8 + 6 * Math.cos(angle);
  const y = progress === null ? 8.5 : 8.5 - 6 * Math.sin(angle);
  const label =
    next.kind === "set" ? copy.sunUp(clock.format(next.at)) : copy.sunDown(clock.format(next.at));

  return (
    <svg
      className="sun"
      width="16"
      height="10"
      viewBox="0 0 16 10"
      role="img"
      aria-label={label}
      data-night={progress === null ? "" : undefined}
    >
      <title>{label}</title>
      <path d="M0 8.5H16" />
      <path data-arc="" d="M2 8.5A6 6 0 0 1 14 8.5" />
      <circle cx={x} cy={y} r="1.6" />
    </svg>
  );
}

export function AnkaraTime({ copy }: { copy: Copy }) {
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

  return (
    <span
      className="whitespace-nowrap text-ink-2 transition-opacity duration-500"
      style={{ opacity: now ? 1 : 0 }}
    >
      {now && <Sun now={now} copy={copy} />}
      Ankara{" "}
      <time className="tabular-nums">{now ? clock.format(now) : null}</time>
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
