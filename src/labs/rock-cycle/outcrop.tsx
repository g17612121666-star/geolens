import { memo, useMemo, useEffect, useRef } from "react";
import * as T from "three";
import { Line } from "@react-three/drei";
import { landscapeNoise as n, landscapeRandom as rand } from "../shared/landscape-noise";
import { useLabFrame } from "../tick";
import { B, F, W, river, water, width, relief, sat, pathFor, isotherm, depthY } from "./province";
const { sin, cos, exp, abs, hypot, min } = Math;
type Point = [number, number, number];
function grid(
  nx: number,
  ny: number,
  point: (u: number, v: number) => Point,
  tint?: (x: number, y: number, z: number) => T.Color,
) {
  const g = new T.PlaneGeometry(1, 1, nx, ny),
    p = g.attributes.position,
    uv = g.attributes.uv;
  const colors = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const q = point(uv.getX(i), uv.getY(i));
    p.setXYZ(i, ...q);
    if (tint) tint(...q).toArray(colors, i * 3);
  }
  if (tint) g.setAttribute("color", new T.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}
function strata() {
  const w = 1024,
    h = 512,
    data = new Uint8Array(w * h * 4);
  const palette = [
    "#342f39",
    "#80645e",
    "#534857",
    "#ccb296",
    "#885238",
    "#e6b673",
    "#925e43",
    "#b78152",
    "#513c35",
    "#dad0c0",
    "#ffd35a",
    "#d92d08",
    "#ff8223",
    "#562322",
    "#e7c0ae",
    "#372e30",
  ].map((c) => new T.Color(c));
  const col = new T.Color();
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = ((i / w) * 2 - 1) * W,
        y = B + (j / h) * 3.45,
        k = (w * j + i) * 4;
      const l = n(4 * x, 6 * y),
        m = n(14 * x, 18 * y),
        grain = n(x * 191, y * 208);
      const fold =
        y +
        0.32 * sin(x * 1.74 + 1.4 * y) +
        0.16 * sin(5 * x - 3 * y) +
        0.042 * sin(11 * x + y * 5) +
        0.043 * l +
        0.014 * m;
      const bed = y - 0.14 * cos(x * 2.25) + 0.075 * x + 0.23 * exp(-x * x) + 0.036 * l + 0.009 * m;
      const zone = y + 0.75 + 0.69 * sat(x * 0.58) + 0.11 * cos(2 * x) + 0.08 * l;
      if (zone < 0) {
        const band = sin(36 * fold + 2 * sin(17 * fold)) + 0.55 * sin(111 * fold) + 0.3 * m;
        col
          .copy(palette[0])
          .lerp(palette[1], sat(0.44 + 0.34 * band))
          .lerp(palette[9], sat((band - 1.26) * 2) * 0.86);
      } else {
        const layer = Math.floor(12 * bed);
        col.copy(palette[[4, 5, 6, 7, 8, 3, 7, 6, 4, 3, 5][Math.abs(layer + 77) % 11]]);
        col.multiplyScalar(0.73 + 0.23 * sin(237 * bed) + 0.14 * l);
      }
      const pluton =
        hypot((x + 0.83 + 0.1 * sin(6 * y)) / 0.73, (y + 0.37) / 0.68) +
        0.16 * (l - 0.5) +
        0.06 * m;
      if (pluton < 1.1) {
        col.copy(palette[15]);
        if (pluton < 1)
          col
            .copy(palette[14])
            .lerp(palette[15], sat((grain - 0.52) * 3))
            .lerp(palette[9], m * 0.4);
      }
      const lens =
        hypot((x + 2.18) / 0.73, (y + 1.46 + 0.07 * cos(4 * x)) / 0.36) +
        0.32 * (l - 0.5) +
        0.11 * m;
      const vent = abs(x + 2.18 + 0.048 * sin(7 * y) + 0.056 * (l - 0.5)) - 0.046;
      const sill = abs(y - 0.51 * (x + 2.18) + 0.97 + 0.043 * l);
      const a = min(
        lens,
        y > -1.46 ? vent * 16 + 0.56 : 9,
        x > -2.2 && x < -0.98 ? sill * 21 + 0.54 : 9,
      );
      if (a < 1.36) col.lerp(palette[13], sat((1.36 - a) * 3));
      if (a < 1.12)
        col
          .copy(palette[11])
          .lerp(palette[12], sat(1.23 - a + 0.54 * sin(16 * y + 4 * l + 6 * x)))
          .lerp(palette[10], sat((1 - a) * 1.4 + 0.45 * m));
      col.multiplyScalar(0.69 + 0.47 * grain + 0.19 * m).convertLinearToSRGB();
      data[k] = min(255, col.r * 255);
      data[k + 1] = min(255, col.g * 255);
      data[k + 2] = min(255, col.b * 255);
      data[k + 3] = 255;
    }
  const tex = new T.DataTexture(data, w, h);
  tex.colorSpace = T.SRGBColorSpace;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipMapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}
