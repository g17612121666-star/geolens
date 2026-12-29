/**
 * The shelf and coast of the storm-surge lab. 1 scene unit = 20 km across the shelf; heights
 * in meters are multiplied by `f / 20000` in the scene.
 */
import { fbm } from "../shared/hazard-utils.ts";

export const X0 = -2.5,
  COAST = 2.5,
  LAND = 3.5,
  HALF = 1.1,
  NX = 240,
  NZ = 64;

/** Sea floor and land in meters: a flat shelf, a short beach, dunes, then a low coastal plain. */
export function floorMetres(x: number, z: number, depth: number) {
  // Keep the reference transect flat. The dune ridge meanders around
  // shallow embayments, with lower saddles between the higher crests.
  const shore = COAST - 0.021 + 0.02 * Math.sin(z * 5) + 0.012 * Math.sin(12 * z + 0.7);
  if (x < shore - 0.17) return -depth;
  if (x < shore + 0.06) {
    const u = (x - shore + 0.17) / 0.23;
    return -depth + (depth + 1.2) * u * u * (3 - 2 * u);
  }
  const inland = x - shore - 0.06,
    dune = (2.7 + 1.8 * fbm(z * 4, 1)) * Math.sin(Math.PI * Math.min(1, inland / 0.14)) ** 2;
  return (
    1.2 +
    dune +
    Math.min(1, inland / 0.25) * 2 +
    4 * Math.max(0, inland - 0.55) +
    Math.min(1, inland / 0.24) * (fbm(x * 3, z * 3) - 0.5)
  );
}

/**
 * How far inland the water at the coast reaches in the row at z: scanning inland from the shore,
 * land stays flooded while it is lower than the water level, and the first ground higher than
 * the water (a dune crest, or the rising plain) holds it back. This is a "bathtub" estimate: it
 * assumes the surge lasts long enough to fill the low land; the model stops at the coastline.
 */
export function floodLimit(level: number, z: number, depth: number) {
  let x = COAST - 0.08;
  while (x < LAND && floorMetres(x, z, depth) < level) x += 0.004;
  return Math.min(x, LAND);
}
/** Rows across the coast for the flood sheet and its waterline. */
export const FLOOD_ROWS = 144,
  FLOOD_STEPS = 120;

// A one-dimensional profile misses water that enters through a low saddle
// and spreads behind a higher dune. Only cells connected by a wet edge
// to the open sea participate. No diagonal corner crossing or flow timing.
export function connectedFlood(level: number, depth: number) {
  const width = FLOOD_STEPS + 1,
    count = width * (FLOOD_ROWS + 1);
  const xAt = (i: number) => COAST - 0.08 + ((LAND - COAST + 0.08) * i) / FLOOD_STEPS;
  const zAt = (j: number) => HALF * ((2 * j) / FLOOD_ROWS - 1);
  const wet = new Uint8Array(count),
    seen = new Uint8Array(count),
    queue = new Int32Array(count);
  let end = 0;
  const visit = (k: number) => {
    if (seen[k]) return;
    seen[k] = 1;
    if (floorMetres(xAt(k % width), zAt(Math.floor(k / width)), depth) >= level) return;
    wet[k] = 1;
    queue[end++] = k;
  };
  for (let k = 0; k < count; k += width) visit(k);
  for (let head = 0; head < end; head++) {
    const k = queue[head];
    if (k % width) visit(k - 1);
    if (k % width < FLOOD_STEPS) visit(k + 1);
    if (k >= width) visit(k - width);
    if (k + width < count) visit(k + width);
  }
  const limits = Array.from({ length: FLOOD_ROWS + 1 }, (_, j) => {
    let i = FLOOD_STEPS;
    while (i && !wet[j * width + i]) i--;
    return { x: xAt(i), z: zAt(j) };
  });
  return { limits, wet, width, xAt, zAt };
}
