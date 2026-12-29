import { landscapeRandom as random, landscapeNoise as n } from "../shared/landscape-noise.ts";
export function season(t: number) {
  const thaw = t < 0.4 ? 0.7 * Math.sqrt(t / 0.4) : t < 0.55 ? 0.7 : 0;
  const freeze = t < 0.4 || t >= 0.55 ? 0 : (0.7 * (t - 0.4)) / 0.15;
  return { thaw, freeze, winter: t >= 0.55 };
}
export const fissure = (z: number) => 0.19 * Math.sin(2 * z - 2) + 0.06 * Math.sin(6 * z - 6);
export const wedgeWidth = (growth: number, d: number) =>
  (0.1 + 0.8 * growth) * Math.max(0, 1 - Math.max(0, d - 0.7) / 3.94);
// Gap between the two nearest seeds locates a polygon boundary even at three-way joins.
export function tundraEdge(x: number, z: number) {
  const a = x * 1.12 + 0.12 * n(x * 6, z * 6),
    b = z * 1.12 + 0.14 * n(x * 5, z * 5);
  let first = 9,
    second = 9;
  for (let i = Math.floor(a) - 1; i <= Math.floor(a) + 1; i++)
    for (let j = Math.floor(b) - 1; j <= Math.floor(b) + 1; j++) {
      const k = 431 * i + 67 * j + 7381;
      const d = Math.hypot(a - i - 0.18 - 0.64 * random(k), b - j - 0.18 - 0.64 * random(k + 8));
      if (d < first) {
        second = first;
        first = d;
      } else second = Math.min(second, d);
    }
  return (second - first) * 0.5;
}
