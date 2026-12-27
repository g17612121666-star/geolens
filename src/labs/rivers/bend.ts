import { CatmullRomCurve3, Vector3 } from "three";

export function bend(stage: number, q: number) {
  const neck = stage === 0 ? 0.81 : 0.28,
    cutoff = stage === 2;
  const path = (pts: number[][]) =>
    new CatmullRomCurve3(pts.map(([x, z]) => new Vector3(x, 0.008, z)));
  const left = [
      [-3.1, 0.4],
      [-2, 0.82],
      [-1.25, 1.04],
    ],
    right = left.map(([x, z]) => [-x, z]).reverse();
  const loop = path([
    [-neck, 0.55],
    [-1.1, -0.52],
    [-0.82, -1.14],
    [0, -1.4],
    [0.82, -1.14],
    [1.1, -0.52],
    [neck, 0.55],
  ]);
  const stream = path([
    ...left,
    ...(cutoff ? [[0, 0.97]] : loop.points.map((p) => [p.x, p.z])),
    ...right,
  ]);
  // Spatial buckets keep terrain sampling local even where the loop doubles back.
  const bins = new Map<number, Vector3[]>();
  const key = (x: number, z: number) => Math.floor(2 * x) * 100 + Math.floor(2 * z);
  for (const curve of cutoff ? [stream, loop] : [stream]) {
    for (const p of curve.getPoints(480)) {
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const k = key(p.x, p.z) + i * 100 + j;
          if (!bins.has(k)) bins.set(k, []);
          bins.get(k)!.push(p);
        }
    }
  }
  const radius = 0.105 + 0.035 * q;
  function height(x: number, z: number) {
    let d = 0.25;
    const points = bins.get(key(x, z));
    if (points) for (const p of points) d = Math.min(d, (x - p.x) ** 2 + (z - p.z) ** 2);
    const bank = Math.sqrt(d) - radius;
    const terrace = 0.23 * Math.exp(-((x - 2.32) ** 2 + (z + 0.86) ** 2) * 1.6);
    return Math.min(
      0.085 + terrace + 0.012 * Math.sin(5 * x + z) * Math.sin(6 * z),
      Math.max(-0.09, bank * 0.82),
    );
  }
  return { height, stream, loop };
}
