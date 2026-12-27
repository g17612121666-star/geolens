import { landscapeNoise as noise } from "./landscape-noise";

/** The main channel heads at x = -1.8, inside the divide, so the valley closes upstream. */
export const streamDistance = (x: number, z: number) =>
  Math.min(
    x >= -1.8 ? Math.abs(z) : Math.hypot(z, x + 1.8),
    x >= -1.7 && x <= 0 ? Math.abs(Math.abs(z) + (x * 1.2) / 1.7) : 10,
  );
export const catchmentHeight = (x: number, z: number) =>
  0.08 +
  0.52 * ((2 - x) / 4) ** 2 +
  0.5 * Math.sin((z * Math.PI) / 3.2) ** 2 +
  0.025 * (noise(x * 4, z * 5) - 0.5) * Math.min(1, streamDistance(x, z) * 8) -
  0.055 * Math.exp(-((streamDistance(x, z) / 0.1) ** 4));

/** Continue the shoulders beyond the drainage divide. The inner basin keeps its
 * original heights, including the channel under the runoff tracers. */
export function catchmentRelief(x: number, z: number) {
  const u = Math.max(-2, Math.min(2, x));
  const v = Math.max(-1.6, Math.min(1.6, z));
  const h = catchmentHeight(u, v);
  const distance = Math.hypot(x - u, z - v);
  if (!distance) return h;
  const roughness = noise(x * 5, z * 5) - 0.5;
  const t = Math.min(1, distance / (0.48 + 0.12 * roughness));
  const blend = t * t * (3 - 2 * t);
  const channel = x > 2 ? Math.exp(-((z / 0.17) ** 2)) : 0;
  return (
    h * (1 - blend) +
    blend * (-0.04 + roughness * 0.04 * (1 - blend)) -
    channel * 0.008 * Math.sin(t * Math.PI)
  );
}
