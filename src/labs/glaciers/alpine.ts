import { landscapeNoise as n } from "../shared/landscape-noise.ts";
const sat = (t: number) => Math.max(0, Math.min(1, t));
export const axis = (x: number) => 0.27 * Math.sin(1.47 * x) + 0.09 * Math.cos(2.5 * x);
export const bed = (x: number) => 0.09 + 0.108 * (3 - x) + 0.37 / (1 + Math.exp(5 * (x + 0.45)));
export const span = (x: number) =>
  0.4 + 0.35 * Math.exp(-((x + 1.9) ** 2) / 0.56) + 0.065 * Math.sin(4 * x);
export function alpine(x: number, z: number) {
  const d = Math.abs(z - axis(x)),
    a = d / span(x);
  const ribs = 1 - Math.abs(2 * n(3 * x + z, 2 * z) - 1);
  const crag =
    0.41 * n(1.7 * x, z * 2) + 0.14 * ribs + 0.09 * n(x * 10, z * 8) + 0.045 * n(x * 24, z * 26);
  const wall = sat((a - 0.8) * 0.85);
  const peaks =
    0.15 + 0.78 * Math.exp(-((x + 1.56) ** 2) / 2.85) + 0.4 * Math.exp(-((x - 0.78) ** 2) / 0.46);
  const ridge = sat((d - 0.22) / 1.18) * (0.3 + crag * 1.5);
  const moraine =
    0.1 * Math.exp(-((a - 1.02) ** 2) / 0.025) +
    0.084 * Math.exp(-((x - 2.61 + 0.32 * d * d) ** 2) / 0.009) * sat(d * 8);
  return (
    bed(x) +
    peaks *
      (0.18 * wall + ridge) *
      (1 - 0.83 * sat((Math.abs(z) - 1.2 - 0.2 * Math.sin(x * 4)) / 0.61)) +
    0.05 * crag +
    moraineRelief(moraine, x, z) -
    0.042 * Math.exp(-((d / 0.115) ** 2))
  );
}
function moraineRelief(h: number, x: number, z: number) {
  return h * (0.48 + 0.6 * n(29 * x, 29 * z));
}
export function icePoint(x: number, lane: number, end: number): [number, number, number] {
  const taper = Math.sqrt(sat((end - x) / 0.31) * sat((x + 2.85) / 0.23));
  const z = axis(x) + lane * span(x) * taper;
  const crease = Math.pow(
    Math.max(0, Math.sin(42 * x + 2 * lane * lane + 3 * n(x * 15, lane * 3))),
    8,
  );
  const h =
    bed(x) +
    (0.25 + 0.18 * sat((0.6 - x) / 2.3)) * (1 - 0.31 * lane * lane) * taper +
    0.025 * n(x * 9, lane * 7) -
    0.045 * crease * taper;
  return [x, h, z];
}

// Fixed-distance particle paths prevent the receding margin from dragging
// markers uphill. Only the markers still inside the current tongue are shown.
export function markerPosition(t: number, index: number) {
  const row = index % 3;
  return -2.71 + 5.02 * ((t * (row === 1 ? 1.35 : 1.07) + index / 12) % 1);
}
