import { COAST, HALF, FLOOD_ROWS, FLOOD_STEPS, connectedFlood, floorMetres } from "./coast.ts";
import { gauss, ramp, clamp } from "../shared/shores.ts";
import { landscapeNoise as n } from "../shared/landscape-noise.ts";
// Bend the original alongshore sections around a sheltered embayment.
// Each cross-shore coordinate is still evaluated on the model dune grid.
export const shore = (x: number) =>
  1.18 - 1.54 * gauss(x / 1.74) + 0.17 * Math.sin(4 * x) + 0.06 * Math.sin(9 * x);
export const inland = (x: number, z: number) => (shore(x) - z) / 2.33;
export const baseMetres = (x: number, z: number, d: number) =>
  floorMetres(COAST + inland(x, z), (x * HALF) / 3.7, d);
export function bayGround(x: number, z: number, depth: number) {
  const cross = inland(x, z);
  const high = ramp((Math.abs(x) - 1.99) / 0.7) * ramp((cross - 0.08) / 0.47);
  return baseMetres(x, z, depth) + high * (4 + 15 * n(x * 1.8, z * 1.8) + 3 * n(x * 9, z * 9));
}
export function floodMap(level: number, depth: number) {
  const { wet, width } = connectedFlood(level, depth);
  const visible = (x: number, z: number) => {
    const q = inland(x, z);
    if (q < -0.08) return true;
    const i = Math.round(FLOOD_STEPS * clamp((q + 0.08) / 1.08));
    const j = Math.round(FLOOD_ROWS * clamp(0.5 + x / 7.4));
    return !!wet[j * width + i];
  };
  return visible;
}
