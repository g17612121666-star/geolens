import { SOIL_PROFILES } from "../../lib/soil-profile-science.ts";
import { landscapeNoise as n } from "../shared/landscape-noise.ts";
export function horizonAt(profile: number, depth: number) {
  const layers = SOIL_PROFILES[profile].horizons;
  return layers.find((h) => depth < h.bottom) ?? layers[layers.length - 1];
}
// Boundaries undulate away from the exact central sampling line.
export function coreDepth(x: number, z: number, d: number) {
  return d + Math.min(1, Math.abs(x) * 4) * Math.min(d, 0.09) * (n(x * 3 + z, d * 4) - 0.5);
}
