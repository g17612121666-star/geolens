export const fenceX = -2.24;
// Illustrative saltation paths. The open ends let grains bypass the treatment.
export function shelter(mode: number, x: number, z: number) {
  if (!mode || Math.abs(z) > 1.42) return 0;
  const d = x - fenceX;
  if (mode === 1) return d < 0 ? 0 : Math.max(0, 1 - d / 1.8);
  return Math.max(0, Math.min(1, (d + 0.32) * 2, (2.2 - d) * 1.3));
}
export function drift(mode: number, x: number, z: number) {
  const edge = Math.max(0, Math.min(1, (1.48 - Math.abs(z)) * 6));
  const d = x - fenceX - 0.15;
  return mode === 1 ? 0.085 * edge * Math.exp((-d * d) / 0.075) : 0;
}
