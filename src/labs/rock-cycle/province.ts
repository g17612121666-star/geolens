import { landscapeNoise as noise } from "../shared/landscape-noise.ts";
const { sin, cos, exp, hypot, max, min } = Math;
export const F = 1.55,
  B = -2.18,
  W = 3.55;
export const sat = (x: number) => max(0, min(x, 1));
const bell = (x: number) => exp(-x * x);
export const river = (x: number) => 0.58 + 0.18 * sin(4 * x) + 0.085 * cos(8 * x);
export const water = (x: number) => 0.025 + 0.066 * (2 - x) + 0.095 * min(1.48, max(0, -x)) ** 2;
export const width = (x: number) => 0.061 + 0.015 * (x + 1.5) + 0.1 * sat((x - 1.35) * 1.6);
export function relief(x: number, z: number) {
  const d = hypot(x + 2.18, z + 0.28),
    phi = Math.atan2(z + 0.28, x + 2.18);
  const a = noise(x * 3, z * 3),
    b = noise(x * 9, z * 9),
    c = noise(x * 23, z * 23);
  const cone = max(
    0,
    1.62 -
      1.22 * d +
      min(0.16, d) * (0.37 * sin(17 * phi + 2 * a) + 0.23 * cos(33 * phi) + 0.22 * sin(9 * phi)) -
      0.31 * bell(d / 0.19),
  );
  const ridge =
    bell((z + 0.83 + 0.19 * sin(4 * x)) / 0.73) *
    bell((x + 0.06) / 1.62) *
    (0.83 + 0.52 * a + 0.32 * b + 0.12 * c);
  const valley = hypot(z - river(x), max(-1.48 - x, 0));
  const plain = water(x) + (0.036 + 0.065 * a + 0.04 * b + 0.025 * c) * sat((2.14 - x) * 0.9);
  const inland = plain + max(ridge, cone) + 0.07 * bell((x + 0.4) / 1.1) * a;
  const incise = sat((valley - width(x) * 0.77) / (0.26 + 0.27 * max(0, -x)));
  const bed = water(x) - 0.023 + 0.019 * sat(valley / width(x));
  const bank = bed + (inland - bed) * incise;
  return (
    bank * (1 - sat((x - 1.92 + 0.06 * sin(7 * z) + 0.035 * b) * 3.1)) +
    (-0.12 - 0.24 * (x - 2.2) + 0.04 * a) * sat((x - 1.92 + 0.06 * sin(7 * z) + 0.035 * b) * 3.1)
  );
}
export const nodes = [
  [-0.82, -0.34],
  [2.42, -0.89],
  [0.65, -1.52],
  [2.22, -0.12],
  [-2.18, -1.46],
];
export const routes = [
  [4, 0],
  [0, 3],
  [1, 3],
  [2, 3],
  [3, 1],
  [0, 2],
  [1, 2],
  [0, 4],
  [1, 4],
  [2, 4],
];
export function pathFor(k: number) {
  const [a, b] = routes[k],
    start = nodes[a],
    end = nodes[b];
  const via = [
    [
      [-2.03, -1],
      [-1.73, -0.77],
      [-1.4, -0.61],
    ],
    [],
    [],
    [],
    [
      [2.65, -0.38],
      [2.8, -0.68],
    ],
    [
      [-0.57, -0.92],
      [-0.1, -1.36],
    ],
    [
      [1.91, -1.04],
      [1.27, -1.3],
    ],
    [
      [-1.05, -1.15],
      [-1.48, -1.72],
    ],
    [
      [1.6, -1.27],
      [0.43, -1.78],
      [-1.15, -1.83],
    ],
    [
      [-0.27, -1.78],
      [-1.18, -1.83],
    ],
  ][k];
  if (b === 3) {
    const from = [-0.82, 1.24, 0.37][a];
    const surface = Array.from({ length: 41 }, (_, i) => {
      const x = from + ((2.03 - from) * i) / 40;
      return [x, relief(x, F) + 0.035];
    });
    return [start, ...surface, end];
  }
  return [start, ...via, end];
}
export const depthY = (pressure: number) => (((-pressure * 1e6) / (2800 * 9.81)) * -B) / 60;
export const isotherm = (x: number, temp: number) =>
  ((-(temp - 15) / (19 + 23 * bell((x + 2.18) / 1.02))) * -B) / 60;
