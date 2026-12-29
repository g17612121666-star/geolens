import { useMemo } from "react";
import { Color } from "three";
import { Line } from "@react-three/drei";
import { patch, range, type XYZ } from "../shared/relief-geometry";
import { Skin } from "../shared/relief";
import { Current } from "../shared/weather-flow";
import { landscapeNoise as n } from "../shared/landscape-noise";
import { ramp, gauss } from "../shared/shores";
import { margin, axis, slab, hinge, faultOffset } from "./margin";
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
        if (kind === 2 && Math.abs(z - 0.2 * Math.sin(x * 3)) < 0.06) c.set("#1689ad");
      }
      c.multiplyScalar(0.69 + 0.63 * f);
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
        c.multiplyScalar(0.79 + 0.36 * f);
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
              z = 0.2 * Math.sin(x * 3);
            return [x, margin(kind, x, z) + 0.025, z];
          })}
          color="#56d2ff"
          lineWidth={3}
        />
      )}
      {kind === 1 && water && side === -1 && (
        <group>
          <mesh rotation-x={-Math.PI / 2} position={[-1.25, 0, 0]}>
            <planeGeometry args={[3.18, half * 2]} />
            <meshBasicMaterial transparent opacity={0.27} depthWrite={false} color="#0585ad" />
          </mesh>
          {[-1, 1].map((d) => (
            <mesh key={d} position={[-1.25, -0.505, d * half]}>
              <planeGeometry args={[3.18, 1.01]} />
              <meshBasicMaterial
                side={2}
                transparent
                depthWrite={false}
                opacity={0.33}
                color="#057a9e"
              />
            </mesh>
          ))}
          <mesh rotation-y={-Math.PI / 2} position={[-width, -0.29, 0]}>
            <planeGeometry args={[2 * half, 0.58]} />
            <meshBasicMaterial transparent depthWrite={false} opacity={0.38} color="#0a799c" />
          </mesh>
        </group>
      )}
    </>
  );
}
export function Outcrop({ kind, t, water }: { kind: number; t: number; water: boolean }) {
  const paths = useMemo(
    () =>
      [-1, 1].map((side) =>
        range(50).map((u): XYZ => {
          if (kind === 2) return [side * 0.54, 0.4, (2 * u - 1) * side * 1.21];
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
      {kind !== 2 && (
        <Current
          points={
            kind === 0
              ? [
                  [0.2, -1.91, 1.55],
                  [0.2, -1, 1.55],
                  [0.18, -0.36, 1.55],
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
