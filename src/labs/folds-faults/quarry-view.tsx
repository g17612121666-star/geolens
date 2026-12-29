import { useMemo } from "react";
import { Color } from "three";
import { Line } from "@react-three/drei";
import { BED, foldLevel, foldBase, shortening } from "./geometry";
import { palette, bedAt, faultEdge, road, exposure, valleyAxis } from "./quarry";
import { patch, range, type XYZ } from "../shared/relief-geometry";
import { Skin } from "../shared/relief";
import { landscapeNoise as n, landscapeRandom as rnd } from "../shared/landscape-noise";
import { Woodland } from "../shared/woodland";
const depth = 1.32;
export function Quarry({
  kind,
  side,
  a,
  stage,
  marker,
}: {
  kind: number;
  side: number;
  a: number;
  stage: number;
  marker: number;
}) {
  const { panels, trees, sizes, highway, stripe } = useMemo(() => {
    const fold = kind < 2,
      sign = kind === 1 ? -1 : 1,
      half = 2.68 * shortening(a),
      bottom = foldBase(a) - a;
    const height = (x: number, z: number) => (fold ? exposure(x, z, a, sign, stage) : 0.65);
    const at = (u: number, y: number) =>
      side * half * u + (1 - u) * (fold ? 0 : faultEdge(y, kind === 4));
    const inks = palette.map((hex) => new Color(hex));
    const panels = [
      patch(103, 66, (u, v, c) => {
        const x = side * half * u,
          z = (v * 2 - 1) * depth,
          h = height(x, z),
          f = n(x * 22, z * 23);
        const ravine = Math.abs(x / shortening(a) - valleyAxis(z));
        const bed = bedAt(x, h - 0.002, a, sign);
        c.copy(inks[bed]).multiplyScalar(0.76 + f * 0.36);
        if (!fold || stage < 0) c.lerp(new Color("#43622c"), 0.32 + 0.56 * n(x * 3, z * 4));
        if (fold && stage < 0 && ravine < 0.17) c.set("#ae9b69");
        if (!fold) {
          c.set("#7f963b")
            .lerp(new Color("#deae55"), rnd(Math.floor(x * 4) + Math.floor(z * 4) * 18))
            .multiplyScalar(0.79 + 0.34 * f);
          if (Math.abs(z - road(x)) < 0.105) c.set("#303537");
        }
        return [x, h, z];
      }),
    ];
    if (fold && stage < 0)
      panels.push(
        patch(5, 97, (u, v, c) => {
          const z = (2 * v - 1) * depth,
            center = valleyAxis(z),
            x = side * Math.max(0, side * center + (2 * u - 1) * 0.081) * shortening(a);
          c.set("#218aae").lerp(new Color("#97f7ff"), 0.44 * n(36 * x, z * 42));
          return [x, height(x, z) + 0.014, z];
        }),
      );
    for (let i = 0; i < 4; i++)
      panels.push(
        patch(i < 2 ? 114 : 24, 124, (u, v, c) => {
          const q = i < 2 ? u : i - 2,
            z = i < 2 ? (i === 0 ? depth : -depth) : depth * (2 * u - 1);
          const h = height(q * half * side, z),
            y = bottom + v * (h - bottom),
            x = at(q, y);
          const layer = foldLevel(x, y, a, sign) / BED;
          const f = n(33 * x + z, 29 * y + 4 * z),
            band = layer - Math.floor(layer);
          c.copy(inks[Math.max(0, Math.min(4, Math.floor(layer)))]);
          if (layer < 0) c.set("#503d42");
          c.multiplyScalar(
            0.82 +
              0.24 * f +
              0.064 * Math.sin(layer * 43 + 1.8 * n(x, z)) -
              (band < 0.048 ? 0.24 : 0),
          );
          return [x, y, z];
        }),
      );
    panels.push(
      patch(2, 2, (u, v, c) => {
        c.set("#66413b");
        return [at(u, bottom), bottom, (v * 2 - 1) * depth];
      }),
    );
    const highway = range(74).map((u): XYZ => [side * half * u, 0.661, road(side * half * u)]);
    const stripe: XYZ[][] = [[]];
    if (marker > 0)
      for (const u of range(108)) {
        const x = side * half * u;
        const y = (marker * BED - foldLevel(x, 0, a, sign)) / shortening(a);
        const segment = stripe[stripe.length - 1];
        if (y > height(x, depth)) {
          if (segment.length) stripe.push([]);
          continue;
        }
        segment.push([fold ? x : at(u, y), y, depth + 0.014]);
      }
    const trees: XYZ[] = [],
      sizes: number[] = [];
    if (stage < 0 || !fold)
      for (let j = 1; j < 480; j++) {
        const x = side * (0.08 + rnd(j * side) * (half - 0.14)),
          z = (rnd(j + 1721) - 0.5) * 2.47;
        if (
          (fold && Math.abs(x / shortening(a) - valleyAxis(z)) < 0.21) ||
          n(3 * x, z * 3) < 0.51 ||
          (!fold && Math.abs(z - road(x)) < 0.17)
        )
          continue;
        trees.push([x, height(x, z) - 0.013, z]);
        sizes.push(0.025 + 0.052 * rnd(j + 44));
      }
    return { panels, trees, sizes, highway, stripe };
  }, [kind, side, a, stage, marker]);
  return (
    <group>
      {panels.map((g, i) => (
        <Skin key={i} geometry={g} water={i > 0} />
      ))}
      {trees.length > 0 && <Woodland trees={trees} sizes={sizes} />}
      {kind >= 2 && (
        <Line
          points={highway}
          color="#ffed9e"
          lineWidth={2}
          dashed
          dashSize={0.082}
          gapSize={0.047}
        />
      )}
      {stripe.map(
        (points, i) =>
          points.length > 1 && <Line key={i} points={points} color="#fffaaf" lineWidth={3} />,
      )}
    </group>
  );
}
