import { AIRY, isostaticColumn } from "../../lib/isostasy-science.ts";
import { landscapeNoise as n } from "../shared/landscape-noise.ts";
import { ramp } from "../shared/shores.ts";
export const front = 1.87;
export const crust = AIRY.crustThickness / 10000;
// One vertical unit is 10 km. Only the ice and its displacement are magnified.
export function iceSection(x: number, z: number, peak: number, gain: number) {
  const v = (front - z) / 4.2;
  const r = Math.hypot(x / (2.28 + 0.22 * Math.sin(7 * v)), v);
  const ice = r >= 1 ? 0 : peak * (1 - r ** (4 / 3)) ** (3 / 8);
  const relief =
    ramp((Math.abs(x) - 1.92) / 1.13) *
    ramp(v * 4) *
    (0.32 + 0.91 * n(x * 2, z * 2) + 0.17 * n(x * 7, z * 7));
  const free = 1.45 + relief;
  const drop = (isostaticColumn(ice).depression * gain) / 10000;
  const land = free - drop;
  return { ice, land, free, drop, moho: land - crust, top: land + (ice * gain) / 10000 };
}
