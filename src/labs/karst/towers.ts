import { landscapeNoise as n } from "../shared/landscape-noise.ts";
export const sink = -1.4;
export const floor = (x: number) => 0.19 - 0.044 * x;
export const arch = (x: number) => floor(x) + 0.39 + 0.18 * n(2 * x, 8) + 0.06 * Math.cos(x * 4);
const peaks = [
  [-2.05, -0.88, 0.43, 1.04],
  [-1.16, -0.78, 0.43, 1.42],
  [-0.35, -1, 0.51, 1.75],
  [0.52, -0.75, 0.48, 1.29],
  [1.26, -0.96, 0.43, 1.11],
  [1.72, -0.56, 0.33, 0.77],
  [-0.62, 0.83, 0.53, 0.85],
  [0.29, 0.81, 0.42, 0.56],
  [1.08, 0.94, 0.48, 0.89],
];
const clamp = (x: number) => Math.max(0, Math.min(1, x));
export const jointDistance = (x: number, z: number) =>
  Math.min(
    Math.abs(Math.sin(6 * x + 0.8 + z * 0.52)) / 6,
    Math.abs(Math.sin(8 * z - 0.84 + 0.42 * x)) / 8,
  );
export const inlet = (u: number): [number, number, number] => [
  -2.81 + u * (sink + 2.81),
  1.16 - 0.083 * u - 0.286 * u ** 9,
  -0.1 * Math.sin(Math.PI * u),
];
export function karstSurface(x: number, z: number, opening: number) {
  const grain = n(14 * x, 11 * z);
  const terrace = 0.97 - 0.04 * x + 0.08 * n(4 * x, z * 4);
  let peak = 0;
  for (const [a, b, r, h] of peaks) {
    const d = Math.hypot(x - a, (z - b) * 1.08) / r;
    if (d < 1.27)
      peak = Math.max(
        peak,
        h * clamp(1 - (d * 0.94) ** 4) * (0.75 + 0.13 * grain + 0.18 * n(x * 4, z * 6)),
      );
  }
  const swallow = 0.28 * Math.exp(-(((x - sink) ** 2 + z * z) / 0.079));
  const groove = clamp(1 - jointDistance(x, z) / (0.55 * opening)) ** 2;
  const slope = clamp((x - 1.82 - 0.12 * Math.sin(z * 5)) / 0.37);
  const margin = clamp((Math.abs(z) - 0.6) / 0.81);
  const valley =
    terrace * (1 - 0.81 * margin * margin) + peak * (1 - 0.52 * margin) - 0.11 * groove - swallow;
  if (x <= sink && x >= -2.91) {
    const [, h, centre] = inlet(clamp((x + 2.81) / (sink + 2.81)));
    const dist = Math.abs(z - centre);
    const mask = clamp((0.18 - dist) / 0.08);
    return valley * (1 - mask) + (h - 0.033 + 0.069 * clamp(dist / 0.11) ** 2) * mask;
  }
  return (
    valley * (1 - slope) + slope * (floor(x) - 0.018 + 0.14 * clamp(Math.abs(z) * 2) + 0.04 * grain)
  );
}
