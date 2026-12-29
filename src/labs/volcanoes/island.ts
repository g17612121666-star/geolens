import { edifice, edificeHeight, flankProfile, summit } from "./geometry.ts";
import { landscapeNoise as n } from "../shared/landscape-noise.ts";
import { gauss, ramp } from "../shared/shores.ts";

export const outlets = [1.81, -1.99, 2.77];
export function channel(r: number, bearing: number) {
  return bearing + 0.084 * Math.sin(5 * r + bearing) + 0.032 * Math.sin(12 * r + 3 * bearing);
}
export function island(v: number, fissure: boolean) {
  const e = edifice(v);
  const rim = fissure ? 0.33 : 0.19 + summit(e).rim;
  const floor = fissure ? 0.29 : 0.19 + summit(e).floor;
  function height(x: number, z: number) {
    const r = Math.hypot(x, z),
      a = Math.atan2(x, z);
    const noise = n(x * 2, z * 2) * 0.19 + n(x * 5, z * 5) * 0.068 + n(x * 18, z * 18) * 0.041;
    const coast = ramp((r - 1.42) / 1.43);
    const old = 0.33 * gauss((x + 1.27) / 0.72) * gauss((z + 0.95) / 0.6);
    const base =
      0.19 +
      coast * (2.4 * noise - 0.31 - 0.41 * coast) +
      ramp((r - 0.42) / 0.86) * (noise - 0.15) * 0.51 +
      old * ramp((r - 0.64) / 0.74);
    if (fissure)
      return (
        base +
        0.145 * gauss(Math.max(0, Math.abs(x) - 0.86) / 0.4) * gauss(z / 0.42) -
        0.045 * gauss(z / 0.05) * gauss(x / 1.08)
      );
    const lava = edificeHeight(e, r, a);
    const pinch = ramp((r - e.craterRadius) / 0.24);
    const ridge = pinch * lava * (n(x * 7, z * 7) - 0.5) * 0.12;
    return base + lava + ridge;
  }
  // Breached rim feeds three incised spillways. All three descend continuously
  // from the lake to the coastal apron, independent of the surface noise.
  function bed(r: number) {
    const u = Math.max(0, r - e.craterRadius);
    return Math.max(
      -0.13,
      0.185 +
        e.height * flankProfile(e.form, r / e.radius) -
        0.046 -
        0.039 * u -
        0.25 * ramp((r - 1.48) / 0.97),
    );
  }
  function ground(x: number, z: number) {
    let y = height(x, z) - 0.46 * ramp((Math.hypot(x, z) - 2.56) / 0.56);
    if (fissure) {
      if (z <= 0) {
        for (const center of [-0.67, 0, 0.67]) {
          const reach = -z;
          const d = x - center - 0.09 * Math.sin(reach * 4);
          const lane =
            0.286 - 0.12 * ramp(reach / 0.64) - 0.055 * reach - 0.17 * ramp((reach - 1.24) / 1.1);
          y += (lane - y) * gauss(d / 0.093);
        }
      }
      return y;
    }
    const r = Math.hypot(x, z),
      a = Math.atan2(x, z);
    for (const direction of outlets) {
      const distance = 2 * r * Math.sin((a - channel(r, direction)) / 2);
      const weight = gauss(distance / (0.084 + 0.018 * n(8 * x, 8 * z))) * ramp(r / e.craterRadius);
      y += (bed(r) - y) * weight * (1 - ramp((r - 2.53) / 0.43));
    }
    return y;
  }
  return { ground, rim, floor, e, bed };
}
