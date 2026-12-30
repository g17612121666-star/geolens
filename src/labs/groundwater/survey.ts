import { wellHead } from "../../lib/hydrology-science.ts";
export function transect(q: number, h: number, confined: boolean) {
  const level = (r: number) => wellHead(Math.abs(r), q / 800, h, confined);
  return {
    level,
    saturated: (r: number) => (confined ? 12 : level(r)),
    drop: (r: number) => h - level(r),
  };
}
// At constant saturated thickness, equal annular pore volumes pass in equal time.
// For a free surface this is a qualitative tracer, not a travel-time forecast.
export const tracerRadius = (phase: number, extent = 125) =>
  Math.sqrt(0.04 + (extent ** 2 - 0.04) * (1 - phase));
