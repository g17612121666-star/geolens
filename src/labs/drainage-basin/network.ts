// Channel topology and ridgelines adapted from Steven Earle, Physical Geology,
// Fig. 13.4, CC BY 4.0. https://opentextbc.ca/geology/chapter/13-2-drainage-basins/
// Plan coordinates use a 520 × 403 copy of that map. Heights are illustrative.
import { landscapeNoise as noise } from "../shared/landscape-noise.ts";

export type Point = [number, number];
export type XYZ = [number, number, number];
export const world = (u: number, h: number, v: number): XYZ => [
  (u - 260) / 80,
  h * 0.53,
  (v - 200) / 80,
];
export const rim: Point[] = [
  [48, 150],
  [38, 147],
  [40, 113],
  [36, 91],
  [65, 72],
  [78, 44],
  [91, 14],
  [104, 14],
  [147, 30],
  [207, 28],
  [254, 32],
  [313, 44],
  [344, 60],
  [373, 85],
  [383, 107],
  [411, 130],
  [444, 137],
  [480, 141],
  [498, 155],
  [503, 183],
  [499, 231],
  [500, 266],
  [486, 288],
  [462, 307],
  [447, 323],
  [438, 360],
  [420, 388],
  [397, 395],
  [374, 384],
  [347, 367],
  [328, 345],
  [316, 314],
  [310, 256],
  [307, 194],
  [296, 175],
  [272, 154],
  [246, 150],
  [208, 155],
  [157, 162],
  [121, 164],
  [80, 158],
  [48, 150],
];
export const tributaryRim: Point[] = [
  [348, 174],
  [363, 160],
  [390, 143],
  [415, 133],
  [444, 137],
  [480, 141],
  [498, 155],
  [503, 183],
  [499, 231],
  [500, 266],
  [486, 288],
  [462, 307],
  [430, 296],
  [401, 274],
  [383, 241],
  [366, 204],
  [348, 174],
];
// Parent nodes are shared so a tributary cannot end above or below its receiving stream.
type Node = [number, number, number];
const join: Node = [348, 174, 0.36],
  out: Node = [48, 150, 0.015];
const north: Node = [264, 95, 0.265],
  west: Node = [79, 102, 0.108],
  south: Node = [370, 278, 0.58],
  east: Node = [381, 187, 0.438],
  fork: Node = [432, 237, 0.564];
export const reaches: { nodes: Node[]; width: number }[] = [
  {
    width: 2.6,
    nodes: [
      [398, 387, 0.91],
      [398, 357, 0.837],
      [369, 337, 0.759],
      [359, 306, 0.67],
      south,
      [358, 242, 0.516],
      [353, 209, 0.44],
      join,
    ],
  },
  { width: 2.25, nodes: [[483, 180, 0.72], [468, 171, 0.679], [415, 190, 0.526], east, join] },
  {
    width: 3.7,
    nodes: [
      join,
      [325, 157, 0.33],
      [306, 132, 0.309],
      [282, 119, 0.29],
      north,
      [232, 83, 0.238],
      [196, 69, 0.21],
      [171, 71, 0.188],
      [144, 83, 0.17],
      [132, 131, 0.146],
      [119, 121, 0.139],
      [103, 120, 0.126],
      west,
      [91, 127, 0.084],
      [49, 135, 0.045],
      out,
    ],
  },
  { width: 1.8, nodes: [[106, 32, 0.39], [119, 61, 0.305], [101, 83, 0.207], west] },
  { width: 1.65, nodes: [[334, 88, 0.49], [310, 87, 0.416], [285, 100, 0.338], north] },
  { width: 1.5, nodes: [[304, 76, 0.433], [289, 91, 0.35], north] },
  {
    width: 1.95,
    nodes: [[463, 280, 0.75], [445, 260, 0.653], fork, [403, 209, 0.504], [389, 201, 0.47], east],
  },
  { width: 1.4, nodes: [[469, 229, 0.72], [454, 238, 0.648], fork] },
  {
    width: 1.55,
    nodes: [[434, 281, 0.736], [417, 271, 0.672], [410, 244, 0.594], [390, 212, 0.503], east],
  },
  { width: 1.7, nodes: [[433, 325, 0.82], [416, 297, 0.707], [392, 285, 0.631], south] },
  {
    width: 1.45,
    nodes: [
      [338, 253, 0.64],
      [346, 248, 0.58],
      [358, 242, 0.516],
    ],
  },
  {
    width: 1.45,
    nodes: [
      [335, 213, 0.55],
      [344, 209, 0.51],
      [353, 209, 0.44],
    ],
  },
  {
    width: 1.4,
    nodes: [
      [340, 268, 0.73],
      [358, 242, 0.516],
    ],
  },
];
// Smooth the map in plan only. Interpolate height monotonically to avoid upstream flow.
export function sample(nodes: Node[], t: number): Node {
  const f = Math.max(0, Math.min(1, t)) * (nodes.length - 1);
  const i = Math.min(nodes.length - 2, Math.floor(f)),
    s = f - i;
  const a = nodes[Math.max(0, i - 1)],
    b = nodes[i],
    c = nodes[i + 1],
    d = nodes[Math.min(nodes.length - 1, i + 2)];
  function tangent(k: number) {
    return (
      b[k] +
      0.5 *
        s *
        (c[k] -
          a[k] +
          s * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + s * (3 * (b[k] - c[k]) + d[k] - a[k])))
    );
  }
  return [tangent(0), tangent(1), b[2] + s * (c[2] - b[2])];
}
export function tracer(t: number, side: number) {
  return t < 0.5 ? sample(reaches[side ? 1 : 0].nodes, t * 2) : sample(reaches[2].nodes, t * 2 - 1);
}
export function position([u, v, h]: Node, offset = 0) {
  return world(u, h + offset, v);
}
export const channels = reaches.map(({ nodes, width }) => ({
  width,
  points: Array.from({ length: (nodes.length - 1) * 16 + 1 }, (_, i) =>
    sample(nodes, i / ((nodes.length - 1) * 16)),
  ),
}));