function build() {
  const land = grid(
    244,
    114,
    (u, v) => {
      const x = (2 * u - 1) * W,
        z = (1 - 2 * v) * F;
      return [x, relief(x, z), z];
    },
    (x, y, z) => {
      const d = hypot(x + 2.18, z + 0.28),
        m = n(16 * x, 19 * z),
        l = n(4 * x, 4 * z);
      const c = new T.Color("#365434")
        .lerp(new T.Color("#9ea454"), l)
        .lerp(new T.Color("#d7bd83"), sat((0.22 - y) * 6));
      if (d < 1.48 + 0.23 * l) c.lerp(new T.Color("#56443c"), sat((1.57 - d) * 2));
      c.lerp(new T.Color("#8c7a6d"), sat((y - 0.64 + 0.38 * m) * 2.3));
      c.lerp(new T.Color("#ecf3ed"), sat((y - 1.5 + 0.21 * m) * 5));
      if (d < 0.87) c.lerp(new T.Color("#403331"), sat((0.87 - d) * 2.5));
      if (d < 0.25) c.set(d < 0.17 ? "#ff6320" : "#572818");
      return c.multiplyScalar(0.41 + 0.44 * m);
    },
  );
  const section = grid(244, 1, (u, v) => {
    const x = (u * 2 - 1) * W;
    return [x, B + v * (relief(x, F) - B), F];
  });
  for (let i = 0; i < section.attributes.uv.count; i++)
    section.attributes.uv.setY(i, (section.attributes.position.getY(i) - B) / 3.45);
  const walls = [-1, 1].map((s) =>
    grid(114, 1, (u, v) => {
      const z = (u * 2 - 1) * F;
      return [s * W, B + v * (relief(s * W, z) - B), z];
    }),
  );
  const back = grid(244, 1, (u, v) => {
    const x = (u * 2 - 1) * W;
    return [x, B + v * (relief(x, -F) - B), -F];
  });
  const stream = grid(164, 4, (u, v) => {
    const x = -1.48 + u * 3.63;
    return [x, water(x) + 0.006 - 0.02 * sat((x - 1.88) / 0.27), river(x) + (1 - 2 * v) * width(x)];
  });
  const sea = grid(
    54,
    90,
    (u, v) => {
      const x = 1.9 + u * (W - 1.9);
      return [x, 0.002 * sin(x * 45 + v * 13) * cos(v * 112), F * (1 - 2 * v)];
    },
    (x, _, z) =>
      new T.Color("#7ad7bf")
        .lerp(new T.Color("#085683"), sat(x - 2 + 0.17 * n(x * 12, z * 9)))
        .multiplyScalar(0.73 + 0.35 * n(51 * x + 2 * sin(z * 12), 12 * z)),
  );
  const ocean = grid(60, 1, (u, v) => {
    const x = 1.9 + u * (W - 1.9);
    return [x, min(0, relief(x, F)) * (1 - v), F];
  });
  return { land, section, back, walls, stream, sea, ocean, map: strata() };
}
const Province = memo(function Province() {
  const g = useMemo(build, []);
  useEffect(
    () => () => {
      g.map.dispose();
      g.walls.forEach((w) => w.dispose());
      for (const obj of Object.values(g)) if (obj instanceof T.BufferGeometry) obj.dispose();
    },
    [g],
  );
  return (
    <>
      <mesh geometry={g.land}>
        <meshStandardMaterial vertexColors roughness={0.92} flatShading />
      </mesh>
      <mesh geometry={g.section}>
        <meshBasicMaterial map={g.map} toneMapped={false} />
      </mesh>
      {[...g.walls, g.back].map((geo, i) => (
        <mesh key={i} geometry={geo}>
          <meshStandardMaterial side={T.DoubleSide} color="#57433e" />
        </mesh>
      ))}
      <mesh position-y={B} rotation-x={Math.PI / 2}>
        <planeGeometry args={[2 * W, 2 * F]} />
        <meshStandardMaterial color="#3b2c28" />
      </mesh>
      <mesh geometry={g.stream}>
        <meshBasicMaterial color="#157d9d" toneMapped={false} />
      </mesh>
      <mesh geometry={g.sea}>
        <meshBasicMaterial vertexColors toneMapped={false} />
      </mesh>
      <mesh geometry={g.ocean}>
        <meshBasicMaterial color="#227691" />
      </mesh>
      <Flow />
      <Woodland />
    </>
  );
});
function Flow() {
  const mesh = useRef<T.InstancedMesh>(null);
  const dummy = useMemo(() => new T.Object3D(), []);
  useLabFrame((t) => {
    for (let i = 0; i < 64; i++) {
      const x = -1.46 + 3.59 * ((rand(i) + t * 3) % 1);
      dummy.position.set(
        x,
        water(x) + 0.013 - 0.02 * sat((x - 1.88) / 0.27),
        river(x) + width(x) * 0.98 * (rand(i + 12) - 0.5),
      );
      dummy.rotation.y = -Math.atan(0.72 * cos(4 * x) - 0.68 * sin(8 * x));
      dummy.scale.set(0.015 + rand(i) * 0.022, 0.005, 0.009);
      dummy.updateMatrix();
      mesh.current!.setMatrixAt(i, dummy.matrix);
    }
    mesh.current!.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, 64]} frustumCulled={false}>
      <sphereGeometry args={[1, 6, 4]} />
      <meshBasicMaterial color="#beedee" />
    </instancedMesh>
  );
}
export function Outcrop({
  route,
  temp,
  pressure,
  guides,
}: {
  route: number;
  temp: number;
  pressure: number;
  guides: boolean;
}) {
  const curve = useMemo(
    () => new T.CatmullRomCurve3(pathFor(route).map(([x, y]) => new T.Vector3(x, y, F + 0.052))),
    [route],
  );
  const points = useMemo(() => curve.getSpacedPoints(120), [curve]);
  const tracer = useRef<T.Group>(null);
  useLabFrame((t) => {
    tracer.current!.position.copy(curve.getPointAt(t));
  });
  return (
    <>
      <Province />
      {guides && (
        <>
          <Line
            points={Array.from({ length: 101 }, (_, i) => {
              const x = W * (i / 50 - 1);
              return [x, isotherm(x, temp), F + 0.02] as Point;
            }).filter(([, y]) => y >= B)}
            color="#ffa342"
            lineWidth={2}
          />
          <Line
            points={[
              [-W, depthY(pressure), F + 0.02],
              [W, depthY(pressure), F + 0.02],
            ]}
            color="#fff"
            dashed
            dashSize={0.081}
            gapSize={0.061}
            lineWidth={1.6}
          />
        </>
      )}
      <Line points={points} lineWidth={5.6} color="#093737" depthWrite={false} />
      <Line
        points={points}
        renderOrder={2}
        lineWidth={3.3}
        color="#adffef"
        dashed
        dashSize={0.079}
        gapSize={0.034}
      />
      <group position={points[120]}>
        <mesh>
          <torusGeometry args={[0.106, 0.018, 8, 32]} />
          <meshBasicMaterial color="#fff4d8" />
        </mesh>
      </group>
      <group ref={tracer}>
        <mesh>
          <sphereGeometry args={[0.094, 20, 16]} />
          <meshStandardMaterial color="#ffc34b" emissive="#cf6205" />
        </mesh>
        <mesh position-z={0.05}>
          <torusGeometry args={[0.116, 0.015, 8, 32]} />
          <meshBasicMaterial color="#fff" />
        </mesh>
      </group>
    </>
  );
}

