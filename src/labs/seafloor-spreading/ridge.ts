import { abyssalHills, spreadingCrust } from "../../lib/spreading-science.ts";
import { landscapeNoise as n } from "../shared/landscape-noise.ts";
import { gauss, ramp } from "../shared/shores.ts";
export const axisAt = (z: number) => (z < 0 ? -0.38 : 0.38);
export const crest = (x: number, z: number, rate: number, gain: number) => {
  const d = Math.abs(x - axisAt(z)),
    slow = 1 - ramp((rate - 30) / 20);
  const sinking = spreadingCrust(20 * d, rate, 0).subsidenceM / 20000;
  const rock = 0.0038 * (n(x * 20, z * 18) - 0.5) + 0.006 * n(x * 7, z * 3);
  const relief =
    rock +
    abyssalHills(d, z, slow) / 12 -
    0.012 * gauss(z / 0.08) +
    slow * (0.014 * gauss((d - 0.32) / 0.18) - 0.031 * gauss(d / 0.184)) +
    (1 - slow) * 0.015 * gauss(d / 0.6);
  return 0.52 + (relief - sinking) * gain;
};
export const flankDistance = (rate: number, t: number) => (rate * (0.2 + t)) / 2;
export const marker = (side: number, z: number, rate: number, t: number) =>
  axisAt(z) + (side * flankDistance(rate, t)) / 20;
