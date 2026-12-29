import * as T from "three";
import { useMemo, useEffect, useRef } from "react";
import { useLabFrame } from "../tick";
import { landscapeNoise as n } from "./landscape-noise";
import { Woodland } from "./woodland";
import { TerrainMaterial } from "./natural-world";
import { patch, wild, type XYZ } from "./relief-geometry";
export function Skin({
  geometry,
  stone = false,
  water = false,
}: {
  geometry: T.BufferGeometry;
  stone?: boolean;
  water?: boolean;
}) {
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} receiveShadow castShadow={stone}>
      {stone ? (
        <TerrainMaterial
          kind="rock"
          color="white"
          side={T.DoubleSide}
          vertexColors
          normalScale={new T.Vector2(0.42, 0.42)}
        />
      ) : water ? (
        <meshBasicMaterial vertexColors side={T.DoubleSide} />
      ) : (
        <meshStandardMaterial side={T.DoubleSide} vertexColors roughness={0.86} />
      )}
    </mesh>
  );
}
export function HabitatMesh({ land }: { land: ReturnType<typeof wild> }) {
  return (
    <>
      <Skin geometry={land.geometry} stone />
      {land.skirts.map((g, i) => (
        <Skin key={i} geometry={g} />
      ))}
      {land.trees.length > 0 && <Woodland trees={land.trees} sizes={land.sizes} />}
    </>
  );
}
export function Channel({
  path,
  width = 0.06,
  color = "#168daa",
  count = 6,
  pace = 2,
}: {
  path: XYZ[];
  width?: number;
  color?: string;
  count?: number;
  pace?: number;
}) {
  const curve = useMemo(() => new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p))), [path]);
  const g = useMemo(
    () =>
      patch(144, 10, (u, v, c) => {
        const p = curve.getPoint(u),
          t = curve.getTangent(u);
        const w = (v * 2 - 1) * width * (0.85 + 0.23 * n(u * 25, 6));
        c.set(color).lerp(
          new T.Color("#b2f2e6"),
          0.33 * Math.pow(Math.abs(v * 2 - 1), 3) + 0.14 * n(u * 85, v * 4),
        );
        return [
          p.x - t.z * w,
          p.y - 0.065 * Math.pow(Math.abs(2 * v - 1), 14) + 0.003 * Math.sin(u * 150 + v * 4),
          p.z + t.x * w,
        ];
      }),
    [curve, width, color],
  );
  return (
    <>
      <Skin geometry={g} water />
      {count > 0 && <Drift path={path} count={count} pace={pace} />}
    </>
  );
}
export function Drift({
  path,
  count = 6,
  pace = 2,
  color = "#ffffff",
  radius = 0.024,
}: {
  path: XYZ[];
  count?: number;
  pace?: number;
  color?: string;
  radius?: number;
}) {
  const ref = useRef<T.InstancedMesh>(null);
  const curve = useMemo(() => new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p))), [path]);
  const dot = useMemo(() => new T.Object3D(), []);
  useLabFrame((t) => {
    const m = ref.current;
    if (!m) return;
    for (let i = 0; i < count; i++) {
      const f = count === 1 ? t : (t * pace + i / count) % 1;
      curve.getPoint(f, dot.position);
      dot.position.y += radius * 0.6;
      dot.scale.setScalar(radius * (count === 1 ? 1 : Math.min(1, f * 36, (1 - f) * 36)));
      dot.updateMatrix();
      m.setMatrixAt(i, dot.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[1, 10, 7]} />
      <meshBasicMaterial color={color} />
    </instancedMesh>
  );
}
