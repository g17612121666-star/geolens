import { daylight, solarEphemeris } from "./solar.ts";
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
  const altitude = Math.asin(Math.min(1, Math.max(-1, selected[1] / 1.8))) / degree;
  return { date, declination, selected, altitude };
}
export const clock = (h: number) => {
  const n = Math.round(h * 60) % 1440;
  return [Math.floor(n / 60), n % 60].map((v) => ("0" + v).slice(-2)).join(":");
};

// Keep the readout physical even where the model runs out of ground.
export function shadowMetres(altitude: number, height: number) {
  if (altitude <= 1e-8) return null;
  return altitude >= 90 ? 0 : height / Math.tan(altitude * degree);
}

export function plotPosition(slug: string, t: number, p: Record<string, number>) {
  if (slug === "solar-altitude") return (p.hour ?? 12) / 24;
  if (slug === "sun-earth") return ((p.latitude ?? 40.7) + 90) / 180;
  return t;
}
export function plotFrame(
  slug: string,
  t: number,
  params: Record<string, number>,
  fraction: number,
) {
  const x = Math.min(1, Math.max(0, fraction));
  if (slug === "solar-altitude") return { t, params: { ...params, hour: Math.round(96 * x) / 4 } };
  if (slug === "sun-earth")
    return { t, params: { ...params, latitude: Math.round(360 * x) / 2 - 90 } };
  return { t: x, params };
}

// Sample each daylight interval separately. At high latitudes the Sun may
// stay on one side of the horizon for the entire local day.
export function dayArc(lat: number, d: number) {
  const { hours } = daylight(lat, d);
  if (hours === 0) return [];
  return Array.from({ length: 145 }, (_, i) => skyPosition(lat, d, 12 + hours * (i / 144 - 0.5)));
}
export const seasonDates = ["2026-03-20", "2026-06-21", "2026-09-23", "2026-12-21"];
export function yearFraction(date: string) {
  const start = Date.UTC(2026, 0, 1);
  return Math.max(0, Math.min(1, (Date.parse(date) - start) / (365 * 86400000)));
}
export const solsticeAngles = [seasonDates[1], seasonDates[3]].map(
  (date) => solarEphemeris(new Date(date)).declination,
);
export function bearing([west, up, north]: number[]) {
  if (Math.hypot(west, north) < 1e-8 || up < -1e-8) return null;
  return (Math.atan2(-west, north) / degree + 360) % 360;
}
