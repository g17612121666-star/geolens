import { useMemo } from "react";
import { patch, type XYZ } from "./relief-geometry";
import { Skin } from "./relief";
import { Woodland } from "./woodland";
import { landscapeNoise as n, landscapeRandom as random } from "./landscape-noise";

// A tapering strip of coastal relief behind the measured section, with its
// exposed rock face following the same height samples as the mountain crest.
export function Margin({
  side,
  edge,
  base,
  ice = false,
}: {
  side: number;
  edge: number;
  base: number;
  ice?: boolean;
}) {
  const coast = useMemo(() => {
    const height = (u: number, v: number) => {
      const x =
        side *
        (edge + u * (0.66 + 0.19 * n(v * 4, side)) - 0.25 * Math.sin(v * Math.PI) * n(7 * v, side));
      const z = -2 * v;
      const ridge = Math.sin(Math.PI * u) ** 0.78 * (0.25 + 0.75 * v ** 0.6);
      const y =
        0.018 +
        ridge *
          (0.58 +
            1.32 * n(6 * u + side, 4 * v) +
            0.36 * n(u * 15, v * 18) +
            0.22 * n(35 * u, v * 42)) *
          (side < 0 ? 0.48 : 0.95);
      return [x, y, z] as XYZ;
    };
    const trees: XYZ[] = [],
      sizes: number[] = [];
    if (!ice)
      for (let i = 1; i < 470; i++) {
        const p = height(random(i), random(1777 + i));
        if (p[1] < 0.12 || p[1] > 0.46 || random(800 + i) > 0.49) continue;
        trees.push(p);
        sizes.push(0.019 + random(372 + i) * 0.036);
      }
    const top = patch(70, 112, (u, v, c) => {
      const p = height(u, v),
        a = n(19 * u, v * 22);
      c.set(ice ? "#78b8cc" : p[1] < 0.088 ? "#e9c880" : p[1] < 0.45 ? "#627f42" : "#776357");
      if (p[1] + 0.16 * a > (ice ? 0.24 : 1.06)) c.set("#f0faff");
      c.multiplyScalar(0.7 + 0.43 * a);
      return p;
    });
    const faces = [
      (s: number) => height(s, 0),
      (s: number) => height(1, s),
      (s: number) => height(s, 1),
      (s: number) => height(0, s),
    ].map((fn) =>
      patch(100, 30, (u, v, c) => {
        const [x, y, z] = fn(u),
          h = base + (y - base) * v;
        const seam = h + 0.06 * Math.sin(x * 7 + z * 3) + 0.04 * n(9 * x, h * 4);
        c.set(ice && h > -0.22 ? "#9cd4e5" : "#806957").multiplyScalar(
          0.54 + 0.22 * Math.sin(seam * 28) + 0.39 * n(x * 23 + z * 14, 40 * h) + 0.18 * v,
        );
        return [x, h, z];
      }),
    );
    return { top, faces, trees, sizes };
  }, [side, edge, base, ice]);
  return (
    <>
      <Skin geometry={coast.top} stone />
      {coast.faces.map((g, i) => (
        <Skin key={i} geometry={g} />
      ))}
      {coast.trees.length > 0 && <Woodland trees={coast.trees} sizes={coast.sizes} />}
    </>
  );
}
