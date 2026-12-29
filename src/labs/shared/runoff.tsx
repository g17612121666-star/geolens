import { useMemo } from "react";
import { Color } from "three";
import { valleyBed, axis, grade, halfWidth, type BasinKind } from "./valley";
import { shoreMesh, inside, ramp } from "./shores";
import { HabitatMesh, Channel, Skin, Drift } from "./relief";
import { patch, range, type XYZ } from "./relief-geometry";
import { settlement } from "./hazard-utils";
import { Buildings } from "./hazard-parts";
import { landscapeNoise as n } from "./landscape-noise";
import { CloudVolume, RainStreaks } from "../atmosphere-layers/weather-volumes";

export function Runoff({
  kind,
  q,
  rain = 0,
  urban = 0,
  snow = 0,
  dam = false,
  spread = 0,
  vertical = 1,
}: {
  kind: BasinKind;
  q: number;
  rain?: number;
  urban?: number;
  snow?: number;
  dam?: boolean;
  spread?: number;
  vertical?: number;
}) {
  const pack = Math.round(snow / 12);
  const { land, ground, houses } = useMemo(() => {
    const ground = (x: number, z: number) => valleyBed(x, z, kind);
    const built = (x: number, z: number) =>
      Math.abs(x - axis(z, kind)) > 0.49 &&
      Math.abs(x - axis(z, kind)) < 0.49 + urban * 1.54 &&
      z > -0.9 &&
      ground(x, z) < 0.57;
    const houses = settlement(
      0,
      1,
      Math.round(urban * 164),
      2.52,
      0.155,
      5,
      (x, z) => inside(x, z) && built(x, z) && ground(x, z) < 0.57,
    );
    const land = shoreMesh(
      ground,
      (x, z, y, c) => {
        const d = Math.abs(x - axis(z, kind));
        c.set("#d1b882")
          .lerp(new Color("#98aa50"), ramp((d - 0.31) / 0.26))
          .lerp(new Color("#426745"), ramp((y - 0.22) / 0.64))
          .lerp(new Color("#796956"), ramp((y - 0.68) / 0.59));
        if (built(x, z))
          c.set(Math.abs(Math.sin(9 * x) * Math.cos(z * 8)) < 0.14 ? "#726e62" : "#c4b095");
        if (pack)
          c.lerp(
            new Color("#f6ffff"),
            ramp((y + 0.12 * n(x * 6, z * 8) - 1.87 + pack * 0.045) / 0.28),
          );
      },
      (x, z) =>
        !built(x, z) &&
        Math.abs(x - axis(z, kind)) > (dam ? 1.04 : 0.5) &&
        ground(x, z) < (pack ? 1.87 - pack * 0.045 : 1.15)
          ? 0.77
          : 0,
      154,
    );
    return { land, ground, houses };
  }, [kind, urban, pack, dam]);
  const runoff = Math.round(spread * 18);
  const streams = useMemo(
    () =>
      range(8).map((u, i) =>
        range(48).map((s): XYZ => {
          const z = -1.01 + 2.52 * u + s * 0.48;
          const x = axis(z, kind) + (i % 2 ? 1 : -1) * (0.07 + (1 - s) * (0.39 + 0.067 * runoff));
          return [x, ground(x, z) + 0.034, z];
        }),
      ),
    [kind, ground, runoff],
  );
  const width = halfWidth(q);
  const { water, path } = useMemo(() => {
    const line = (z: number) =>
      dam && z < 0.36
        ? Math.max(grade(z) + 0.035, 0.344 + q * 0.16)
        : grade(z) + 0.014 + width * 0.23;
    const water = patch(28, 160, (u, v, c) => {
      const z = -2.49 + v * 5.09,
        a = 2 * u - 1;
      const w = dam && z < 0.36 ? width + (1.04 - width) * ramp((z + 1.42) / 0.92) : width;
      c.set("#11618a").lerp(new Color("#6ee2db"), 0.72 * a * a + 0.24 * n(u * 9, v * 42));
      return [axis(z, kind) + a * w, line(z) + 0.005 * Math.sin(z * 64 + u * 2), z];
    });
    const path = range(147).map((v): XYZ => {
      const z = -2.46 + 5.02 * v;
      return [axis(z, kind), line(z) + 0.018, z];
    });
    return { water, path };
  }, [width, kind, dam, q]);
  return (
    <>
      <group scale-y={vertical}>
        <HabitatMesh land={land} />
        <Buildings items={houses} ground={ground} />
        <Skin geometry={water} water />
        <Drift path={path} pace={5} count={12} radius={0.028} />
        {runoff > 0 &&
          streams.map((path, i) => (
            <Channel key={i} path={path} width={0.012 + runoff * 0.002} count={4} pace={7} />
          ))}
      </group>
      {dam && (
        <group position={[axis(0.35, kind), vertical * 0.33, 0.35]}>
          <mesh>
            <boxGeometry args={[2.16, 0.44 * vertical + 0.05, 0.12]} />
            <meshStandardMaterial color="#958b78" />
          </mesh>
          <mesh position-y={vertical * 0.22 + 0.027}>
            <boxGeometry args={[2.23, 0.044, 0.17]} />
            <meshStandardMaterial color="#dfd5bf" />
          </mesh>
        </group>
      )}
      {rain > 0 && (
        <group position={[-0.82, 2.23, -0.8]}>
          <CloudVolume
            seed={23}
            scale={[1.43, 0.55, 1.08]}
            opacity={0.47 + 0.5 * rain}
            density={32}
            tint="#9daebe"
          />
          <RainStreaks
            position={[0, -0.19, 0]}
            width={2.49}
            depth={1.54}
            height={1.75}
            count={Math.round(rain * 540) + 16}
            wind={0.17}
          />
        </group>
      )}
    </>
  );
}
