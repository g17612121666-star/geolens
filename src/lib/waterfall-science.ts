import { landscapeNoise as noise } from "../labs/shared/landscape-noise.ts";
import { waterfallLip } from "./fluvial-science.ts";

/**
 * The ground around a waterfall that is retreating through a resistant sandstone cap over weaker
 * mudstone (1 unit = 10 m; x runs downstream, z across). Upstream of the lip the river runs in a
 * shallow channel cut into the cap; downstream it runs along the floor of the gorge the fall has
 * left behind. The shapes are chosen to show the process; they are not a simulation.
 */

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Top of the sandstone cap: everything above it is cap rock, everything below weaker mudstone. */
export const CAP_BASE = 1.42;
/** How far the cap overhangs the undercut mudstone below the lip. */
export const OVERHANG = 0.2;

/** Height of the land surface of the plateau the river crosses. */
export const plateauHeight = (x: number, z: number) =>
  1.8 -
  0.015 * (x + 3) +
  0.035 * (noise(x * 1.3 + 2, z * 1.3) - 0.5) * smooth(0.5, 1.2, Math.abs(z));

/** Half-width of the gorge at its rim: older reaches downstream have had longer to widen. */
export function gorgeHalfWidth(x: number, progress: number) {
  const lip = waterfallLip(progress);
  return 1.09 + 0.18 * smooth(lip, lip + 3.5, x) + 0.14 * (noise(x * 1.1, 7.3) - 0.5);
}

/**
 * Signed distance from the gorge rim: negative inside the gorge. The gorge ends upstream in a
 * horseshoe-shaped head whose upstream edge is the lip.
 */
export function gorgeDistance(x: number, z: number, progress: number) {
  const d = x - waterfallLip(progress);
  const radius = 0.63,
    away = Math.max(0, Math.abs(z) - 0.43);
  const head = radius - Math.hypot(Math.min(0, d - radius), away);
  const wall =
    gorgeHalfWidth(x, progress) +
    0.17 * (noise(x * 3, z * 3) - 0.5) +
    0.066 * (noise(x * 10 + 2, z * 10) - 0.5) -
    Math.abs(z);
  return -(head + (wall - head) * smooth(0.14, 0.89, d));
}

/**
 * Cross-section of a gorge wall, by distance inward from the rim: a vertical cliff in the cap, a
 * steep face in the mudstone, then a talus apron of fallen blocks at about 35° down to the floor.
 */
export function gorgeWall(inside: number, floor: number, rim: number) {
  if (inside <= 0) return rim;
  if (inside < 0.03) return rim + (CAP_BASE - rim) * (inside / 0.03);
  const mud = (inside - 0.03) / 0.22;
  if (mud < 1) return CAP_BASE + (floor + 0.2 - CAP_BASE) * mud ** 1.25;
  const talus = Math.min(1, (inside - 0.25) / 0.34);
  return floor + 0.2 * (1 - talus) ** 1.4;
}

/** The plunge pool: a hollow scoured into the gorge floor at the foot of the fall. */
export function poolDepth(x: number, z: number, progress: number) {
  const lip = waterfallLip(progress);
  return 0.16 * Math.exp(-(((x - lip - 0.62) / 0.32) ** 2) - (z / 0.4) ** 2);
}

/** The gorge floor: falling gently downstream, with the plunge pool at the foot of the fall. */
export function gorgeFloor(x: number, z: number, progress: number) {
  const lip = waterfallLip(progress);
  return 0.38 - 0.012 * Math.max(0, x - lip) - poolDepth(x, z, progress);
}

/** Where the river runs across the plateau: it winds a little, then goes straight over the lip. */
export function channelZ(x: number, progress: number) {
  const lip = waterfallLip(progress);
  return x < lip ? 0.12 * Math.sin(1.4 * (x - lip)) : 0;
}

/** Positions are in model units (10 m). A single cross section defines both
 * banks and the water mesh, including the broad scour basin below the fall. */
