// Distances in km. The 35 km crust is a continental reference, not a global mean.
export const R = 6371;
export const bounds = [0, 35, 2891, 5150, R];
export const targets = [17, 1500, 4000, 5800];
const geotherm = [
  [0, 15],
  [35, 500],
  [100, 1300],
  [410, 1500],
  [660, 1900],
  [2700, 2500],
  [2891, 3800],
  [5150, 5300],
  [6371, 5400],
];
export function probe(km: number) {
  const depth = Math.min(R, Math.max(0, km));
  const layer = bounds.slice(1, -1).filter((b) => depth >= b).length;
  const end = geotherm.findIndex((p) => p[0] >= depth);
  const [a, low] = geotherm[Math.max(0, end - 1)],
    [b, high] = geotherm[end];
  return {
    layer,
    depth,
    temp: depth === 0 ? 15 : Math.round(low + ((high - low) * (depth - a)) / (b - a)),
  };
}
// A continuous piecewise linear map keeps the core boundaries fixed when
// enlarging the crust. The inverse is also used by the picking tool.
export function surfaceDepth(d: number, real: boolean) {
  if (real || d >= 2891) return d;
  return d <= 35 ? 4 * d : 140 + ((d - 35) * (2891 - 140)) / (2891 - 35);
}
export function physicalDepth(d: number, real: boolean) {
  if (real || d >= 2891) return d;
  return d <= 140 ? d / 4 : 35 + ((d - 140) * (2891 - 35)) / (2891 - 140);
}

export type RayPoint = { x: number; y: number; seconds: number };
// Spherical Snell invariant p = r sin(i) / v. Piecewise uniform illustrative
// velocities in km/s, not a travel-time inversion. S terminates at the CMB.
export function traceRay(shear: boolean, oblique: boolean) {
  const speeds = shear ? [3.5, 4.6, 5.8, 7.1] : [6.3, 8.1, 10.2, 12.9, 9.3, 11.1];
  const edges = [0, 35, 410, 660, 2891, 5150, R];
  const p = shear ? 405 : oblique ? 239 : 88;
  const path: RayPoint[] = [{ x: 0, y: R, seconds: 0 }];
  let angle = 0,
    seconds = 0;
  for (let i = 0; i < speeds.length; i++) {
    const outer = R - edges[i],
      b = p * speeds[i],
      inner = Math.max(b, R - edges[i + 1]);
    angle += Math.acos(b / outer) - Math.acos(b / inner);
    seconds += (Math.sqrt(outer ** 2 - b ** 2) - Math.sqrt(inner ** 2 - b ** 2)) / speeds[i];
    path.push({
      x: (shear ? -1 : 1) * inner * Math.sin(angle),
      y: inner * Math.cos(angle),
      seconds,
    });
    if (inner === b) break;
  }
  if (!shear) {
    for (let i = path.length - 2; i >= 0; i--) {
      const q = path[i],
        a = 2 * angle - Math.atan2(q.x, q.y),
        r = Math.hypot(q.x, q.y);
      path.push({ x: r * Math.sin(a), y: r * Math.cos(a), seconds: 2 * seconds - q.seconds });
    }
  }
  return path;
}
export function along(path: RayPoint[], seconds: number) {
  const i = path.findIndex((p) => p.seconds >= seconds);
  if (i <= 0) return path[i === 0 ? 0 : path.length - 1];
  const a = path[i - 1],
    b = path[i],
    u = (seconds - a.seconds) / (b.seconds - a.seconds);
  return { x: a.x + u * (b.x - a.x), y: a.y + u * (b.y - a.y), seconds };
}

export const palette = ["#a29075", "#954125", "#ffc151", "#ffffdb"];
export const traces = [traceRay(false, false), traceRay(false, true), traceRay(true, false)];
export function moments(oblique: boolean) {
  const p = traces[+oblique],
    duration = p[p.length - 1].seconds;
  return [
    0.12,
    p[4].seconds / duration,
    traces[2][4].seconds / duration,
    p[p.length - 5].seconds / duration,
  ];
}
