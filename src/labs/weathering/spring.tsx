import { Suspense, useMemo, useRef, useEffect } from "react";
import * as T from "three";
import { Line } from "@react-three/drei";
import { calciteDissolution } from "@/lib/weathering-science";
import { landscapeRandom as rand } from "../shared/landscape-noise";
import { TerrainMaterial } from "../shared/natural-world";
import { limestone } from "./field";
import { useLabFrame } from "../tick";
const { PI, sin, cos } = Math;
const loop = Array.from(
  { length: 129 },
  (_, i) => new T.Vector3(0.6 * cos((i * PI) / 64), 0.6 * sin((i * PI) / 64) + 0.642, 0),
);
function Ions() {
  const mesh = useRef<T.InstancedMesh>(null),
    dummy = useMemo(() => new T.Object3D(), []);
  useLabFrame((t) => {
    const m = mesh.current!,
      r = 2 * calciteDissolution(t).radius;
    const count = Math.floor(28 * (1 - (1 - 0.65 * t) ** 3));
    m.count = count * 3;
    for (let i = 0; i < count; i++) {
      const born = (1 - Math.cbrt(1 - (i + 1) / 28)) / 0.65;
      const age = t - born,
        a = i * 2.399 + age * 1.45,
        h = rand(i + 2) - 0.5;
      for (let j = 0; j < 3; j++) {
        const s = a + 0.069 * (j - 1) * (1 + 2 * age),
          dist = r + 0.04 + (0.37 + 0.281 * rand(i * 19)) * (1 - Math.exp(-5 * age));
        dummy.position.set(
          dist * cos(s),
          Math.max(
            0.09,
            0.046 +
              r +
              h * r +
              0.46 * (1 - Math.exp(-4 * age)) +
              0.066 * sin(9 * age + i) +
              (j - 1) * 0.056,
          ),
          dist * sin(s),
        );
        dummy.scale.setScalar(j === 1 ? 0.028 : 0.021);
        dummy.updateMatrix();
        m.setMatrixAt(i * 3 + j, dummy.matrix);
        m.setColorAt(i * 3 + j, new T.Color(j === 1 ? "#ff8b24" : "#116d86"));
      }
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} frustumCulled={false} args={[undefined, undefined, 84]}>
      <sphereGeometry args={[1, 10, 8]} />
      <meshStandardMaterial roughness={0.35} />
    </instancedMesh>
  );
}
export function Spring({ reference }: { reference: boolean }) {
  const { g, scale } = useMemo(limestone, []),
    rock = useRef<T.Mesh>(null),
    surface = useRef<T.Mesh>(null);
  useEffect(() => () => g.dispose(), [g]);
  useLabFrame((t) => {
    const r = 2 * calciteDissolution(t).radius;
    rock.current!.scale.setScalar(r * scale(t));
    rock.current!.position.y = 0.042 + r;
    rock.current!.morphTargetInfluences![0] = t;
    surface.current!.rotation.z = t * PI * 2;
  });
  return (
    <>
      <mesh position-y={-0.065}>
        <cylinderGeometry args={[1.21, 1.16, 0.13, 96]} />
        <Suspense fallback={<meshStandardMaterial color="#385258" />}>
          <TerrainMaterial kind="rock" color="#385258" />
        </Suspense>
      </mesh>
      <mesh position-y={0.012}>
        <cylinderGeometry args={[1.125, 1.125, 0.035, 96]} />
        <Suspense fallback={<meshStandardMaterial color="#c9b694" />}>
          <TerrainMaterial kind="sand" color="#c9b694" />
        </Suspense>
      </mesh>
      <mesh args={[g]} ref={rock} position-y={0.66}>
        <Suspense fallback={<meshStandardMaterial color="#fff6df" vertexColors roughness={0.92} />}>
          <TerrainMaterial kind="rock" color="#fff6df" vertexColors roughness={0.92} />
        </Suspense>
      </mesh>
      <Ions />
      {reference && (
        <Line
          points={loop}
          rotation-y={0.135}
          color="#656254"
          lineWidth={1.7}
          dashed
          dashSize={0.046}
          gapSize={0.028}
        />
      )}
      <mesh position-y={0.7}>
        <cylinderGeometry args={[1.125, 1.125, 1.36, 96, 1, true]} />
        <meshStandardMaterial
          transparent
          opacity={0.17}
          roughness={0.28}
          depthWrite={false}
          side={T.DoubleSide}
          color="#47abb8"
        />
      </mesh>
      <mesh ref={surface} position-y={1.38} rotation-x={-PI / 2}>
        <circleGeometry args={[1.123, 96]} />
        <meshStandardMaterial
          color="#56bfcd"
          roughness={0.31}
          transparent
          opacity={0.22}
          depthWrite={false}
        />
      </mesh>
      {[0.044, 1.38, 1.51].map((y) => (
        <mesh key={y} rotation-x={PI / 2} position-y={y}>
          <torusGeometry args={[1.128, y === 1.51 ? 0.014 : 0.007, 8, 96]} />
          <meshStandardMaterial color="#74acb7" roughness={0.17} />
        </mesh>
      ))}
      <mesh position-y={0.765}>
        <cylinderGeometry args={[1.135, 1.135, 1.49, 96, 1, true]} />
        <meshPhongMaterial
          shininess={85}
          specular="#ffffff"
          color="#bad7dc"
          transparent
          opacity={0.07}
          depthWrite={false}
        />
      </mesh>
    </>
  );
}
