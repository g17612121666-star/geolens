import { landscapeNoise as n } from "./landscape-noise.ts";
import { gauss, ramp } from "./shores.ts";
export type BasinKind = "rain" | "alpine" | "storm";
export const axis = (z: number, k: BasinKind) =>
  (k === "rain" ? 0.86 : k === "alpine" ? 0.41 : 0.62) *
  Math.sin(2.04 * z + 0.72) *
  Math.cos(0.55 * z);
export const grade = (z: number) => 0.03 + 0.56 * Math.pow(Math.max(0, (2.69 - z) / 5.38), 1.62);
export const halfWidth = (q: number) => 0.064 + 0.326 * Math.sqrt(Math.max(0, Math.min(1, q)));
export function valleyBed(x: number, z: number, k: BasinKind) {
  const d = Math.abs(x - axis(z, k)),
    u = ramp((d - 0.26) / 1.84);
  const hills =
    (0.27 + 0.98 * gauss((z + 1.34) / 1.55)) * (k === "alpine" ? 1.26 : k === "rain" ? 0.92 : 1.19);
  const spur = n(x * 1.97, z * 1.8) + 0.35 * n(x * 4, z * 5) + 0.09 * n(x * 14, z * 12);
  return (
    grade(z) +
    0.082 * ramp(d / 0.51) +
    u * hills * (0.2 + spur * 0.83) +
    0.036 * n(x * 11, z * 12) * ramp(d / 0.57)
  );
}
