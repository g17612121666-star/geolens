import { soilFractions } from "../../lib/soil-science.ts";

// Compressed classroom checkpoints, not a calibrated settling velocity model.
export const checkpoints = [0, 0.22, 0.48, 0.94];
export function sediment(sand: number, clay: number, t: number) {
  const f = soilFractions(sand, clay);
  return [f.sand, f.silt, f.clay].map((fraction, i) => {
    const q = Math.max(
      0,
      Math.min(1, (t - checkpoints[i]) / (checkpoints[i + 1] - checkpoints[i])),
    );
    const deposit = fraction * q * (2 - q);
    return { fraction, deposit, suspended: fraction - deposit };
  });
}
// Pixel calibration of the public-domain USDA plate (916 by 878).
export function toPlate(sand: number, clay: number) {
  const f = soilFractions(sand, clay);
  return [(873 - 8.68 * f.sand - 4.34 * f.clay) / 916, 1 - (766 - 7.5 * f.clay) / 878];
}
export function fromPlate(u: number, v: number) {
  const clay = (766 - 878 * (1 - v)) / 7.5,
    sand = (873 - 916 * u - 4.34 * clay) / 8.68;
  if (clay < -0.01 || sand < -0.01 || sand + clay > 100.01) return null;
  return soilFractions(Math.round(sand), Math.round(clay));
}
