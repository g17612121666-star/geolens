import { landscapeNoise as n } from "../shared/landscape-noise.ts";
export const bend = -0.7;
export const north = (x: number) => bend + 0.205 * Math.sin(x * 2.4) + 0.064 * Math.sin(x * 6.2);
export const east = (x: number) => 0.59 - 0.083 * x;
export const south = (z: number) => 0.25 * Math.sin(3 * (z - bend)) + 0.18 * (z - bend);
export const lower = (z: number) => 0.59 - 0.186 * (z - bend);
export const heads = [0.49, -0.26, bend];
export function drainage(stage: number, x: number, z: number) {
  const r = n(x * 2.1, z * 2.1),
    b = n(x * 7, z * 6);
  const a = Math.abs(z - north(x)),
    d = Math.hypot(x - south(Math.max(heads[stage], z)), Math.min(0, z - heads[stage]));
  const width = stage === 2 && x > 0.13 ? 0.034 : 0.095;
  const banks = (v: number, w: number) =>
    Math.max(-0.026, Math.min(0.13, (v - w) * 0.7)) + Math.max(0, v - 0.23) * (0.19 + 0.2 * r);
  const abandoned =
    stage === 2 && x > 0.045 && x < 0.62 ? 0.05 * Math.sin((Math.PI * (x - 0.045)) / 0.575) : 0;
  const bed = Math.min(
    east(x) + banks(a, width) + abandoned,
    lower(Math.max(heads[stage], z)) + banks(d, stage === 2 ? 0.119 : 0.067),
  );
  const high = Math.min(1, Math.min(a, d) * 1.32);
  const base = Math.min(east(x), lower(Math.max(heads[stage], z)));
  const weight = 1 - 0.74 * Math.min(1, Math.max(0, (Math.abs(z) - 1.12) / 0.85));
  const hill =
    0.75 *
    high *
    high *
    (0.23 * r +
      0.08 * b +
      0.042 * n(x * 18, z * 18) +
      0.14 * Math.abs(Math.sin(3 * x + 2 * z + r)));
  return (
    bed - (bed - base) * Math.min(1, Math.min(a, d) * 2) * (1 - weight) + hill * weight + 0.006 * b
  );
}
