import { useEffect, useMemo } from "react";
import { Color } from "three";
import { Line } from "@react-three/drei";
import { patch, range, type XYZ } from "../shared/relief-geometry";
import { Skin } from "../shared/relief";
import { Current } from "../shared/weather-flow";
import { landscapeNoise as n } from "../shared/landscape-noise";
import { ramp, gauss } from "../shared/shores";
import { margin, axis, channelZ, coast, riverBed, slab, hinge, faultOffset } from "./margin";
const width = 2.84,
  half = 1.51,
  base = -2.12;
function Block({ kind, side, water }: { kind: number; side: number; water: boolean }) {
  const skins = useMemo(() => {
    const ground = (x: number, z: number) => margin(kind, x, z);
    const edge = (z: number) => (kind === 0 ? axis(z) : kind === 1 ? hinge : 0);
    const position = (u: number, z: number) => edge(z) * (1 - u) + width * side * u;
    const top = patch(124, 127, (u, v, c) => {
      const z = (v * 2 - 1) * half,
        x = position(u, z),
        h = ground(x, z),
        f = n(x * 24, z * 24);
      if (kind === 0 || h < 0) {
        c.set("#0d2c4b")
          .lerp(new Color("#3596a0"), ramp((h + 1.04) / 1.2))
          .lerp(new Color("#ff5717"), kind === 0 ? gauss((x - axis(z)) / 0.056) : 0);
      } else {
        c.set("#c6aa6d")
          .lerp(new Color("#376838"), ramp(h / 0.23))
          .lerp(new Color("#62473c"), ramp((h - 0.3) / 0.43))
          .lerp(new Color("#ede1cb"), ramp((h - 0.77) / 0.31));
      }
      const offset = Math.abs(x - axis(z));
      if (kind === 0) {
        const basalt = ramp(offset / 1.6);
        const fabric = Math.sin(offset * 32 + 0.62 * n(8 * x, 6 * z));
        c.lerp(new Color("#293747"), 0.46 * basalt).multiplyScalar(0.92 + 0.14 * fabric);
        c.lerp(new Color("#ffb143"), gauss(offset / 0.026));
      }
      if (kind === 2) {
        const bank = Math.min(Math.abs(z - channelZ(x)), Math.abs(x));
        if (bank < 0.13) c.set("#bda068");
        if (Math.abs(z - channelZ(x)) < 0.078) c.set("#0075ae");
      }
      const shade = ground(x + 0.029, z) - h;
      c.multiplyScalar((0.75 + 0.49 * f) * Math.max(0.52, Math.min(1.2, 0.94 + shade * 4)));
      return [x, h, z];
    });
    const faces = [0, 1, 2, 3].map((i) =>
      patch(142, 105, (u, v, c) => {
        const z = i < 2 ? (i ? half : -half) : (u * 2 - 1) * half,
          x = position(i < 2 ? u : i - 2, z);
        const h = ground(x, z),
          y = base + (h - base) * v,
          f = n(17 * x + z, 23 * y);
        const d = h - y;
        c.set("#51232c").lerp(new Color("#d54c20"), ramp(d / 1.78));
        if (kind === 0) {
          const lith = 0.17 + 0.42 * ramp(Math.abs(x - axis(z)) / 2.4);
          if (d < lith) c.set(d < 0.095 ? "#373741" : "#6d5961");
          c.lerp(new Color("#ffae23"), gauss((x - axis(z)) / (0.073 + 0.27 * d * d)));
        } else if (kind === 1) {
          const depth = slab(x) - y;
          if (x > hinge && d < 0.62) c.set(d < 0.14 ? "#674334" : "#ae7950");
          if (depth >= 0 && depth < 0.33) c.set(depth < 0.079 ? "#b3d7d7" : "#264260");
          if (depth < 0 && x > 0.28)
            c.lerp(
              new Color("#ff9625"),
              gauss((x - 1.12 + 0.12 * Math.sin(y * 6)) / (0.055 + 0.15 * ramp(-y))),
            );
        } else {
          c.set("#84614a").lerp(
            new Color("#cd985d"),
            0.48 + 0.37 * Math.sin(18 * y + x * 1.36 + z * 0.63),
          );
          if (Math.abs(x) < 0.03) c.set("#372529");
        }
        const bedding = kind === 2 ? 0.105 * Math.sin(y * 103 + x * 8 + z * 4 + f) : 0;
        c.multiplyScalar(0.79 + 0.36 * f + bedding);
        return [x, y, z];
      }),
    );
    return [top, ...faces];
  }, [kind, side]);
  return (
    <>
      {skins.map((geometry, i) => (
        <Skin key={i} geometry={geometry} water={i > 0} />
      ))}
      {kind === 2 && (
        <Line
          points={range(90).map((u): XYZ => {
            const x = u * width * side,
              z = channelZ(x);
            return [x, margin(kind, x, z) + 0.025, z];
          })}
          color="#189ddd"
          lineWidth={5}
        />
      )}
      {kind === 1 && water && side === -1 && <TrenchWater />}
    </>
  );
}
function TrenchWater() {
  const panels = useMemo(() => {
    const shore = range(129).map((v) => coast((2 * v - 1) * half));
    const edge = (v: number) => shore[Math.round(v * 128)];
    const water = patch(144, 128, (u, v, c) => {
      const z = (2 * v - 1) * half,
        x = -width + (width + edge(v)) * u;
      const depth = Math.max(0, -margin(1, x, z));
      c.set("#b6fff5")
        .lerp(new Color("#098caa"), ramp(depth * 4))
        .lerp(new Color("#063764"), ramp(depth));
      c.multiplyScalar(0.85 + 0.34 * n(x * 64, z * 105));
      return [x, 0, z];
    });
    const sides = [0, 1, 2].map((i) =>
      patch(154, 10, (u, v, c) => {
        const z = i === 2 ? (2 * u - 1) * half : (2 * i - 1) * half;
        const x = i === 2 ? -width : -width + (width + edge(i)) * u;
        const y = Math.min(0, margin(1, x, z)) * (1 - v);
        c.set("#44cfc9").lerp(new Color("#05224d"), ramp(-y * 1.25));
        return [x, y, z];
      }),
    );
    return [water, ...sides];
  }, []);
  useEffect(() => () => panels.forEach((p) => p.dispose()), [panels]);
  return (
    <>
      {panels.map((geometry, i) => (
        <mesh key={i} geometry={geometry}>
          <meshBasicMaterial
            vertexColors
            side={2}
            transparent
            opacity={i ? 0.52 : 0.41}
            depthWrite={false}
          />
        </mesh>
      ))}
    </>
  );
}
export function Outcrop({ kind, t, water }: { kind: number; t: number; water: boolean }) {
  const paths = useMemo(
    () =>
      [-1, 1].map((side) =>
        range(50).map((u): XYZ => {
          if (kind === 2) return [side * 0.54, 0.53, (2 * u - 1) * side * 1.21];
          if (kind === 1) {
            const x = side < 0 ? -2.68 + 3.87 * u : 2.65 - 2.21 * u;
            return [x, side < 0 ? slab(x) - 0.16 : -0.14, half + 0.036];
          }
          const x = axis(half) + side * (0.18 + 2.27 * u);
          return [x, margin(kind, x, half) - 0.16, half + 0.036];
        }),
      ),
    [kind],
  );
  return (
    <group>
      {[-1, 1].map((side, i) => (
        <group key={side}>
          <group position-z={kind === 2 ? faultOffset(side, t) : 0}>
            <Block side={side} kind={kind} water={water} />
          </group>
          <Current points={paths[i]} size={0.09} color="#ffed87" count={3} pace={1} />
        </group>
      ))}
      {kind === 2 && Math.abs(t - 0.5) > 0.0001 && (
        <Line
          points={[-1, 1].map((side): XYZ => [0, riverBed(0) + 0.025, faultOffset(side, t)])}
          color="#189ddd"
          lineWidth={5}
        />
      )}
      {kind !== 2 && (
        <Current
          points={
            kind === 0
              ? [
                  [axis(half), -1.91, 1.55],
                  [axis(half), -1, 1.55],
                  [axis(half), margin(0, axis(half), half) - 0.02, 1.55],
                ]
              : [
                  [1.21, -1.31, 1.55],
                  [1.05, -0.26, 1.55],
                  [1.12, 0.43, 1.55],
                ]
          }
          color="#ffe1a0"
          size={0.068}
          count={3}
        />
      )}
    </group>
  );
}
