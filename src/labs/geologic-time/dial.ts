// Three clockwise turns. Invert arc length so the outer track never compresses time.
const end = 6 * Math.PI,
  start = 1.02,
  k = 1.57 / end;
const integral = (r: number) => (r * Math.hypot(r, k) + k * k * Math.asinh(r / k)) / (2 * k);
const origin = integral(start);
export const length = integral(start + k * end) - origin;
export function fraction(angle: number) {
  return (integral(start + k * angle) - origin) / length;
}
export function point(f: number, offset = 0): [number, number, number] {
  let lo = 0,
    hi = end;
  for (let i = 0; i < 46; i++) {
    const a = (lo + hi) / 2;
    if (fraction(a) < f) lo = a;
    else hi = a;
  }
  const angle = (lo + hi) / 2,
    r = start + k * angle + offset;
  return [r * Math.cos(angle), 0.17, r * Math.sin(angle)];
}
export function pick(x: number, z: number) {
  const a = (Math.atan2(z, x) + 2 * Math.PI) % (2 * Math.PI);
  const turn = Math.round(((Math.hypot(x, z) - start) / k - a) / (2 * Math.PI));
  return fraction(Math.min(end, Math.max(0, a + turn * 2 * Math.PI)));
}
export const turns = [0, 1, 2, 3].map((n) => fraction(n * Math.PI * 2));
