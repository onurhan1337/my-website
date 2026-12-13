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

export function sunDay(at: number, { lat, lon } = ANKARA): SunDay {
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
    (Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * Math.sin(declination)) /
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
