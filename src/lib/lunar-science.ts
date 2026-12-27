/** Circular-orbit teaching geometry; not an ephemeris or eclipse-date predictor. Kilometers. */
export const LUNAR = {
  earth: 6371,
  moon: 1737.4,
  distance: 384400,
  sun: 695700,
  au: 149597870.7,
  inclination: 5.145,
};
export function lunarPosition(
  phase: number,
  nodeDegrees = 60,
  aligned = false,
  distance = LUNAR.distance,
): [number, number, number] {
  const node = (nodeDegrees * Math.PI) / 180,
    u = phase * 2 * Math.PI - node,
    i = ((aligned ? 0 : LUNAR.inclination) * Math.PI) / 180,
    r = distance;
  return [
    r * (Math.cos(node) * Math.cos(u) - Math.sin(node) * Math.sin(u) * Math.cos(i)),
    r * Math.sin(u) * Math.sin(i),
    -r * (Math.sin(node) * Math.cos(u) + Math.cos(node) * Math.sin(u) * Math.cos(i)),
  ];
}
export function illuminatedFraction(p: [number, number, number]) {
  return (1 - p[0] / Math.hypot(...p)) / 2;
}
export const PHASE_NAMES = [
  "New Moon",
  "Waxing crescent",
  "First quarter",
  "Waxing gibbous",
  "Full Moon",
  "Waning gibbous",
  "Last quarter",
  "Waning crescent",
] as const;
/** The everyday name of a phase (0 = new Moon, 0.5 = full Moon) with lit fraction `fraction`. */
export function phaseName(phase: number, fraction: number): (typeof PHASE_NAMES)[number] {
  const waxing = phase < 0.5;
  if (fraction < 0.01) return "New Moon";
  if (fraction > 0.99) return "Full Moon";
  if (Math.abs(fraction - 0.5) < 0.03) return waxing ? "First quarter" : "Last quarter";
  if (waxing) return fraction < 0.5 ? "Waxing crescent" : "Waxing gibbous";
  return fraction < 0.5 ? "Waning crescent" : "Waning gibbous";
}
export function shadowRadii(radius: number, sunDistance: number, behind: number) {
  return {
    umbra: radius - (behind * (LUNAR.sun - radius)) / sunDistance,
    penumbra: radius + (behind * (LUNAR.sun + radius)) / sunDistance,
  };
}
export function lunarEclipse(p: [number, number, number]) {
  if (p[0] >= 0) return "Outside Earth’s shadow";
  const { umbra, penumbra } = shadowRadii(LUNAR.earth, LUNAR.au, -p[0]),
    offset = Math.hypot(p[1], p[2]);
  if (offset + LUNAR.moon < umbra) return "Total lunar eclipse";
  if (offset - LUNAR.moon < umbra) return "Partial lunar eclipse";
  if (offset - LUNAR.moon < penumbra) return "Penumbral lunar eclipse";
  return "Moon misses Earth’s shadow";
}
/** Moon's shadow at Earth (Sun toward +x). Widths are full diameters in km where the shadow axis meets the surface. */
export function solarEclipse(p: [number, number, number]) {
  const s = [p[0] - LUNAR.au, p[1], p[2]],
    sunDistance = Math.hypot(...s),
    d = s.map((v) => v / sunDistance);
  const along = -p.reduce((a, v, i) => a + v * d[i], 0),
    offset = Math.hypot(...p.map((v, i) => v + along * d[i]));
  if (p[0] <= 0 || along <= 0) return { kind: "none" as const, width: 0, offset };
  const central = offset < LUNAR.earth,
    behind = central ? along - Math.sqrt(LUNAR.earth ** 2 - offset ** 2) : along;
  const { umbra, penumbra } = shadowRadii(LUNAR.moon, sunDistance, behind);
  if (central)
    return {
      kind: umbra > 0 ? ("total" as const) : ("annular" as const),
      width: 2 * Math.abs(umbra),
      offset,
    };
  if (offset - penumbra < LUNAR.earth) return { kind: "partial" as const, width: 0, offset };
  return { kind: "none" as const, width: 0, offset };
}
/** Quadrupole equilibrium tide: the spherical mean of each P2 term is zero. */
export function equilibriumTide(
  direction: [number, number, number],
  moon: [number, number, number],
) {
  const d = Math.hypot(...direction),
    m = Math.hypot(...moon),
    mu = direction.reduce((s, v, i) => s + v * moon[i], 0) / (d * m),
    sun = direction[0] / d;
  return 0.5 * (3 * mu * mu - 1) + 0.46 * 0.5 * (3 * sun * sun - 1);
}

// Normalized times in the short full-Moon window. Inclination can move closest
// approach away from the center of the window, even on a grazing transit.
export function umbralPass(node: number, aligned: boolean, distance: number, window: number) {
  function gap(t: number) {
    const [x, y, z] = lunarPosition(0.5 + (t - 0.5) * window, node, aligned, distance);
    return Math.hypot(y, z) - LUNAR.moon - shadowRadii(LUNAR.earth, LUNAR.au, -x).umbra;
  }
  let lo = 0,
    hi = 1;
  for (let i = 0; i < 46; i++) {
    const a = (2 * lo + hi) / 3,
      b = (lo + 2 * hi) / 3;
    if (gap(a) < gap(b)) hi = b;
    else lo = a;
  }
  const mid = (lo + hi) / 2;
  if (gap(mid) >= 0) return null;
  function contact(outside: number) {
    if (gap(outside) < 0) return null;
    let inside = mid;
    for (let i = 0; i < 36; i++) {
      const q = (outside + inside) / 2;
      if (gap(q) < 0) inside = q;
      else outside = q;
    }
    return inside;
  }
  return [contact(0), mid, contact(1)] as const;
}
