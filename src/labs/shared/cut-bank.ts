import type { Color } from "three";
import { patch, type Ground, type XYZ } from "./relief-geometry.ts";
import { landscapeNoise as n } from "./landscape-noise.ts";
// A straight sampling face at z=1. The back curves around the study site.
export function bank(
  span: number,
  depth: number,
  floor: number,
  ground: Ground,
  paint: (x: number, z: number, y: number, c: Color) => void,
  face: (x: number, z: number, d: number, c: Color, y: number) => void,
) {
  const point = (u: number, v: number): [number, number] => [
    span * (2 * u - 1) * Math.sqrt(1 - 0.94 * (1 - v) ** 2),
    1 - depth * (1 - v),
  ];
  const geometry = patch(196, 106, (u, v, c) => {
    const [x, z] = point(u, v),
      y = ground(x, z);
    paint(x, z, y, c);
    c.multiplyScalar(0.76 + 0.29 * n(9 * x, 10 * z) + 0.22 * n(42 * x, z * 34));
    return [x, y, z];
  });
  const side = (a: number, b: number, count: number) => {
    // Each vertical column shares one elevation across all section samples.
    const samples = Array.from({ length: count + 1 }, (_, i) => {
      const u = i / count;
      const [x, z] = a === 0 ? point(u, b) : point(b, u);
      return [x, z, ground(x, z)];
    });
    return patch(count, 112, (u, v, c) => {
      const [x, z, h] = samples[Math.round(u * count)],
        y = floor + (h - floor) * v;
      face(x, z, h - y, c, y);
      c.multiplyScalar(
        0.51 + 0.29 * v + 0.28 * n(14 * x + z * 13, 18 * y) + 0.25 * n(x * 42 + z * 33, 37 * y),
      );
      return [x, y, z];
    });
  };
  const skirts = [
    side(0, 1, 304),
    side(0, 0, 64),
    side(1, 0, 88),
    side(1, 1, 88),
    patch(4, 80, (u, v, c) => {
      const [x, z] = point(u, v);
      c.set("#685640");
      return [x, floor, z];
    }),
  ];
  return { geometry, skirts, trees: [] as XYZ[], sizes: [] as number[] };
}
