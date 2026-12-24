export type Point = [number, number];
export type Transect = [Point, Point];

export function pointOn([a, b]: Transect, t: number): Point {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

export function nearestFraction([a, b]: Transect, point: Point) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1];
  const length2 = dx * dx + dz * dz;
  return length2 === 0
    ? 0
    : Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / length2));
}

// All measurements use the original elevations, never the displayed vertical exaggeration.
export function sampleProfile(
  line: Transect,
  height: (x: number, z: number) => number,
  unitM: number,
) {
  const [a, b] = line;
  const distance = Math.hypot(b[0] - a[0], b[1] - a[1]) * unitM;
  const samples = Array.from({ length: 161 }, (_, i) => {
    const fraction = i / 160;
    const [x, z] = pointOn(line, fraction);
    return { x, z, fraction, h: height(x, z) };
  });
  const rise = height(...b) - height(...a);
  const grade = distance > 0 ? (rise / distance) * 100 : null;
  const high = samples.reduce((best, v) => (v.h > best.h ? v : best));
  return { samples, distance, rise, grade, high };
}
