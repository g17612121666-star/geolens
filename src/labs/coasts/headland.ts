import * as T from "three";
import { landscapeNoise as n } from "../shared/landscape-noise.ts";
import { clamp, gauss, ramp } from "../shared/shores.ts";
export const tideRock = (x: number, z: number) =>
  -0.21 + 0.205 * gauss((x - 0.12) / 2.45) * gauss((z + 0.22) / 1.04) + 0.024 * n(x * 9, z * 9);
export function baseCoast(x: number, z: number) {
  const coast = -1.74 - 0.32 * z + 0.18 * Math.sin(3 * z) + 0.14 * n(x * 3, z * 4);
  const y = ramp((coast - x) * 3.5);
  return tideRock(x, z) + y * (1.26 + 0.24 * n(x * 2, z * 2) + 0.2 * n(x * 5, z * 4));
}
export const lip = (x: number) => 1.34 - 0.21 * x + 0.19 * n(x * 2.5, 2) + 0.053 * Math.sin(x * 9);
export function opening(x: number) {
  const u = (x - 0.32) / 0.86;
  return Math.abs(u) >= 1 ? -0.14 : 0.93 * Math.sqrt(1 - u * u) - 0.04 + 0.06 * Math.sin(x * 9);
}
// Extrude the entire vaulted profile. After collapse there are two
// independent solids, leaving an open water gap between the former piers.
export function cliff(stage: number, part: number) {
  const start = part === 1 ? 1.18 : -2.14,
    end = part === 0 ? -0.54 : 1.97;
  const top = (x: number) => (part === 1 && stage === 3 ? 0.11 + 0.04 * n(15 * x, 3) : lip(x));
  const g = new T.BoxGeometry(1, 1, 1.04, part === 2 ? 144 : 64, 68, 32);
  const p = g.attributes.position,
    colors = new Float32Array(p.count * 3),
    c = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const x = start + (end - start) * (p.getX(i) + 0.5),
      z = p.getZ(i),
      bottom = part === 2 ? opening(x) * (stage === 0 ? ramp((z + 0.18) / 0.29) : 1) : -0.17,
      y = bottom + (top(x) - bottom) * (p.getY(i) + 0.5);
    const grain = n(x * 16 + y * 2, z * 14 + y * 12),
      rib = n(x * 8, z * 8 + y * 1.2);
    const width = 0.69 + 0.36 * n(x * 2, 3) + 0.16 * grain;
    const a = x + 0.09 * (rib - 0.5) + 0.029 * (grain - 0.5),
      b =
        z * width -
        0.18 +
        0.16 * Math.sin(x * 1.6) +
        0.18 * (rib - 0.5) +
        0.08 * (grain - 0.5) +
        0.033 * Math.sin(y * 24 + x);
    p.setXYZ(i, a, y + 0.046 * (grain - 0.5), b);
    const flint = Math.abs(Math.sin(14 * (y + 0.046 * x + 0.016 * Math.sin(x * 4))));
    c.set("#e4d4b4").multiplyScalar(
      (0.63 + 0.36 * grain + 0.17 * rib) * (0.46 + 0.54 * ramp(y * 2)),
    );
    if (flint < 0.24) c.multiplyScalar(0.54);
    if (stage === 0 && z < 0 && x > -0.54 && x < 1.18 && y < opening(x)) c.multiplyScalar(0.26);
    if (y > top(x) - 0.04 && stage !== 3) c.set("#799348").multiplyScalar(0.8 + 0.35 * grain);
    c.toArray(colors, i * 3);
  }
  g.setAttribute("color", new T.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}
export const driftHeight = (x: number, z: number, constructive: boolean, groyne: boolean) => {
  const y = -0.18 * (z + 0.08 * Math.sin(x * 2.7)) + 0.023 * n(x * 6, z * 4);
  return Math.max(
    -0.24,
    y +
      (constructive ? 0.18 : 0) * gauss((z + 1) / 0.42) +
      (groyne ? (x < 0 ? 0.14 : -0.088) * gauss(x / 0.89) * gauss(z / 0.75) : 0),
  );
};
export function hooked(x: number, t: number) {
  return 0.16 + 0.12 * Math.sin(1.18 * x) - 0.87 * ramp((x - (t - 0.77)) / 0.88);
}
export const spitEnd = (t: number) => -1.65 + 3.99 * clamp(t);
export function lagoon(x: number, z: number, tip: number) {
  const shore = Math.max(-1.94 - x + 0.25 * Math.sin(2 * z), -z - 1.55 + 0.23 * Math.sin(1.88 * x));
  const d = Math.hypot(z - hooked(Math.min(x, tip), tip), Math.max(x - tip, 0));
  return Math.max(
    -0.22 + 0.06 * n(x * 3, z * 3),
    Math.min(0.58, shore * 0.55 + 0.065 * n(x * 6, z * 5)),
    0.15 - d * 0.51 + 0.024 * n(x * 7, z * 7),
  );
}
