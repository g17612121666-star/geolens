import { landscapeNoise as n } from "../shared/landscape-noise.ts";
import { ramp, gauss } from "../shared/shores.ts";
export const hinge = -0.63;
export const faultOffset = (side: number, t: number) => side * (t - 0.5) * 1.18;
export const axis = (z: number) => 0.21 * Math.tanh(z * 12) + 0.04 * Math.sin(z * 7);
export function slab(x: number) {
  const d = x - hinge;
  return d <= 0 ? -0.58 - 0.43 * gauss(d / 0.45) : -1.01 - 0.27 * d - 0.115 * d * d;
}
export function margin(kind: number, x: number, z: number) {
  const f = n(3 * x, 3 * z) - 0.5,
    g = n(12 * x, 12 * z) - 0.5;
  if (kind === 0) {
    const d = x - axis(z);
    return (
      -0.68 +
      0.83 * Math.exp(-Math.abs(d) * 1.12) -
      0.29 * gauss(d / 0.123) +
      0.17 * f +
      0.096 * g +
      0.058 * Math.cos(22 * d + f * 4)
    );
  }
  if (kind === 1) {
    if (x <= hinge) return slab(x) + (0.06 * f + 0.035 * g) * ramp((hinge - x) * 3);
    const arc = Math.hypot(x - 1.12 - 0.13 * Math.sin(3 * z), z - Math.round(z / 1.1) * 1.1);
    const cone = 0.89 * Math.max(0, 1 - arc / 0.63) ** 1.55 - 0.18 * gauss(arc / 0.062);
    return (
      -1.01 +
      ramp((x - hinge) / 1.17) *
        (1.21 + cone + 0.23 * gauss((x - 1.15) / 0.87) + 0.28 * f + 0.115 * g)
    );
  }
  const ridge = 0.48 * gauss((Math.abs(x) - 1.68 - 0.23 * Math.sin(z * 2)) / 0.59);
  const stream = gauss((z - 0.2 * Math.sin(x * 3)) / 0.083);
  return (
    0.17 + ridge * (1 + 0.88 * f) + 0.11 * f + 0.058 * g - 0.112 * stream - 0.065 * gauss(x / 0.075)
  );
}
