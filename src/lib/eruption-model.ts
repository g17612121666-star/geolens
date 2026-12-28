export const STYLE = { effusive: 0, fountain: 1, dome: 2, explosive: 3 } as const;
export const recipes = [
  [0.15, 0.1],
  [0.15, 0.65],
  [0.8, 0.25],
  [0.8, 0.85],
] as const;

// A teaching model. Viscous magma traps gas, lowering the fragmentation threshold.
export function eruptionMode(viscosity: number, gas: number) {
  const energetic = gas * (0.5 + 0.5 * viscosity);
  const style =
    energetic > 0.48
      ? STYLE.explosive
      : viscosity >= 0.5
        ? STYLE.dome
        : gas > 0.25
          ? STYLE.fountain
          : STYLE.effusive;
  return { energetic, style };
}
