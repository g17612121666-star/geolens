import { Suspense, memo, useMemo, useEffect, useRef, useLayoutEffect } from "react";
import * as T from "three";
import { useTexture } from "@react-three/drei";
import { NaturalTree } from "../shared/natural-world";
import { landscapeRandom as rand, landscapeNoise as noise } from "../shared/landscape-noise";
import { useLabFrame } from "../tick";
import { cliff, H, seam, stateAt, rootWidth, rootPoint, clamp, joint } from "./field";
const { sin, cos, PI } = Math;
function baseGeometry() {
  const g = new T.SphereGeometry(1, 112, 38),
    p = g.attributes.position;
  const colors = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      y = p.getY(i);
    const a = noise(x * 6, z * 6);
    const r = 0.96 + 0.085 * a + 0.035 * noise(x * 16, z * 21);
    const h = y >= 0 ? -0.11 + 0.13 * Math.pow(y, 0.35) + 0.062 * (a - 0.5) : -0.11 + 0.115 * y;
    g.attributes.uv.setXY(i, 0.5 + 0.48 * x, 0.5 + 0.48 * z);
    p.setXYZ(i, 1.62 * x * r, h, 1.04 * z * r);
    colors.push(
      ...new T.Color("#72503d")
        .lerp(new T.Color("#7a913c"), clamp(2.5 * a - 0.94))
        .multiplyScalar(3.2 + 7.4 * clamp(3 * (1 - y)))
        .toArray(),
    );
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}
function Relief({ ground = false }: { ground?: boolean }) {
  const [photo, bump] = useTexture(
    ground
      ? ["/textures/pbr/forest_ground_04_diff.webp", "/textures/pbr/forest_ground_04_rough.webp"]
      : ["/textures/pbr/rock_face_diff.webp", "/textures/pbr/rock_face_disp.webp"],
  );
  const map = useMemo(() => {
    const m = photo.clone();
    m.colorSpace = T.SRGBColorSpace;
    m.anisotropy = 4;
    m.needsUpdate = true;
    return m;
  }, [photo]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <meshStandardMaterial
      vertexColors
      map={map}
      bumpMap={bump}
      bumpScale={ground ? 0.018 : 0.041}
      roughness={0.94}
    />
  );
}
const Foot = memo(function Foot() {
  const geometry = useMemo(baseGeometry, []);
  const pebbles = useRef<T.InstancedMesh>(null);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useLayoutEffect(() => {
    const d = new T.Object3D(),
      mesh = pebbles.current!;
    for (let i = 0; i < 145; i++) {
      const a = rand(i + 420) * PI * 2,
        r = 0.68 + 0.28 * rand(i + 980),
        s = 0.015 + 0.068 * rand(i * 43) ** 3;
      d.position.set(r * cos(a) * 1.49, -0.01 + s * 0.24, r * sin(a));
      d.rotation.set(rand(i), a, rand(i + 9));
      d.scale.set(1.4 * s, 0.75 * s, s);
      d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
      mesh.setColorAt(i, new T.Color(["#987560", "#7f7966", "#c1a17c", "#524132"][i % 4]));
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <>
      <mesh geometry={geometry}>
        <Suspense fallback={<meshStandardMaterial vertexColors />}>
          <Relief ground />
        </Suspense>
      </mesh>
      <instancedMesh ref={pebbles} args={[undefined, undefined, 145]}>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial roughness={0.91} />
      </instancedMesh>
    </>
  );
});
function Wall({ side, root, real }: { side: number; root: boolean; real: boolean }) {
  const g = useMemo(() => cliff(side), [side]);
  const ref = useRef<T.Mesh>(null);
  useEffect(() => () => g.dispose(), [g]);
  useLabFrame((t) => {
    ref.current!.position.x = (side * (root ? rootWidth(t) : stateAt(t, real).gap)) / 2;
  });
  return (
    <mesh ref={ref} geometry={g}>
      <Suspense fallback={<meshStandardMaterial vertexColors />}>
        <Relief />
      </Suspense>
    </mesh>
  );
}
function Water({ real }: { real: boolean }) {
  const g = useMemo(seam, []);
  useEffect(() => () => g.dispose(), [g]);
  const mesh = useRef<T.Mesh>(null),
    level = useMemo(() => ({ value: 0 }), []);
  useLabFrame((t) => {
    const frame = stateAt(t, real);
    mesh.current!.morphTargetInfluences![0] = (frame.gap - 0.04) / 0.04;
    level.value = frame.level;
  });
  return (
    <mesh ref={mesh} args={[g]}>
      <meshStandardMaterial
        roughness={0.24}
        emissive="#103948"
        onBeforeCompile={(s) => {
          s.uniforms.level = level;
          s.vertexShader =
            "varying vec3 local;\n" +
            s.vertexShader.replace(
              "#include <begin_vertex>",
              "#include <begin_vertex>\nlocal=position;",
            );
          s.fragmentShader =
            "varying vec3 local;uniform float level;\n" +
            s.fragmentShader.replace(
              "#include <color_fragment>",
              `
 float y=local.y;
 float streak=sin(48.*local.z+2.*sin(13.*y)+3.*sin(local.z*23.+y*12.));
 float vein=pow(abs(streak),17.);
 float glint=sin(y*70.+local.z*33.);
 vec3 ice=mix(vec3(.19,.65,.86),vec3(.91,1.,1.),.31+.49*vein+.13*glint);
 vec3 water=vec3(.002,.146,.37)*(.85+.12*streak+.05*glint);
 diffuseColor.rgb=y>=level?ice:water;
 if(level>.001&&level<1.399&&abs(y-level)<.009)diffuseColor.rgb=vec3(1.,.51,.036);
 `,
            );
        }}
      />
    </mesh>
  );
}
function rootGeometry() {
  const g = new T.BufferGeometry(),
    indices = [];
  for (let k = 0; k < 13; k++)
    for (let j = 0; j < 30; j++)
      for (let i = 0; i < 8; i++) {
        const a = (k * 31 + j) * 8 + i,
          b = (k * 31 + j) * 8 + ((i + 1) % 8);
        indices.push(a, b, a + 8, b, b + 8, a + 8);
      }
  g.setIndex(indices);
  g.setAttribute("position", new T.BufferAttribute(new Float32Array(13 * 31 * 8 * 3), 3));
  return g;
}
function Roots() {
  const g = useMemo(rootGeometry, []),
    tree = useRef<T.Group>(null);
  useEffect(() => () => g.dispose(), [g]);
  useLabFrame((t) => {
    tree.current!.scale.setScalar(0.19 + 0.45 * t);
    const p = g.attributes.position;
    for (let k = 0; k < 13; k++) {
      const a = k === 0 ? 0 : 0.05 + 0.46 * rand(k + 4);
      for (let j = 0; j <= 30; j++) {
        const u = j / 30,
          [x, y, z] = rootPoint(t, u, k);
        const radius =
          rootWidth(t) *
          0.5 *
          (k === 0 ? 1 : 0.29) *
          clamp((t * 0.85 + 0.15 - a) * 11) *
          (1 - 0.96 * u ** 3);
        for (let i = 0; i < 8; i++) {
          const phi = (i * PI) / 4;
          p.setXYZ(
            (k * 31 + j) * 8 + i,
            x + radius * cos(phi),
            y + 0.21 * radius * sin(phi),
            z + 1.76 * radius * sin(phi),
          );
        }
      }
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
  });
  return (
    <>
      <mesh geometry={g} frustumCulled={false}>
        <meshStandardMaterial color="#ad632e" roughness={0.9} side={T.DoubleSide} />
      </mesh>
      <mesh visible={false} userData={{ fitProxy: true }} position={[0.1, 2.32, 0.41]}>
        <boxGeometry args={[1.06, 1.85, 1.1]} />
      </mesh>
      <group ref={tree} position={[joint(H, 0.41), H - 0.029, 0.41]}>
        <Suspense fallback={null}>
          <NaturalTree kind="broadleaf" seed={18} />
        </Suspense>
      </group>
    </>
  );
}
export function JointSite({
  root,
  real,
  inspect,
}: {
  root: boolean;
  real: boolean;
  inspect: boolean;
}) {
  return (
    <>
      <Foot />
      <Wall side={-1} root={root} real={real} />
      {!inspect && <Wall side={1} root={root} real={real} />}
      {root ? <Roots /> : <Water real={real} />}
    </>
  );
}
