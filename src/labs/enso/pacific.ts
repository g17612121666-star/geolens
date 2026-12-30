import { ensoSection } from "../../lib/ocean-circulation-science.ts";
import { seaSurfaceTemperature } from "./sst.ts";
export function mooring(phase: number, u: number) {
  const p = ensoSection(phase);
  const x = u * 5 - 2.5;
  return {
    x,
    depth: p.westDepth + (p.eastDepth - p.westDepth) * u,
    neutral: 180 - 120 * u,
    sst: seaSurfaceTemperature(x, 0, p.westTemperature, p.eastTemperature),
  };
}
