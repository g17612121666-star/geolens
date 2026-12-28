export type Point = [number, number, number];
export type Sketch = { start: Point; end: Point; name: string; temperature?: "warm" | "cool" };
export const limit = 16;
function validPoint(p: unknown): p is Point {
  return (
    Array.isArray(p) &&
    p.length === 3 &&
    p.every(Number.isFinite) &&
    Math.abs(Math.hypot(...p) - 1) < 1e-5
  );
}
export function canJoin(a: Point, b: Point) {
  const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return dot < 0.9995 && dot > -0.99;
}
export function parseSketch(raw: string | null): Sketch[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data
      .slice(0, limit)
      .filter(
        (s) =>
          validPoint(s?.start) &&
          validPoint(s?.end) &&
          canJoin(s.start, s.end) &&
          (s.temperature === undefined || s.temperature === "warm" || s.temperature === "cool") &&
          typeof s.name === "string" &&
          s.name.length <= 32,
      );
  } catch {
    return [];
  }
}
