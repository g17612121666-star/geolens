import { BED, foldLevel, relief, shortening, sequenceTop } from "./geometry.ts";
import { landscapeNoise as n } from "../shared/landscape-noise.ts";
export const bedAt = (x: number, y: number, a: number, sign: number) =>
  Math.min(4, Math.max(0, Math.floor(foldLevel(x, y, a, sign) / BED)));
export const faultEdge = (y: number, strike: boolean) => (strike ? 0 : (0.65 - y) / Math.sqrt(3));
export const road = (x: number) => 0.31 * Math.sin(1.98 * x + 0.2);
export const valleyAxis = (z: number) => 0.25 * Math.sin(z * 3.3) - 0.12 * Math.sin(z * 1.9);
export function exposure(x: number, z: number, a: number, sign: number, stage: number) {
  const upper = relief(x, a, sign, stage);
  if (stage >= 0) return upper;
  const u = x / shortening(a);
  const slope = Math.max(0, Math.min(1, (1.32 - z) * 1.4));
  const ridges = Math.abs(n(1.85 * u, 1.25 * z) - 0.5) * 0.86 + 0.19 * n(7 * u, 5 * z);
  const gorge = Math.exp(-(((u - valleyAxis(z)) / 0.33) ** 2));
  return Math.min(
    sequenceTop(x, a, sign),
    upper + slope * (ridges * (1 - gorge) - 0.16 * gorge + 0.045 * (1 - z)),
  );
}
export const palette = ["#98452e", "#f4bd69", "#414e64", "#75b5ac", "#c07355"];
