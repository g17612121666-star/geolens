import { useMemo, useEffect, useRef, useLayoutEffect } from "react";
import * as THREE from "three";
import { landscapeRandom as random } from "./landscape-noise";
type XYZ = [number, number, number];
// At catchment scale a tree covers just a few pixels. Reuse one crown with
// three uneven whorls instead of drawing thousands of needles per sapling.
export function Woodland({ trees, sizes }: { trees: XYZ[]; sizes: number[] }) {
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
