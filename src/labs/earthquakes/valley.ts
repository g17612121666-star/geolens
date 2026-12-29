import { waveExperiment, SEISMIC_SPEEDS } from "../../lib/seismic-science.ts";
import { landscapeNoise as n } from "../shared/landscape-noise.ts";
import { gauss, ramp } from "../shared/shores.ts";
export const R = 3.26;
export const river = (z: number) => -1.25 + 0.38 * Math.sin(z * 3 + 0.7) + 0.18 * z;
export function terrain(x: number, z: number, scarp: number) {
  const valley = Math.abs(x - river(z));
  const foothill = ramp((-z - 0.3) / 2.4) + 0.71 * ramp((Math.abs(x) - 1.42) / 1.41);
  const mountain = (0.21 + 0.64 * n(x * 1.87, z * 1.87) + 0.14 * n(x * 8, z * 7)) * foothill;
  const fault = 0.085 * ramp((x - scarp + 0.028 * Math.sin(z * 5)) / 0.054);
  return (
    (0.036 + mountain + fault + 0.028 * n(x * 7, z * 6)) * ramp(valley / 0.32) -
    0.037 * gauss(valley / 0.11)
  );
}
export function record(depth: number, distance: number) {
  const w = waveExperiment(0, depth, distance);
  return [w.pArrival, w.sArrival, depth / SEISMIC_SPEEDS.s + distance / SEISMIC_SPEEDS.surface];
}
// Qualitative wave packets share travel times with the expanding fronts.
export function sample(t: number, times: number[]) {
  return times.reduce((sum, start, i) => {
    const dt = t - start;
    return dt <= 0
      ? sum
      : sum +
          [0.22, 0.53, 0.94][i] *
            Math.sin(dt * [18, 11, 6][i]) *
            Math.exp(-dt / [1.2, 1.9, 2.8][i]);
  }, 0);
}