// Accumulate the nearest bed along each reach. Blend valley heights away from
// water, keeping the exact bed at its center. Outside the divide the slopes fall away.
export function terrain(u: number, v: number) {
  let edge = Infinity,
    inside = false;
  for (let i = 1; i < rim.length; i++) {
    const [a, b] = rim[i - 1],
      [c, d] = rim[i];
    const dx = c - a,
      dz = d - b;
    if (b > v !== d > v && u < a + ((v - b) * dx) / dz) inside = !inside;
    const s = Math.max(0, Math.min(1, ((u - a) * dx + (v - b) * dz) / (dx * dx + dz * dz)));
    edge = Math.min(edge, (u - a - s * dx) ** 2 + (v - b - s * dz) ** 2);
  }
  edge = Math.sqrt(edge);
  if (!inside && edge > 48) return { height: 0, bank: 100, edge, inside };
  let bank = Infinity,
    weights = 0,
    level = 0;
  for (const { points, width } of channels) {
    let ds = Infinity,
      bed = 0;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i],
        x = u - a[0],
        z = v - a[1],
        dx = b[0] - a[0],
        dz = b[1] - a[1];
      const s = Math.max(0, Math.min(1, (x * dx + z * dz) / (dx * dx + dz * dz)));
      const dist = (x - dx * s) ** 2 + (z - dz * s) ** 2;
      if (dist < ds) {
        ds = dist;
        bed = a[2] + s * (b[2] - a[2]);
      }
    }
    const w = 1 / (ds + 1) ** 1.45;
    weights += w;
    level += w * bed;
    bank = Math.min(bank, Math.sqrt(ds) - width * 1.22);
  }
  const floor = level / weights;
  const n = noise(u * 0.025, v * 0.025),
    detail = noise(u * 0.084, v * 0.084),
    rock = noise(u * 0.23, v * 0.23);
  const ridge =
    (0.46 + 0.62 * n + 0.16 * detail + 0.065 * rock) *
    Math.min(1, Math.hypot(u - 48, v - 150) / 69);
  const relief = Math.max(0, bank + 0.5);
  // Ease to a rounded crest. A steep lip here hides the receiving river.
  const ratio = relief / (relief + edge + 0.01);
  const wall = ratio * ratio * (3 - 2 * ratio);
  const valley = (1 - Math.exp(-relief / 43)) * (0.35 + 0.67 * n + 0.17 * detail + 0.08 * rock);
  const land = floor + valley + (ridge - valley) * wall * Math.min(1, relief / 14);
  const f = inside ? 1 : Math.max(0, 1 - edge / (30 + 16 * n));
  const fade = f * f * (3 - 2 * f);
  return { height: (land - 0.032 * Math.max(0, 1 - relief / 2.2)) * fade, bank, edge, inside };
}
