import { landscapeNoise as n } from "../shared/landscape-noise.ts";
export function crossSection(x: number) {
  const q = Math.min(1, Math.abs(x) / 3);
  return (Math.exp(-4.9 * q * q) - Math.exp(-4.9)) / (1 - Math.exp(-4.9));
}
export function mountainRange(x: number, z: number) {
  const a = Math.abs(z),
    w = Math.min(1, a * 3);
  const spur = n(x * 1.8 + 4, z * 2.1),
    b = 0.32 * Math.sin(z * 3) + 0.22 * Math.sin(z * 7);
  const rough = 0.54 * n(x * 4, z * 4) + 0.29 * n(11 * x, z * 9) + 0.17 * n(x * 23, z * 20);
  const wall =
    crossSection(x - b) * (0.39 + 0.49 * spur + 0.36 * rough + 0.25 * Math.sin(z * 9) ** 4);
  const foothill = 0.14 * rough * Math.abs(Math.cos(z * 8 + x * 1.6 + spur * 3));
  return (
    crossSection(x) * (1 - w) +
    w *
      (wall + foothill) *
      (z > 0 ? 0.65 - 0.25 * w : 1) *
      Math.min(1, Math.max(0, 1.96 - a) * 1.45)
  );
}
