import { Color } from "three";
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
        (edge + u * (0.84 + 0.18 * n(v * 4, side)) - 0.36 * Math.sin(v * Math.PI) * n(7 * v, side));
      const z = -2 * v;
      const belt = u + 0.12 * Math.sin(v * 9 + side) * Math.sin(Math.PI * u);
      const spine = 1 - Math.abs(2 * n(3 * belt + side, 4 * v) - 1);
      const rib = 1 - Math.abs(2 * n(belt * 10 + v * 5, 8 * v) - 1);
      const valley = Math.exp(-((v - 0.4 - 0.073 * Math.sin(6 * u)) ** 2) / 0.004);
      const ridge = Math.sin(Math.PI * u) ** 0.94 * (0.12 + 0.86 * Math.sin(v * 2.38) ** 0.83);
      const height =
        (0.35 + 0.48 * spine + 0.22 * rib + 0.14 * n(24 * u, 14 * v) + 0.065 * n(53 * u, 44 * v)) *
        (1 - 0.61 * valley);
      const glacial = 0.34 + 0.61 * spine + 0.2 * rib + 0.05 * n(46 * u, 43 * v);
      const y = 0.014 + ridge * (ice ? glacial : height * (side === 1 ? 1.22 : 0.55));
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
      const h = p[1] + 0.095 * (a - 0.5);
      const blend = (hex: string, from: number, to: number) =>
        c.lerp(new Color(hex), Math.max(0, Math.min(1, (h - from) / (to - from))));
      c.set(ice ? "#6bbcc9" : "#ebcc95");
      if (ice) {
        blend("#c4eef0", 0.05, 0.23);
        blend("#ffffff", 0.24, 0.63);
        const fracture = Math.abs(n(u * 16 + v * 3, v * 6) - 0.48);
        if (fracture < 0.046) c.multiplyScalar(0.64 + fracture * 7);
      } else {
        blend("#7fa744", 0.04, 0.105);
        blend("#24533b", 0.09, 0.32);
        blend("#806951", 0.38, 0.65);
        blend("#bdad94", 0.63, 0.89);
        blend("#f8ffff", 0.84, 1.04);
      }
      c.multiplyScalar(0.79 + 0.29 * a + 0.09 * n(u * 60, v * 72));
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
          0.3 + 0.065 * Math.sin(seam * 28) + 0.19 * n(x * 23 + z * 14, 40 * h) + 0.42 * v,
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
