export const edges = [0, 12, 50, 85, 120];
export function temp(km: number, lapse: number) {
  const trop = 15 - 12 * lapse;
  if (km <= 12) return 15 - km * lapse;
  if (km <= 20) return trop;
  if (km <= 50) return trop + ((-2 - trop) * (km - 20)) / 30;
  if (km <= 85) return -2 - (84 * (km - 50)) / 35;
  return -86 + (166 * (km - 85)) / 35;
}
export function layer(km: number) {
  return km < 12 ? 0 : km < 50 ? 1 : km < 85 ? 2 : 3;
}
export const R = 7.4;
export function radius(km: number, i: number, split: number) {
  return R + km * 0.028 + i * 0.235 * split;
}
export function plot(
  km: number,
  i: number,
  lapse: number,
  split: number,
): [number, number, number] {
  const x = (temp(km, lapse) + 13) * 0.018,
    r = radius(km, i, split);
  return [x, Math.sqrt(r * r - x * x) - R, 0.095];
}