export function riverSection(x: number, p: number, upper: boolean) {
  const d = x - waterfallLip(p);
  if (upper)
    return {
      center: channelZ(Math.min(x, waterfallLip(p)), p),
      width: 0.42 + 0.065 * Math.sin(3 * Math.min(0, d)) + 0.035 * Math.sin(6 * Math.min(0, d)),
      surface: 1.661 - 0.015 * (Math.min(x, waterfallLip(p)) + 3),
    };
  const downstream = smooth(0.65, 1.8, d);
  return {
    center: downstream * (0.105 * Math.sin(d * 3.5) + 0.045 * Math.sin(6 * d)),
    width:
      (0.268 + 0.405 * Math.exp(-(((d - 0.79) / 0.65) ** 2)) + 0.04 * Math.sin(d * 6)) *
      smooth(0.04, 0.44, d),
    surface: 0.435 - 0.014 * d,
  };
}

/** The sheet falls under constant acceleration. Its lower edge lands in the
 * deepest part of the plunge pool. The small lip irregularities fade downstream. */
export function cascadePoint(p: number, u: number, t: number): [number, number, number] {
  const lip = waterfallLip(p),
    d = 0.065 + 0.555 * t;
  const top = riverSection(lip, p, true),
    bottom = riverSection(lip + 0.62, p, false);
  const rib = Math.sin(15 * u) * 0.022 + Math.sin(29 * u) * 0.01;
  return [
    lip + d + rib * Math.sin(t * Math.PI),
    top.surface - (top.surface - bottom.surface) * t * t,
    u * top.width * (1 - 0.12 * Math.sin(Math.PI * t) + 0.08 * t * t),
  ];
}

/** Rounded margins beyond the cut, so the viewer sees hillsides rather than a
 * rectangular cross-section. The two open ends carry the inlet and outlet. */
export function margin(x: number, z: number) {
  const n = noise(x * 2 + 7, z * 2);
  const side = 1 - smooth(1.3 + 0.19 * n, 1.88 + 0.12 * n, Math.abs(z));
  const end = smooth(-3, -2.47, x) * (1 - smooth(2.42, 3, x));
  return side * (end + (1 - end) * (1 - smooth(0.48, 1.43, Math.abs(z))));
}

export function waterfallTerrain(x: number, z: number, progress: number) {
  const lip = waterfallLip(progress),
    d = x - lip;
  const { center, width, surface } = riverSection(x, progress, d < 0);
  const bank = Math.abs(z - center) - width;
  const n = noise(3 * x, 3 * z) - 0.5,
    detail = noise(10 * x + 2, 10 * z) - 0.5;
  const bumps = 0.34 * n + 0.11 * detail + 0.035 * (noise(34 * x, 34 * z) - 0.5);
  const upland = plateauHeight(x, z) + smooth(0.5, 1.4, Math.abs(z)) * (0.13 + bumps);
  const downstream = smooth(0.68, 3.5, d);
  const top = riverSection(lip, progress, true);
  const ledge =
    top.surface -
    0.061 +
    0.061 * smooth(-0.2, 0, Math.abs(z) - top.width) +
    Math.max(0, Math.abs(z) - top.width) * (0.62 + bumps);
  const rim = Math.min(upland, ledge + 0.6 * d) - downstream * (0.67 + 0.24 * n);
  const bed = surface - 0.061 + (d < 0 ? 0 : -poolDepth(x, z, progress));
  if (d < 0) {
    return (
      Math.min(upland, bed + 0.061 * smooth(-0.2, 0, bank) + Math.max(0, bank) * (0.62 + bumps)) *
      margin(x, z)
    );
  }
  // A broad headwall behind the curtain narrows into an irregular channel.
  const inside = -gorgeDistance(x, z, progress);
  const bankRock = bed + 0.061 * smooth(-0.12, 0, bank) + Math.max(0, bank) * (0.57 + bumps);
  const shelf = gorgeWall(inside, gorgeFloor(x, z, progress), Math.max(CAP_BASE + 0.02, rim));
  const cliff = Math.min(rim, shelf + smooth(0.02, 0.2, inside) * bumps * 0.47);
  const floor = Math.min(rim, Math.max(bankRock, cliff));

  return (bank < 0 && d > 0.34 ? bed + 0.061 * smooth(-0.12, 0, bank) : floor) * margin(x, z);
}
