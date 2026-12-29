import { longWaveTransect, tsunamiStage } from "../../lib/ocean-wave-science.ts";
import { landscapeNoise as n } from "../shared/landscape-noise.ts";
import { ramp, gauss } from "../shared/shores.ts";
export const transect = longWaveTransect(),
  origin = -2.94;
export const radius = (x: number, z: number) => Math.hypot(x - origin, z);
export function coastDistance(x: number, z: number) {
  return radius(x, z) - 5.21 - 0.17 * Math.cos(3.84 * z) - 0.061 * Math.sin(10 * z);
}
export function coastHeight(x: number, z: number) {
  const d = coastDistance(x, z),
    r = radius(x, z);
  const low = -0.28 + 0.038 * ramp((r - 2) / 2.8);
  if (d < -0.24) return low;
  const hills =
    0.71 * gauss((z + 1.39) / 0.62) +
    0.57 * gauss((z - 1.23) / 0.54) +
    0.33 * gauss((x - 3.38) / 0.41);
  return (
    low * (1 - ramp((d + 0.24) / 0.29)) +
    ramp(d / 0.4) * (0.076 + hills * (0.55 + n(x * 5, z * 4)) + 0.085 * n(x * 14, z * 12))
  );
}
export function arcLevel(t: number, physical: boolean) {
  const amplitudes = transect.points.map((p) => tsunamiStage(p, t, transect.totalTravel));
  return (x: number, z: number) => {
    const r = radius(x, z),
      j = Math.min(250, r * 50),
      k = Math.min(249, Math.floor(j));
    const h = amplitudes[k] + (j - k) * (amplitudes[k + 1] - amplitudes[k]);
    return (
      h * (physical ? 0.00001 : 0.193) * (1 - ramp((r - 5) / 0.1)) * ramp((x - origin + 0.4) / 0.4)
    );
  };
}
