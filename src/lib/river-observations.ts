import { settlingVelocity } from "./fluvial-science.ts";

// The tube runs for 20 simulated minutes. Depth is measured down from the surface.
export function grainDepth(microns: number, t: number) {
  return Math.min(2, 1200 * t * settlingVelocity(microns * 1e-6));
}

export const basinStops = [0, 0.2, 0.5, 1];
export function basinRoute(t: number, side: number): [number, number] {
  const upstream = Math.max(0, 1 - 2 * t);
  return [t < 0.5 ? (side ? -1.7 : -1.8) * upstream : 4 * (t - 0.5), side * 1.2 * upstream];
}
