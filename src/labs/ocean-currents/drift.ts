import * as T from "three";
import type { SUBTROPICAL_GYRES } from "../../lib/ocean-circulation-science.ts";
export type BasinData = (typeof SUBTROPICAL_GYRES)[number];
const rad = Math.PI / 180;
// North up, continuous longitude even in the two Pacific views.
export function reach(g: BasinData) {
  const lon = g.route.map((w) => w[1]),
    lat = g.route.map((w) => w[0]);
  const west = Math.min(...lon) - 11,
    east = Math.max(...lon) + 11,
    south = Math.min(...lat) - 10,
    north = Math.max(...lat) + 10;
  const center = (east + west) / 2,
    mid = (north + south) / 2;
  // Keep the widest swaths within 90° of arc so Pacific coasts remain visible.
  // This affects the relief view only. Travel times use unprojected coordinates.
  const bend = Math.min(1, 90 / (east - west));
  const radius = 3 / Math.sin(((east - west) * rad * bend) / 2);
  function point(y: number, x: number, lift = 0) {
    const a = (x - center) * rad * bend,
      b = (mid + (y - mid) * Math.sqrt(bend)) * rad,
      r = radius + lift;
    return new T.Vector3(
      r * Math.sin(a) * Math.cos(b),
      r * Math.sin(b),
      r * Math.cos(a) * Math.cos(b),
    )
      .applyAxisAngle(new T.Vector3(1, 0, 0), mid * rad)
      .sub(new T.Vector3(0, 0, radius * 0.75));
  }
  return { west, east, south, north, point, radius };
}
// Integrate transit time on the unit sphere. Interpolate positions by travel time,
// rather than waypoint index, so a tight cluster of fixes cannot slow a fast current.
export function circuit(g: BasinData) {
  const path = g.route.slice(0, -1);
  const curve = new T.CatmullRomCurve3(
    path.map((w) => new T.Vector3(w[0], w[1], 0)),
    true,
    "catmullrom",
    0.37,
  );
  const n = path.length * 32;
  let clock = 0,
    prev = new T.Vector3();
  const samples = Array.from({ length: n + 1 }, (_, i) => {
    const k = Math.floor(i / 32) % path.length,
      a = path[k],
      b = path[(k + 1) % path.length],
      f = T.MathUtils.smoothstep(i % 32, 0, 32);
    const p = curve.getPoint(i / n),
      speed = T.MathUtils.lerp(a[2], b[2], f);
    if (i)
      clock +=
        (Math.hypot(p.x - prev.x, (p.y - prev.y) * Math.cos((rad * (p.x + prev.x)) / 2)) * rad) /
        speed;
    prev = p;
    return { lat: p.x, lon: p.y, speed, heat: T.MathUtils.lerp(a[3], b[3], f), time: clock };
  });
  function locate(time: number) {
    const t = ((time % clock) + clock) % clock;
    let lo = 0,
      hi = n;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (samples[m].time <= t) lo = m;
      else hi = m;
    }
    return lo + (t - samples[lo].time) / (samples[hi].time - samples[lo].time);
  }
  return { samples, clock, locate };
}
