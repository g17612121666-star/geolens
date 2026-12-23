import { solarEphemeris } from "./solar.ts";
import { skyPosition } from "../labs/solar-altitude/sky.ts";
export const degree = Math.PI / 180;
export function newYorkHour(t: number) {
  return (6 + t * 24 - 74 / 15 + 24) % 24;
}
export function seasonAngle(x: number, z: number, tilt: number) {
  return Math.asin((-z / Math.hypot(x, z)) * Math.sin(tilt * degree));
}
export function localSky(t: number, lat: number, hour: number) {
  const date = new Date(Date.UTC(2026, 0, 1) + t * 365 * 86400000);
  const declination = solarEphemeris(date).declination;
  const selected = skyPosition(lat, declination, hour);
  const altitude = Math.asin(selected[1] / 1.8) / degree;
  return { date, declination, selected, altitude };
}
export const clock = (h: number) => {
  const n = Math.round(h * 60) % 1440;
  return [Math.floor(n / 60), n % 60].map((v) => ("0" + v).slice(-2)).join(":");
};
