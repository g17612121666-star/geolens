// Classroom scenario on the same 20 m by 10 m plots as soilExport.
// Constant rain and infiltration capacities, no evaporation or surface storage.
// This water balance is illustrative and independent of the sediment model.
export function plotWater(minutes: number, covered: boolean) {
  const hours = Math.max(0, minutes) / 60;
  const rain = 30 * 200 * hours;
  const infiltration = (covered ? 24 : 12) * 200 * hours;
  return { rain, infiltration, runoff: rain - infiltration };
}
