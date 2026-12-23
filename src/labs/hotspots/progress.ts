/** Dimensionless lesson time. Neither distance nor duration is a measured plate rate. */
export function hotspotProgress(t: number) {
  const shift = Math.min(1, Math.max(0, t)) * 0.65;
  function ramp(start: number, end: number) {
    const x = Math.max(0, Math.min(1, (shift - start) / (end - start)));
    return x * x * (3 - 2 * x);
  }
  return { shift, dying: 1 - ramp(0.18, 0.45), newborn: ramp(0.3, 0.65) };
}
