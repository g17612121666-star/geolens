import { settlingVelocity } from "./fluvial-science.ts";

// The tube runs for 20 simulated minutes. Depth is measured down from the surface.
export function grainDepth(microns: number, t: number) {
  return Math.min(2, 1200 * t * settlingVelocity(microns * 1e-6));
}

export const basinStops = [0, 0.2, 0.5, 1];
