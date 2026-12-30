import { landscapeNoise as n } from "../shared/landscape-noise.ts";
import { ramp, gauss } from "../shared/shores.ts";
export const edge = 1.94;
export const center = (x: number) => 0.21 * Math.sin(3 * x) + 0.072 * Math.sin(6.6 * x) + 0.11;
export const coast = (z: number) => 1.49 + 0.29 * Math.sin(z * 3) + 0.14 * Math.sin(z * 7);
export const thalweg = (x: number) => 0.89 * Math.max(0, (1.45 - x) / 4.6) ** 1.65 - 0.028;
export const lakeRadius = (x: number, z: number) =>
  Math.hypot((x + 0.53) / 0.64, (z + 1.03) / 0.47);
// The reservoir is an elliptic paraboloid. Its stored volume varies
// quadratically with depth, while the inundated area varies linearly.
export function storage(draw: number) {
  const used = 6000 * Math.min(1, Math.max(0, draw));
  const left = 10000 - used;
  const fraction = Math.sqrt(left / 10000);
  return { used, left, level: 0.15 + 0.25 * fraction, radius: Math.sqrt(fraction) };
}
export const head = (x: number, rain: number) =>
  -0.014 + (0.13 + 0.105 * rain) * ramp((1.51 - x) / 4.18);
// Use the same curving ridgelines for relief and the optional watershed trace.
export function divideZ(x: number, side: number) {
  const upper =
    side < 0
      ? -1.62 + 0.09 * Math.sin(3 * x) + 0.04 * Math.sin(8 * x)
      : 1.36 + 0.19 * Math.sin(2.4 * x) + 0.05 * Math.cos(7 * x);
  const width = ramp((1.43 - x) / 1.6) * ramp((x + 3.29) / 0.52);
  const axis = center(x);
  return axis + (upper - axis) * Math.sqrt(width);
}
export function ground(x: number, z: number) {
  const r = lakeRadius(x, z);
  if (r <= 1) return 0.15 + 0.25 * r * r;
  const u = ramp((1.49 - x) / 4.29),
    h = thalweg(x),
    d = Math.abs(z - center(x));
  const shore = coast(z) - x;
  const rock =
    0.31 + 0.79 * n(1.24 * x, z * 1.53) + 0.31 * n(x * 4, z * 4) + 0.11 * n(16 * x, z * 14);
  const crest =
    0.36 * gauss((z - divideZ(x, -1)) / 0.34) +
    0.42 * gauss((z - divideZ(x, 1)) / 0.31) +
    0.36 * gauss((x + 2.76) / 0.61);
  const bank =
    ramp((d - 0.052) / 0.25) * 0.079 + ramp((d - 0.16) / 1.38) * (0.21 + 0.83 * u) * rock;
  const valley =
    h +
    (bank + crest * (0.27 + u) * rock) *
      ramp((d - 0.067) / 0.37) *
      (0.78 - 0.56 * ramp((z - 0.29) / 1.04));
  const nearest = Math.min(Math.abs(z - divideZ(x, 1)), Math.abs(z - divideZ(x, -1)));
  const ridge = 0.16 * gauss(nearest / 0.115) * ramp((d - 0.13) / 0.27);
  const highland = valley < 1.23 ? valley : 1.23 + 0.81 * Math.tanh((valley - 1.23) / 0.92);
  const land =
    -0.39 + 0.39 * ramp((shore + 0.72) / 0.76) + ramp((shore + 0.1) / 0.54) * (highland + ridge);
  const w = ramp((r - 1) / 0.35);
  const surface = (0.4 + 0.16 * (r - 1)) * (1 - w) + w * land;
  // Continue the incised bed through the intertidal apron.
  return surface - Math.max(0, surface - h) * (1 - ramp((d - 0.04) / 0.12));
}
