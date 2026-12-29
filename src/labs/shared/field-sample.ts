import type { Color } from "three";
import { patch, type XYZ, type Ground } from "./relief-geometry.ts";
import { landscapeRandom as random, landscapeNoise as n } from "./landscape-noise.ts";
type Tint = (x: number, z: number, y: number, c: Color, top: number) => void;
// Rounded corners stop short of the two central transects.
export function samplePoint(u: number, v: number, w: number, d: number): [number, number] {
  const x = u * 2 - 1,
    z = v * 2 - 1,
    k = (1 + 3.25 * (x * z) ** 6) ** (-1 / 12);
  return [x * w * k, z * d * k];
}
export function sampleLand(
  w: number,
  d: number,
  base: number,
  height: Ground,
  paint: Tint,
  face: Tint,
  plant?: Ground,
  res = 172,
) {
  const rows = Math.round(0.79 * res);
  const geometry = patch(res, rows, (u, v, c) => {
    const [x, z] = samplePoint(u, v, w, d),
      y = height(x, z);
    paint(x, z, y, c, y);
    return [x, y, z];
  });
  const skirts = [0, 1, 2, 3].map((side) => {
    const count = side % 2 ? rows : res;
    const edge = Array.from({ length: count + 1 }, (_, i) => {
      const u = i / count;
      const [x, z] = samplePoint(
        side % 2 ? Number(side === 1) : u,
        side % 2 ? u : Number(side === 0),
        w,
        d,
      );
      return [x, z, height(x, z)];
    });
    return patch(count, 84, (u, v, c) => {
      const [x, z, top] = edge[Math.round(u * count)];
      const y = base + (top - base) * v;
      face(x, z, y, c, top);
      c.multiplyScalar(0.63 + 0.27 * v + 0.15 * n(27 * (x + z), y * 24));
      return [x, y, z];
    });
  });
  skirts.push(
    patch(48, 48, (u, v, c) => {
      const [x, z] = samplePoint(u, v, w, d);
      c.set("#52453d");
      return [x, base, z];
    }),
  );
  const trees: XYZ[] = [],
    sizes: number[] = [];
  if (plant)
    for (let i = 1; i <= 4400; i++) {
      const [x, z] = samplePoint(
        0.02 + 0.96 * random(i + 415),
        0.02 + 0.96 * random(i + 6808),
        w,
        d,
      );
      if (random(i + 12200) >= plant(x, z)) continue;
      const y = height(x, z);
      if (Math.abs(y - height(x + 0.022, z + 0.022)) > 0.09) continue;
      trees.push([x, y - 0.006, z]);
      sizes.push(0.025 + 0.03 * random(i + 18520));
    }
  return { geometry, skirts, trees, sizes };
}
