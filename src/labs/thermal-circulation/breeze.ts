import { coastalContrast } from "../../lib/circulation-science.ts";
import { landscapeNoise as n } from "../shared/landscape-noise.ts";
import { gauss, ramp } from "../shared/shores.ts";
export const shoreline = (z: number) =>
  -0.58 + 0.53 * Math.sin(1.55 * z) + 0.098 * Math.sin(z * 5.3);
export function harbor(x: number, z: number, coast: boolean, urban: boolean) {
  const d = coast ? x - shoreline(z) : 1;
  const edge = urban ? ramp((Math.abs(x) - 1.33) / 1.6) : ramp((x - 1.54) / 1.58);
  const hill = 0.11 + 0.75 * n(2 * x, z * 1.7) + 0.18 * n(x * 6, z * 6);
  return (
    -0.24 +
    0.34 * ramp((d + 0.6) / 0.88) +
    0.039 * n(x * 4, z * 5) +
    edge * hill +
    0.22 * gauss((z + 1.95) / 0.62) * ramp(d)
  );
}
export function breeze(hour: number, urban: boolean, coast: boolean) {
  const c = coastalContrast(hour, urban, coast);
  const sign = Math.abs(c.contrast) < 0.05 ? 0 : Math.sign(c.contrast);
  return { ...c, sign, day: ramp((Math.sin(((hour - 6) / 12) * Math.PI) + 0.2) / 0.42) };
}
