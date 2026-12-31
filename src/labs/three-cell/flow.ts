export function convergence(t: number) {
  return 10 * Math.sin(2 * Math.PI * (t - 0.218));
}
export function belt(k: number, side: number, t: number, three: boolean) {
  const inner = k === 0 ? convergence(t) : side * k * 30;
  const outer = side * (three ? (k + 1) * 30 : 90);
  const direct = k !== 1;
  return { inner, outer, direct, east: three ? (direct ? -1 : 1) : 0 };
}
// Linear tracks in latitude, wrapped longitudes. In the nonrotating
// experiment pressure gradients alone drive the equatorward return.
export function surface(b: ReturnType<typeof belt>, p: number, lon: number) {
  const d = b.direct ? 1 - p : p;
  return { lat: b.inner + (b.outer - b.inner) * (0.13 + 0.74 * d), lon: lon + 24 * p * b.east };
}
