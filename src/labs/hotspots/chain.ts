import { hotspotProgress } from "./progress.ts";
import { landscapeNoise as n } from "../shared/landscape-noise.ts";
import { gauss, ramp } from "../shared/shores.ts";
export const sourceX = -2.31;
export function chain(t: number, continental: boolean) {
  const { shift, dying, newborn } = hotspotProgress(t);
  const offset = shift * 2.38;
  const centres = [0, 1.18, 2.16, 2.95, 3.67, 4.21].map((dx, i) => ({
    x: sourceX + offset + dx,
    z: -0.26 - 0.16 * Math.sin(i * 2.5) - dx * 0.092,
    r: 0.97 - 0.098 * i,
    h: 1.16 - 0.156 * i,
  }));
  const bed = (x: number, z: number) => {
    const a = x - offset,
      grain = n(a * 12, z * 13),
      rock = n(a * 3.7, z * 4.2);
    let y = continental
      ? 0.135 + 0.23 * rock + 0.54 * ramp((Math.abs(z + 0.5) - 0.67) / 0.95) * n(a * 2, z * 2)
      : -0.33 + 0.032 * grain;
    for (const { x: cx, z: cz, r, h } of centres) {
      const d = Math.hypot(x - cx, z - cz) / r;
      if (d > 1.46) continue;
      if (continental) {
        y += 0.31 * gauss((d - 0.5) / 0.24) - 0.17 * gauss(d / 0.4);
      } else {
        const ridge = 0.066 * Math.sin(9 * Math.atan2(z - cz, x - cx) + 4 * d) * d;
        y = Math.max(
          y,
          -0.33 +
            h * gauss((d + ridge) / 0.567) -
            0.17 * gauss(d / 0.123) +
            (0.12 * rock + 0.06 * grain) * ramp(d / 0.23),
        );
      }
    }
    const d = Math.hypot(x - sourceX, z + 0.26);
    return continental
      ? y + newborn * 0.34 * gauss((d - 0.34) / 0.19)
      : Math.max(y, -0.33 + newborn * 0.72 * gauss(d / 0.36));
  };
  return { centres, bed, dying, newborn, offset };
}
