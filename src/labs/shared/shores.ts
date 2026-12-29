import * as T from "three";
import { landscapeNoise as n, landscapeRandom as r } from "./landscape-noise.ts";
import { patch, type Ground, type XYZ } from "./relief-geometry.ts";
export const clamp = (t: number) => Math.min(1, Math.max(0, t));
export const ramp = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
export const gauss = (x: number) => Math.exp(-x * x);
export const inside = (x: number, z: number) => (x / 3.51) ** 2 + (z / 2.5) ** 2 < 0.97;
export function contour(u: number, v: number): [number, number] {
  const a = 2 * u - 1,
    b = 2 * v - 1;
  const wobble = 1 + 0.052 * (n(a * 4, b * 5) - 0.48) * (a * a + b * b);
  return [
    3.7 * a * Math.sqrt(1 - 0.52 * b * b) * wobble,
    2.65 * b * Math.sqrt(1 - 0.52 * a * a) * wobble,
  ];
}
export function shoreMesh(
  height: Ground,
  paint: (x: number, z: number, y: number, c: T.Color) => void,
  plant?: Ground,
  res = 184,
) {
  const terrain = patch(res, Math.round(res * 0.74), (u, v, c) => {
    const [x, z] = contour(u, v),
      y = height(x, z);
    paint(x, z, y, c);
    c.multiplyScalar(0.73 + 0.31 * n(9 * x, 8 * z) + 0.22 * n(x * 36, z * 36));
    return [x, y, z];
  });
  const skirt = patch(4 * res, 4, (u, v, c) => {
    const i = u * 4;
    const [x, z] =
      i < 1
        ? contour(i, 0)
        : i < 2
          ? contour(1, i - 1)
          : i < 3
            ? contour(3 - i, 1)
            : contour(0, 4 - i);
    const y = height(x, z);
    c.set(y > 0 ? "#8e7350" : "#15546b").multiplyScalar(
      0.4 + 0.57 * v + 0.12 * n(x * 12 + z * 12, v * 3),
    );
    return [
      x * (0.978 + 0.022 * v),
      -0.29 + (Math.max(-0.29, y) + 0.29) * v,
      z * (0.978 + 0.022 * v),
    ];
  });
  const trees: XYZ[] = [],
    sizes: number[] = [];
  if (plant)
    for (let i = 0; i < 4800; i++) {
      const x = 7.2 * (r(i + 100) - 0.5),
        z = 5 * (r(i + 7124) - 0.5);
      if (!inside(x, z) || r(i + 14268) > plant(x, z)) continue;
      const y = height(x, z);
      if (Math.abs(y - height(x + 0.04, z + 0.03)) > 0.08) continue;
      trees.push([x, y - 0.008, z]);
      sizes.push(0.038 + 0.047 * r(i + 18012));
    }
  return { geometry: terrain, skirts: [skirt], trees, sizes };
}
