import { shadowMetres } from "../../lib/sky-lab.ts";

// A vertical section parallel to the current shadow on level ground.
export function shadeAtWall(altitude: number, height: number, gap: number) {
  const length = shadowMetres(altitude, height);
  if (length === null) return null;
  const shade = length <= gap ? 0 : height * (1 - gap / length);
  return { length, shade };
}
