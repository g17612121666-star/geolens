import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { waterfallLip } from "@/lib/fluvial-science";
import {
  waterfallTerrain,
  margin,
  riverSection,
  CAP_BASE,
  OVERHANG,
} from "@/lib/waterfall-science";
import { landscapeRandom as random, landscapeNoise as noise } from "../shared/landscape-noise";
import { TerrainMaterial } from "../shared/natural-world";
import { Woodland } from "../shared/woodland";
import { Tag } from "../shared/kit";
import { useT } from "@/lib/i18n";
import { Cascade } from "./cascade";

type Point = [number, number, number];
const smooth = THREE.MathUtils.smoothstep;

function valley(p: number) {
  const lip = waterfallLip(p),
    nx = 320,
    nz = 216;
  const positions: number[] = [],
    colors: number[] = [],
    uv: number[] = [],
    faces: number[] = [];
  const trees: Point[] = [],
    sizes: number[] = [];
  const col = new THREE.Color(),
    tint = new THREE.Color();
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const k = j * (nx + 1) + i,
        x = (6 * i) / nx - 3,
        z = (4 * j) / nz - 2,
        d = x - lip;
      const h = waterfallTerrain(x, z, p),
        edge = margin(x, z);
      const n = noise(4.1 * x, 4.1 * z),
        m = noise(x * 13 + 5, z * 13);
      const river = riverSection(x, p, d < 0);
      const bank = Math.abs(z - river.center) - river.width;
      // Fold the headwall back beneath the cap. Keep both the lip and pool fixed.
      const face = smooth(h, 0.53, 0.9) * (1 - smooth(h, 1.36, CAP_BASE));
      const undercut = OVERHANG * 1.55 * face * (1 - smooth(d, 0.23, 0.5)) * smooth(d, 0, 0.03);
      const strat = h + 0.024 * Math.sin(4 * x + z) + 0.011 * m;
      const rough = face * (0.034 * Math.sin(strat * 39) + 0.04 * (n - 0.5));
      positions.push(x - undercut + rough * 0.4, h, z + rough * Math.sign(z));
      uv.push(x * 0.55 + 0.22 * h, z * 0.55 + 0.17 * h);
      if (
        i &&
        j &&
        (h > 0.001 || positions[3 * (k - 1) + 1] > 0.001 || positions[3 * (k - nx - 1) + 1] > 0.001)
      ) {
        faces.push(k - nx - 2, k - 1, k, k - nx - 2, k, k - nx - 1);
      }
      const green = smooth(h, 1.48, 1.72) * smooth(bank, 0.01, 0.31) * smooth(edge, 0.72, 0.92);
      const band = Math.floor(strat * 12);
      col.set("#59584f").lerp(tint.set("#998671"), 0.25 + 0.6 * random(band + 738));
      if (h >= CAP_BASE) col.set("#b39574").lerp(tint.set("#d8bf96"), n);
      col.multiplyScalar(0.6 + 0.37 * smooth(strat * 12 - band, 0, 0.17) + 0.14 * m);
      if (edge < 0.9) col.lerp(tint.set("#555c42"), 0.46);
      if (d > 0 && bank < 0.2) col.lerp(tint.set("#49554a"), 0.68);
      col.lerp(tint.set(n > 0.53 ? "#7d9648" : "#668442"), green * 0.94);
      if (edge > 0.22 && bank > 0.14 && n > 0.52)
        col.lerp(tint.set("#4c703a"), smooth(n, 0.5, 0.85) * 0.85);
      const ao = 1 - 0.29 * face - 0.22 * (1 - smooth(h, 0.35, 0.8)) - 0.12 * (1 - edge);
      col.multiplyScalar(ao * (0.73 + 0.43 * m + 0.21 * noise(x * 34, z * 34)));
      colors.push(col.r, col.g, col.b);
      if (h > 1.45 && edge > 0.94 && bank > 0.28 && n > 0.28 && random(k + 18) < 0.024) {
        trees.push([x, h - 0.038, z]);
        sizes.push(0.043 + 0.114 * random(k + 115) ** 1.7);
      }
    }
  // Close the two channel ends against the ground. The shallow water
  // edge is wet stone, the remainder follows the weathered valley bank.
  for (const end of [0, nx]) {
    const first = positions.length / 3;
    for (let j = 0; j <= nz; j++) {
      const index = j * (nx + 1) + end,
        at = index * 3;
      const x = positions[at],
        y = positions[at + 1],
        z = positions[at + 2];
      const r = riverSection(x, p, end === 0);
      const wet = Math.abs(z - r.center) <= r.width;
      const high = wet ? r.surface : y;
      positions.push(x, high, z, x, 0, z);
      uv.push(z, high, z, 0);
      colors.push(...(wet ? [0.037, 0.138, 0.14] : [0.15, 0.125, 0.085]), 0.054, 0.048, 0.038);
      const k = first + 2 * j;
      if (j) faces.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(faces);
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return { g, trees, sizes };
}

// Fractured ledges and talus share one geometry. Each block has its own
// flattened bedding, split corners and weathering, anchored in the slope.
function outcrops(p: number) {
  const lip = waterfallLip(p),
    vertices: number[] = [],
    colors: number[] = [];
  const stone = new THREE.DodecahedronGeometry(1, 0),
    pos = stone.attributes.position;
  const v = new THREE.Vector3(),
    c = new THREE.Color();
  function block(
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    seed: number,
    ledge: boolean,
  ) {
    const angle = random(seed + 314) * (ledge ? 0.42 : 3),
      cos = Math.cos(angle),
      sin = Math.sin(angle);
    const base = new THREE.Color(y > CAP_BASE ? "#b7a284" : "#7b7366");
    if (!ledge && random(seed + 87) > 0.52) base.set("#666e5a");
    base.multiplyScalar(0.46 + 0.52 * random(seed + 740));
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const jitter = 0.86 + 0.27 * noise(v.x * 4 + seed, v.z * 4 + v.y);
      const dx = v.x * rx * jitter,
        dz = v.z * rz * jitter;
      vertices.push(
        x + dx * cos - dz * sin,
        y + ry * (v.y * jitter + 0.18 * v.z),
        z + dz * cos + dx * sin,
      );
      c.copy(base).multiplyScalar(0.85 + 0.24 * v.y + 0.17 * noise(v.y * 11, seed));
      if (v.y > 0.45 && noise(x * 4, z * 5) > 0.48) c.lerp(new THREE.Color("#75803c"), 0.52);
      colors.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < 840; i++) {
    const x = -2.95 + 5.9 * random(1 + i),
      z = 3.9 * (random(1042 + i) - 0.5),
      d = x - lip;
    const h = waterfallTerrain(x, z, p),
      r = riverSection(x, p, d < 0),
      bank = Math.abs(z - r.center) - r.width;
    if (margin(x, z) < 0.94 || h < 0.12 || bank < -0.04 || (Math.abs(z) < 0.49 && d < 0.5))
      continue;
    const cliff = h > 0.64 && h < 1.55;
    const size = (cliff ? 0.045 : 0.019) + random(2450 + i) ** 2 * (cliff ? 0.118 : 0.089);
    if (h > 1.59 && bank > 0.23 && random(i) < 0.84) continue;
    block(x, h - 0.015, z, size * 1.22, size * (cliff ? 0.43 : 0.72), size, i, cliff);
  }
  for (let i = 0; i < 160; i++) {
    const d = 0.45 + random(i + 402) * (2.94 - lip - 0.45),
      x = lip + d;
    const r = riverSection(x, p, false);
    const z = r.center + (i % 2 ? 1 : -1) * (r.width + 0.27 * random(i + 2800) - 0.052);
    const h = waterfallTerrain(x, z, p),
      size = 0.024 + 0.075 * random(i + 92) ** 2;
    if (h < 0.65) block(x, h, z, size * 1.2, size * 0.77, size, 1200 + i, false);
  }
  stone.dispose();
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

export function Waterfall({
  progress,
  vertical,
  measure,
}: {
  progress: number;
  vertical: number;
  measure: boolean;
}) {
  const { g, trees, sizes } = useMemo(() => valley(progress), [progress]);
  const rocks = useMemo(() => outcrops(progress), [progress]);
  const roots = useMemo(
    () => trees.map(([x, y, z]): Point => [x, y * vertical, z]),
    [trees, vertical],
  );
  useEffect(
    () => () => {
      g.dispose();
      rocks.dispose();
    },
    [g, rocks],
  );
  const lip = waterfallLip(progress),
    tr = useT();
  return (
    <>
      <group scale={[1, vertical, 1]}>
        <mesh geometry={g} receiveShadow castShadow>
          <TerrainMaterial
            kind="rock"
            color="white"
            vertexColors
            side={THREE.DoubleSide}
            normalScale={new THREE.Vector2(0.57, 0.57)}
          />
        </mesh>
        <mesh geometry={rocks} receiveShadow castShadow>
          <meshStandardMaterial vertexColors roughness={0.93} flatShading />
        </mesh>
        <Cascade progress={progress} />
        {measure && (
          <>
            <Tag
              pos={[lip, 1.88, -0.68]}
              text={tr("Lip and resistant cap")}
              note={tr(
                "In this example harder sandstone lies on top of weaker mudstone. The plunge pool and spray wear back the weaker rock, the cap is left overhanging, and it eventually collapses, so the waterfall retreats upstream. Not every waterfall forms this way.",
              )}
              occlude={false}
            />
            <Tag
              pos={[lip + 0.89, 0.62, 0.32]}
              text={tr("Plunge pool")}
              note={tr(
                "Falling water, turbulence and swirling stones deepen a pool at the foot of the fall. The fallen blocks come from the collapsed cap. The pool depth and retreat distance are chosen, not calculated.",
              )}
              occlude={false}
            />
          </>
        )}
      </group>
      <Woodland trees={roots} sizes={sizes} />
    </>
  );
}
