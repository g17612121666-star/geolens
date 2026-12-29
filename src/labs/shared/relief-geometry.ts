import * as T from "three";
import { landscapeNoise as n, landscapeRandom as rand } from "./landscape-noise.ts";
export type XYZ = [number, number, number];
export const smooth = (a: number, b: number, x: number) => T.MathUtils.smoothstep(x, a, b);
export const range = (count: number) => Array.from({ length: count }, (_, i) => i / (count - 1));
export type Ground = (x: number, z: number) => number;
export type Surface = (u: number, v: number, c: T.Color) => XYZ;

// Map a parametric patch to 3D, retaining normals along its curved banks.
export function patch(nx: number, nz: number, point: Surface) {
  const g = new T.PlaneGeometry(1, 1, nx, nz),
    p = g.attributes.position;
  const c = new T.Color(),
    colors = new Float32Array(p.count * 3);
  for (let j = 0, k = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++, k++) {
      const [x, y, z] = point(i / nx, j / nz, c);
      p.setXYZ(k, x, y, z);
      c.toArray(colors, 3 * k);
    }
  g.setAttribute("color", new T.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}
type Habitat = {
  height: Ground;
  paint: (x: number, z: number, h: number, c: T.Color) => void;
  plant?: Ground;
  length?: number;
  width?: number;
  count?: number;
  resolution?: number;
  cut?: boolean;
  size?: number;
};
// Vary the planform with ridgelines. The two end rows taper away from the
// measured profile, leaving the centre free for the actual landform.
export function wild({
  height,
  paint,
  plant,
  length = 3,
  width = 2,
  count = 2500,
  resolution = 192,
  cut = false,
  size = 0.046,
}: Habitat) {
  const edge = (x: number, side: number) =>
    width *
    (0.85 + 0.2 * n(x * 1.8, side * 4)) *
    Math.pow(Math.max(0.001, 1 - (x / length) ** 4), 0.29);
  const rows = Math.round(((resolution * width) / length) * 1.12);
  const geometry = patch(resolution, rows, (u, v, c) => {
    const x = length * (2 * u - 1),
      a = cut ? v - 1 : 2 * v - 1,
      z = a * edge(x, Math.sign(a)),
      h = height(x, z);
    paint(x, z, h, c);
    const shade = 0.78 + 0.25 * n(x * 8, z * 9) + 0.18 * n(x * 38, z * 38);
    c.multiplyScalar(shade * (1 - 0.32 * smooth(0.93, 1, Math.abs(a))));
    return [x, h, z];
  });
  const trees: XYZ[] = [],
    sizes: number[] = [];
  if (plant)
    for (let i = 0; i < count; i++) {
      const x = length * (rand(i + 7) * 1.94 - 0.97),
        z = width * (rand(i + 3123) * 2 - 1);
      if (
        (cut && z > -0.035) ||
        Math.abs(z) > edge(x, Math.sign(z)) - 0.035 ||
        rand(i + 9872) > plant(x, z)
      )
        continue;
      const h = height(x, z);
      if (Math.abs(height(x + 0.025, z) - h) + Math.abs(height(x, z + 0.025) - h) > 0.052) continue;
      trees.push([x, h - 0.012, z]);
      sizes.push(size * (0.5 + rand(i + 16489)));
    }
  const perimeter: number[] = [];
  for (let i = 0; i <= resolution; i++) perimeter.push(i);
  for (let j = 1; j <= rows; j++) perimeter.push(j * (resolution + 1) + resolution);
  if (!cut) for (let i = resolution - 1; i >= 0; i--) perimeter.push(rows * (resolution + 1) + i);
  const left = range(rows + 1).map((_, j) => (rows - j) * (resolution + 1));
  if (!cut) perimeter.push(...left.slice(1));
  const wall = (indices: number[]) =>
    patch(indices.length - 1, 5, (u, v, c) => {
      const k = indices[Math.round(u * (indices.length - 1))],
        p = geometry.attributes.position;
      const x = p.getX(k),
        z = p.getZ(k);
      c.set("#514537")
        .lerp(new T.Color("#a58765"), 0.25 + 0.25 * n(x * 9 + z * 8, v * 4))
        .multiplyScalar(0.42 + v * 0.55);
      return [x * (0.945 + 0.055 * v), -0.2 + (p.getY(k) + 0.2) * v, z * (0.945 + 0.055 * v)];
    });
  return {
    geometry,
    trees,
    sizes,
    skirts: cut ? [wall(perimeter), wall(left)] : [wall(perimeter)],
  };
}
