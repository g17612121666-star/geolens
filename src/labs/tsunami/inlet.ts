import { gauss, ramp } from "../shared/shores.ts";
import { landscapeNoise as n } from "../shared/landscape-noise.ts";
export function shoreBed(x: number, z: number) {
  const d = -z - 0.38 + 0.19 * Math.cos(x * 3) + 0.05 * Math.sin(x * 8);
  const ridge = ramp((Math.abs(x) - 1.38) / 1.32) * ramp((d + 1.16) / 1.18);
  const bay =
    0.126 * d +
    0.038 * (n(6 * x, z * 5) - 0.5) -
    0.092 * gauss((x - 0.14 * Math.sin(z * 4)) / 0.27);
  return Math.max(-0.27, bay + ridge * (0.48 + 0.57 * n(x * 2, z * 2) + 0.16 * n(x * 8, z * 6)));
}
// One possible leading trough followed by a surge, on a separate local clock.
export function shoreSequence(t: number) {
  return (x: number, z: number) => {
    const delay = 0.037 * (1 - z) + 0.012 * Math.abs(x);
    const u = t - delay;
    return -0.114 * gauss((u - 0.19) / 0.108) + 0.204 * gauss((u - 0.535) / 0.161);
  };
}
