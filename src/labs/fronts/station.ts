import { frontSection } from "../../lib/front-science.ts";
// A station sees the warm sector only if the warm front arrives first.
// All times are fractions of the illustrated run, not forecast hours.
export function passage(x: number) {
  const a = frontSection(0),
    b = frontSection(1);
  const warm = (x - a.warmFront) / (b.warmFront - a.warmFront);
  const cold = (x - a.coldFront) / (b.coldFront - a.coldFront);
  return { warm, cold, hasWarmSector: warm < cold };
}
