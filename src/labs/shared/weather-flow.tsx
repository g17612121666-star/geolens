import { useMemo, useLayoutEffect, useRef } from "react";
import * as T from "three";
import { Line } from "@react-three/drei";
import { useLabFrame } from "../tick";
import type { XYZ } from "./relief-geometry";
import { landscapeNoise as noise } from "./landscape-noise";

// One instanced cloud field. A common sun direction and a darker base
// tie separate turrets together as a single bank.
export type Puff = [number, number, number, number, number, number, number];
export function Billows({ puffs, embers = false }: { puffs: Puff[]; embers?: boolean }) {
  const ref = useRef<T.InstancedMesh>(null);
  const shape = useMemo(() => {
    const g = new T.IcosahedronGeometry(1, 3),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        r = 0.89 + 0.19 * noise(3 * x + z, 3 * y - z) + 0.08 * noise(8 * x + y, 9 * z + y);
      p.setXYZ(i, x * r, y * r, z * r);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new T.Object3D(),
      c = new T.Color();
    puffs.forEach(([x, y, z, w, h, d, light], i) => {
      m.position.set(x, y, z);
      m.rotation.y = i * 2.4;
      m.scale.set(w, h, d);
      m.updateMatrix();
      mesh.setMatrixAt(i, m.matrix);
      mesh.setColorAt(
        i,
        c
          .set(embers ? "#ff3000" : "#52637d")
          .lerp(new T.Color(embers ? "#ffdd57" : "#fffdf6"), light),
      );
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
  }, [puffs, embers]);
  return (
    <instancedMesh ref={ref} args={[shape, undefined, puffs.length]}>
      {embers ? <meshBasicMaterial toneMapped={false} /> : <meshStandardMaterial roughness={1} />}
    </instancedMesh>
  );
}

export function Current({
  points,
  color,
  count = 4,
  pace = 2,
  size = 0.075,
  opacity = 0.68,
}: {
  points: XYZ[];
  color: string;
  count?: number;
  pace?: number;
  size?: number;
  opacity?: number;
}) {
  const arrows = useRef<T.InstancedMesh>(null);
  const curve = useMemo(
    () => new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
    [points],
  );
  const { m, up } = useMemo(() => ({ m: new T.Object3D(), up: new T.Vector3(0, 1, 0) }), []);
  useLabFrame((t) => {
    const mesh = arrows.current;
    if (!mesh) return;
    for (let i = 0; i < count; i++) {
      const u = (0.12 + i / count + t * pace) % 1;
      curve.getPointAt(u, m.position);
      m.quaternion.setFromUnitVectors(up, curve.getTangentAt(u));
      m.scale.setScalar(size * Math.min(1, u * 18, (1 - u) * 18));
      m.updateMatrix();
      mesh.setMatrixAt(i, m.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      <Line points={points} color={color} lineWidth={1.8} transparent opacity={opacity} />
      <instancedMesh
        ref={arrows}
        args={[undefined, undefined, count]}
        frustumCulled={false}
        userData={{ noFit: true }}
      >
        <coneGeometry args={[0.81, 2.9, 10]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
