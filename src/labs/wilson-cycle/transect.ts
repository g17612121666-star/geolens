import { ARC, GAPS, KM, BELT, elevationKm } from "./section.ts";
import { landscapeNoise as noise } from "../shared/landscape-noise.ts";
import { gauss, ramp } from "../shared/shores.ts";
export const FRONT = 1.38;
// Along the exposed face the displayed elevations match the measured profile.
// Inland, a meandering suture, spurs and incised drainage cut across strike.
export function sectionX(x: number, z: number) {
  const scale = ramp((FRONT - z) / 0.86);
  return (
    x +
    scale * (0.12 * Math.sin(3 * z) + 0.072 * Math.sin(7 * z) + 0.065 * (noise(5 * x, 3 * z) - 0.5))
  );
}
export function reliefKm(stage: number, x: number, z: number) {
  const a = sectionX(x, z),
    y = elevationKm(stage, a),
    f = noise(4 * a, 3 * z),
    g = noise(x * 18, z * 18);
  const locality = ramp((FRONT - z) / 0.42);
  const crust = y < 0 ? 0.21 : 0.66;
  let detail = crust * (0.87 * f + 0.5 * g - 0.6);
  if (stage === 5)
    detail +=
      gauss((a - BELT) / 1.04) * (2.25 * Math.abs(Math.sin(a * 12 + 3 * f)) + 1.68 * g - 1.45);
  if (stage === 3 || stage === 4 || stage === 0) {
    const center = GAPS[stage] + (stage === 0 ? 0.34 : ARC);
    const radius = Math.hypot(a - center, z - Math.round(z / 0.97) * 0.97);
    detail += 3.75 * Math.max(0, 1 - radius / 0.31) ** 1.65 - 0.72 * gauss(radius / 0.04);
  }
  return y + locality * detail;
}
// Compare the same location along the 300 km transect, never exaggerated geometry.
export function reading(stage: number, km: number) {
  const x = (km - 150) * KM;
  return {
    height: elevationKm(stage, x),
    width: stage > 0 && stage < 5 ? (2 * GAPS[stage]) / KM : 0,
    x,
  };
}
export function plateDepth(stage: number, x: number, scale: number) {
  const dx = x - GAPS[stage];
  const start = elevationKm(stage, GAPS[stage]) * scale * KM;
  return start - 0.46 * dx - 0.76 * dx * dx;
}
