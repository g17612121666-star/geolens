import * as THREE from "three";

// Reuse the outer vertices of the free surface. The front is a separate
// measuring section. Close the offshore end and the far bank when orbiting.
export function sectionSides(nx: number, nz: number) {
  const geometry = new THREE.BufferGeometry();
  const indices: number[] = [];
  for (let i = 0; i < nx + nz; i++) {
    const a = i * 2;
    indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  }
  geometry.setIndex(indices);
  const pos = new THREE.BufferAttribute(new Float32Array((nx + nz + 1) * 6), 3).setUsage(
    THREE.DynamicDrawUsage,
  );
  geometry.setAttribute("position", pos);
  return {
    geometry,
    update(
      surface: THREE.BufferAttribute,
      at: (i: number, j: number) => number,
      bed: (x: number, z: number) => number,
    ) {
      for (let k = 0; k <= nx + nz; k++) {
        const index = at(Math.max(0, k - nz), Math.max(0, nz - k));
        const x = surface.getX(index),
          z = surface.getZ(index),
          y = surface.getY(index);
        pos.setXYZ(2 * k, x, Math.min(y, bed(x, z)), z);
        pos.setXYZ(2 * k + 1, x, y, z);
      }
      pos.needsUpdate = true;
      geometry.computeBoundingSphere();
    },
  };
}