function Woodland() {
  const geometry = useMemo(() => {
    const positions: number[] = [],
      colors: number[] = [];
    for (let i = 0; i < 1900; i++) {
      const x = rand(i * 9) * 4.8 - 2.9,
        z = rand(i * 9 + 1) * 2.69 - 1.35,
        y = relief(x, z);
      if (
        y < 0.155 ||
        y > 0.89 ||
        Math.abs(z - river(x)) < width(x) + 0.09 ||
        n(x * 2, z * 2) < 0.48 ||
        Math.hypot(x + 2.18, z + 0.28) < 1.1
      )
        continue;
      const h = 0.049 + 0.091 * rand(i * 9 + 2),
        r = h * 0.26;
      const c = new T.Color("#183f33").lerp(new T.Color("#628344"), rand(i * 9 + 3));
      for (let j = 0; j < 5; j++) {
        const a = j * Math.PI * 0.4,
          b = (j + 1) * Math.PI * 0.4;
        positions.push(
          x + r * cos(b),
          y - 0.022,
          z + r * sin(b),
          x + r * cos(a),
          y - 0.022,
          z + r * sin(a),
          x,
          y + h,
          z,
        );
        colors.push(...c.toArray(), ...c.toArray(), ...c.clone().multiplyScalar(1.37).toArray());
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial side={T.DoubleSide} vertexColors />
    </mesh>
  );
}
