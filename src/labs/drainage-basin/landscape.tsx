import { memo, useEffect, useMemo, useRef, useLayoutEffect } from "react";
import * as THREE from "three";
import { Line } from "@react-three/drei";
import { TerrainMaterial } from "../shared/natural-world";
import { WaterRibbon } from "../shared/geomorphic-terrain";
import { landscapeRandom as random, landscapeNoise as noise } from "../shared/landscape-noise";
import {
  channels,
  position,
  rim,
  tributaryRim,
  terrain,
  world,
  type Point,
  type XYZ,
} from "./network";

function buildValley() {
  const positions: number[] = [],
    colors: number[] = [],
    uv: number[] = [],
    indices: number[] = [],
    trees: XYZ[] = [],
    sizes: number[] = [];
  const col = new THREE.Color(),
    shade = new THREE.Color();
  const columns = 300,
    rows = 248;
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= columns; i++) {
      const u = i * 2 - 40,
        v = j * 2 - 46;
      const { height: h, bank, edge, inside } = terrain(u, v);
      const k = j * (columns + 1) + i;
      positions.push(...world(u, h, v));
      uv.push(i / 110, j / 110);
      const forest = noise(u * 0.042, v * 0.042),
        tone = noise(u * 0.17, v * 0.17);
      col.set("#a7ab64").lerp(shade.set("#47764b"), forest);
      col.lerp(shade.set("#486449"), THREE.MathUtils.smoothstep(h, 0.36, 0.85) * 0.68);
      col.lerp(shade.set("#968b73"), THREE.MathUtils.smoothstep(h + 0.16 * tone, 0.75, 1.22));
      col.lerp(shade.set("#d3cebd"), THREE.MathUtils.smoothstep(h + 0.08 * tone, 1.32, 1.65));
      if (bank < 3) col.lerp(shade.set("#beaf84"), 0.75);
      if (!inside) col.lerp(shade.set("#9a936f"), 0.42);
      col.multiplyScalar((0.77 + 0.36 * tone) * (0.95 + 0.12 * noise(u * 0.32, v * 0.32)));
      colors.push(col.r, col.g, col.b);
      if (
        i &&
        j &&
        (h > 0 || positions[(k - 1) * 3 + 1] > 0 || positions[(k - columns - 1) * 3 + 1] > 0)
      ) {
        indices.push(k - columns - 2, k - 1, k, k - columns - 2, k, k - columns - 1);
      }
      if (h > 0.08 && h < 0.92 && bank > 4 && edge > 4 && forest > 0.38 && random(k + 51) < 0.075) {
        trees.push(world(u, h - 0.008, v));
        sizes.push(0.019 + 0.033 * random(k + 44));
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return { g, trees, sizes };
}
function ridgeLine(boundary: Point[]) {
  return boundary.slice(1).flatMap(([u, v], i) => {
    const [a, b] = boundary[i];
    const steps = Math.ceil(Math.hypot(u - a, v - b) / 1.6);
    return Array.from({ length: steps + 1 }, (_, j) => {
      const x = a + ((u - a) * j) / steps,
        y = b + ((v - b) * j) / steps;
      return world(x, terrain(x, y).height + 0.046, y);
    });
  });
}
export const Valley = memo(function Valley({ overlay, sub }: { overlay: boolean; sub: boolean }) {
  const { g, trees, sizes } = useMemo(buildValley, []);
  const subLine = useMemo(() => ridgeLine(tributaryRim), []);
  const line = useMemo(() => ridgeLine(rim), []);
  useEffect(() => () => g.dispose(), [g]);
  return (
    <>
      <mesh geometry={g} receiveShadow castShadow>
        <TerrainMaterial kind="grass" color="white" vertexColors side={THREE.DoubleSide} />
      </mesh>
      <Woodland trees={trees} sizes={sizes} />
      {channels.map(({ points, width }, i) => (
        <WaterRibbon
          key={i}
          path={points.map((p) => position(p, 0.009))}
          width={width / 66}
          opacity={1}
          color={i === 2 ? "#168cdd" : "#21a9e0"}
        />
      ))}
      {overlay && sub && (
        <Line
          points={subLine}
          color="#f46c48"
          dashed
          dashSize={0.065}
          gapSize={0.036}
          lineWidth={2.2}
        />
      )}
      {overlay && <Line points={line} color="#ffbe32" lineWidth={2.6} />}
    </>
  );
});

// At catchment scale a tree covers just a few pixels. Reuse one crown with
// three uneven whorls instead of drawing thousands of needles per sapling.
function Woodland({ trees, sizes }: { trees: XYZ[]; sizes: number[] }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const crown = useMemo(() => {
    const vertices: number[] = [],
      colors: number[] = [],
      faces: number[] = [];
    for (let layer = 0; layer < 3; layer++) {
      const start = vertices.length / 3,
        angle = layer * 2.1;
      vertices.push(0, 1.48 + 0.54 * layer, 0);
      colors.push(0.98, 1, 0.85);
      for (let i = 0; i < 12; i++) {
        const a = angle + (Math.PI * i) / 6,
          r = (0.63 - 0.116 * layer) * (i % 2 ? 0.69 : 1);
        vertices.push(
          r * Math.cos(a),
          0.11 + layer * 0.59 + 0.19 * random(i + layer * 33),
          r * Math.sin(a),
        );
        const brightness = 0.46 + 0.32 * random(i * 17 + layer);
        colors.push(brightness, brightness, brightness * 0.86);
        faces.push(start, start + 1 + ((i + 1) % 12), start + i + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    g.setIndex(faces);
    g.computeVertexNormals();
    return g;
  }, []);
  useEffect(() => () => crown.dispose(), [crown]);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const item = new THREE.Object3D(),
      tint = new THREE.Color(),
      light = new THREE.Color("#88a35c");
    trees.forEach((p, i) => {
      item.position.set(...p);
      item.rotation.y = 2.399 * i;
      item.scale.setScalar(sizes[i]);
      item.updateMatrix();
      m.setMatrixAt(i, item.matrix);
      m.setColorAt(i, tint.set("#215347").lerp(light, random(12 + i) * 0.83));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [trees, sizes]);
  return (
    <instancedMesh args={[crown, undefined, trees.length]} ref={mesh} castShadow receiveShadow>
      <meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={0.96} />
    </instancedMesh>
  );
}
