// x is the 6000 km transect in units of 1500 km. Station times mark
// the centre of each limb, not elapsed years or observed velocities.
export function cast(t: number) {
  const a = t * Math.PI * 2,
    c = Math.cos(a),
    s = Math.sin(a);
  const x = -1.87 * c * (1 + 0.41 * s * s);
  const floor = 3500 - 420 * Math.exp(-((x + 0.32) ** 2) / 0.13);
  const depth = 84 + ((floor - 84) * (1 - s * (1 + 0.47 * c * c))) / 2;
  return { x, depth };
}
export const bed = (x: number) =>
  3990 -
  640 * Math.exp(-((x + 0.32) ** 2) / 0.15) -
  385 * (x / 2) ** 6 -
  50 * Math.sin(x * 21) ** 2;
