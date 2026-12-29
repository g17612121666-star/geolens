import { landscapeRandom as rand } from "../shared/landscape-noise.ts";
import { oceanTemperature } from "./field.ts";
import { tropicalVortex } from "../../lib/tropical-cyclone-science.ts";
import type { Puff } from "../shared/weather-flow";
// Integral of v/r for the two-hour, steady vortex. Positive z faces the observer.
export function phase(r: number, turn: number, maximum: number) {
  return (turn * tropicalVortex(r * 50000, maximum).wind) / Math.max(1e-6, r);
}
export function isotherm(r: number, strength: number) {
  let a = 0,
    b = 150;
  for (let i = 0; i < 16; i++) {
    const mid = (a + b) / 2;
    if (oceanTemperature(r, mid, strength) > 26.5) a = mid;
    else b = mid;
  }
  return (a + b) / 2;
}
export function towers(strength: number, spin: number, turn: number, wedge: number) {
  const p: Puff[] = [],
    max = 20 + 60 * strength;
  function add(r: number, a: number, y: number, w: number, h: number, light: number) {
    const angle = a + phase(r, turn, max);
    if (wedge > 0 && Math.acos(Math.sin(angle)) < wedge) return;
    p.push([r * Math.cos(angle), y, r * Math.sin(angle), w, h, w, light]);
  }
  for (let i = 0; i < 330; i++) {
    const f = rand(i + 27),
      r = 0.465 + 0.21 * f + rand(i + 430) * 0.063;
    add(r, i * 2.4, 0.195 + f * (0.85 + 0.29 * strength), 0.146 + 0.083 * f, 0.19, 0.15 + 0.84 * f);
  }
  for (let i = 0; i < 380; i++) {
    const r = 0.84 + Math.sqrt(rand(i + 842)) * (0.7 + 0.76 * strength);
    add(
      r,
      i * 2.4,
      1.09 + 0.15 * strength - 0.32 * (r - 0.75) + rand(1163 + i) * 0.15,
      0.17 + rand(i + 61) * 0.16,
      0.088 + 0.123 * rand(i + 343),
      0.65 + 0.35 * rand(i + 571),
    );
  }
  for (let arm = 0; arm < 4; arm++)
    for (let i = 0; i < 196; i++) {
      const k = i + arm * 216,
        f = i / 196,
        r = 1.12 + f * (4.04 - 0.43 * arm),
        a =
          arm * 1.57 -
          spin * 2.78 * Math.log(r) +
          ((rand(k + 24) - 0.5) * 1.36) / r +
          0.054 * Math.sin(r * 4 + arm);
      const w = (0.16 + 0.15 * rand(k + 326)) * (1.13 - 0.57 * f),
        h = (0.1 + 0.22 * rand(k + 136)) * (1 - 0.66 * f);
      add(r, a, 0.178 + h + 0.155 * (1 - f), w, h, 0.36 + 0.6 * rand(k + 372));
    }
  return p;
}
