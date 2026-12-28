import { usesSoftwareRenderer, useWebGL } from "@/components/globe/use-webgl";
import { useClientMediaQuery } from "@/hooks/use-media";

export type Quality = {
  sphere: number;
  terrain: number;
  lathe: number;
  particles: number;
  shadows: boolean;
  dpr: [number, number];
  stars: number;
};

/** Phones and tablets with several cores and memory can afford sharper canvases. */
function capableDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  const cores = navigator.hardwareConcurrency ?? 4;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
  return cores >= 6 && memory >= 4;
}

export function useQuality(): Quality {
  // Quality only shapes canvas content, which is never server-rendered.
  const compact = useClientMediaQuery("(max-width: 1099px)");
  const supported = useWebGL();
  if (supported && usesSoftwareRenderer()) {
    return {
      sphere: 48,
      terrain: 96,
      lathe: 48,
      particles: 8,
      shadows: false,
      dpr: [0.75, 0.75],
      stars: 600,
    };
  }
  if (compact) {
    return {
      sphere: 64,
      terrain: 128,
      lathe: 64,
      particles: 10,
      shadows: false,
      // Labs redraw only when something changes, so a sharper canvas costs little when idle.
      dpr: [1, capableDevice() ? 2 : 1.5],
      stars: 800,
    };
  }
  return {
    sphere: 128,
    terrain: 256,
    lathe: 128,
    particles: 24,
    shadows: true,
    dpr: [1, 2],
    stars: 2200,
  };
}
