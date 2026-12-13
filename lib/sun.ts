/*
  Where the sun is over Ankara, from the sunrise equation.
  Good to about a minute, which is all a 12px drawing needs.
*/

export const ANKARA = { lat: 39.9334, lon: 32.8597 };

const RAD = Math.PI / 180;
const J2000 = 2451545;

function toJulian(ms: number): number {
  return ms / 86400000 + 2440587.5;
}

function fromJulian(julian: number): number {
  return (julian - 2440587.5) * 86400000;
}

export interface SunDay {
  rise: number;
  set: number;
}

/**
 * Sunrise and sunset for the day containing `at`. `altitude` is where the
 * sun's centre counts as crossing: -0.833° for the rim at the horizon,
 * -6° for the end of civil twilight.
 */
export function sunDay(at: number, { lat, lon } = ANKARA, altitude = -0.833): SunDay {
  const n = Math.round(toJulian(at) - J2000 + 0.0008);
  const meanNoon = n - lon / 360;
  const anomaly = (357.5291 + 0.98560028 * meanNoon) % 360;
  const center =
    1.9148 * Math.sin(anomaly * RAD) +
    0.02 * Math.sin(2 * anomaly * RAD) +
    0.0003 * Math.sin(3 * anomaly * RAD);
  const longitude = (anomaly + center + 180 + 102.9372) % 360;
  const transit =
    J2000 +
    meanNoon +
    0.0053 * Math.sin(anomaly * RAD) -
    0.0069 * Math.sin(2 * longitude * RAD);
  const declination = Math.asin(
    Math.sin(longitude * RAD) * Math.sin(23.4397 * RAD)
  );
  const hourAngle = Math.acos(
    (Math.sin(altitude * RAD) - Math.sin(lat * RAD) * Math.sin(declination)) /
      (Math.cos(lat * RAD) * Math.cos(declination))
  );
  const half = hourAngle / (2 * Math.PI);

  return {
    rise: fromJulian(transit - half),
    set: fromJulian(transit + half),
  };
}

/** 0 at sunrise, 1 at sunset; null while the sun is down. */
export function dayProgress(at: number): number | null {
  const { rise, set } = sunDay(at);
  if (at < rise || at > set) return null;
  return (at - rise) / (set - rise);
}

export function nextSunEvent(at: number): { kind: "rise" | "set"; at: number } {
  const today = sunDay(at);
  if (at < today.rise) return { kind: "rise", at: today.rise };
  if (at < today.set) return { kind: "set", at: today.set };
  return { kind: "rise", at: sunDay(at + 86400000).rise };
}

export type Sky = "day" | "dusk" | "dawn" | "night";

/** Day, night, or the civil twilight between them (sun 0–6° below the horizon). */
export function sky(at: number): Sky {
  const sun = sunDay(at);
  if (at >= sun.rise && at <= sun.set) return "day";
  const civil = sunDay(at, ANKARA, -6);
  if (at > sun.set && at <= civil.set) return "dusk";
  if (at < sun.rise && at >= civil.rise) return "dawn";
  return "night";
}

/** The last sunset before `at`. */
export function lastSunset(at: number): number {
  const today = sunDay(at).set;
  return at >= today ? today : sunDay(at - 86400000).set;
}

/*
  The moon's phase from its mean synodic month, counted from the new moon
  of 6 January 2000, 18:14 UTC. Off by up to half a day, which moves the
  lit fraction by a few percent: plenty for a 7px moon.
*/
const SYNODIC = 29.530588853;
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);

export interface Moon {
  /** 0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter. */
  phase: number;
  /** Share of the disc that is lit, 0–1. */
  lit: number;
  waxing: boolean;
}

export function moon(at: number): Moon {
  const days = (at - NEW_MOON) / 86400000;
  const phase = (((days / SYNODIC) % 1) + 1) % 1;
  return {
    phase,
    lit: (1 - Math.cos(2 * Math.PI * phase)) / 2,
    waxing: phase < 0.5,
  };
}
