import { landscapeNoise as n } from "../shared/landscape-noise.ts";
import { gauss, ramp } from "../shared/shores.ts";
export const bend = (x: number) =>
  0.94 * Math.sin(x * 0.93) ** 2 * 2 - 0.91 + 0.13 * Math.sin(2 * x);
export const overbankLevel = 0.059;
export const plain = (x: number) => 0.25 * Math.sin(x * 1.45) + 0.11 * x;
export const fork = (x: number, k: number) =>
  0.12 * Math.sin(x * 3 + k * ramp((x + 1.7) / 2)) +
  k * (0.51 * ramp((x + 1.74) / 2.2) + 0.13 * Math.max(0, x)) +
  0.09 * Math.sin(x * 1.53);
export const mouth = (time: number) => 0.08 + 2.34 * time;
export function riverBed(mode: number, x: number, z: number, time: number) {
  const rough = n(x * 7, z * 8) - 0.5;
  if (mode === 0) {
    const d = z - bend(x),
      w = 0.64 + 0.19 * gauss(x);
    const channel = (d / w) ** 2 - 1;
    const bank =
      0.033 + 0.105 * gauss((d + 1.32) / 0.53) * gauss(x / 1.6) + 0.041 * n(x * 1.8, z * 1.8);
    const bed = channel * 0.054 * (1 - 0.83 * Math.tanh(d * 2.85)) + 0.01 * rough;
    const bar =
      0.014 +
      0.006 * Math.sin(28 * (d + 0.32 * x * x)) +
      0.017 * rough +
      0.032 * ramp((d - 1.15) / 0.81);
    return Math.min(bank, bed, d > w * 0.85 ? bar : bank);
  }
  const d = Math.abs(z - plain(x));
  if (mode === 1)
    return (
      -0.053 +
      0.064 * ramp((d - 0.24) / 0.27) +
      0.035 * gauss((d - 0.54) / 0.196) +
      0.011 * rough +
      0.006 * n(x * 2, z * 2) +
      0.085 * ramp((d - 1.18 - 0.28 * Math.sin(x * 2)) / 0.94)
    );
  const reach = mouth(time),
    fan = reach - x - 0.54 * z * z + 0.22 * Math.sin(7 * z) + rough * 0.26;
  const land = 0.022 + 0.041 * ramp((-x - 1.1) / 1.74) + 0.022 * rough + 0.009 * n(x * 2, z * 2);
  const ocean = -0.085 + 0.116 * ramp((fan + 0.86) / 0.92) + rough * 0.016;
  let channel = 1;
  for (let i = -2; i <= 2; i++) channel = Math.min(channel, Math.abs(z - fork(x, i)));
  return Math.min(
    land,
    ocean,
    -0.036 +
      0.085 * ramp((channel - 0.054) / (0.21 + 0.37 * ramp((-x - 0.6) / 1.7))) +
      0.008 * rough,
  );
}
