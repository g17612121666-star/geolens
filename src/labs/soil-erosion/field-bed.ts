import { gauss, ramp } from "../shared/shores.ts";
import { landscapeNoise as noise } from "../shared/landscape-noise.ts";
export const slope = (z: number) => 0.36 - 0.12 * z;
export const centre = (p: number) => (p === 0 ? -1.09 : 1.09);
export function groove(z: number, k: number) {
  const trunk =
    (k < 0 ? -0.43 : 0.43) + 0.1 * Math.sin(z * 3 + k / Math.abs(k)) + 0.028 * Math.sin(z * 9);
  return trunk + Math.sign(k) * (Math.abs(k) === 1 ? -0.25 : 0.29) * (1 - ramp((z + 1.25) / 2.8));
}
export function incision(dx: number, z: number) {
  let d = 1;
  for (const k of [-2, -1, 1, 2]) d = Math.min(d, Math.abs(dx - groove(z, k)));
  return gauss(d / (0.044 + 0.034 * ramp((z + 2) / 4)));
}
export function hillside(loss: number[], time: number, wind: boolean, covered: boolean) {
  return (x: number, z: number) => {
    const p = Number(x > 0),
      dx = x - centre(p);
    const rough = 0.028 * (noise(x * 14, z * 16) - 0.5) + 0.014 * (noise(x * 32, z * 34) - 0.5);
    if (Math.abs(dx) > 1 || Math.abs(z) > 2)
      return (
        slope(z) +
        rough +
        0.53 * ramp((-z - 1.94) / 0.81) * noise(x * 2, z * 2) +
        0.27 * ramp(Math.abs(x) - 2.06) * noise(x * 4, z * 3)
      );
    const cut = wind
      ? 0
      : incision(dx, z) * (0.044 + 0.052 * time) * (p && covered ? 0.1 : 1) * ramp(time * 8);
    return slope(z) + rough - loss[p] - cut;
  };
}
