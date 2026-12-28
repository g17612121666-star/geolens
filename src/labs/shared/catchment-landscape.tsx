import { useLabFrame } from "../tick";
import { useRef, useMemo, useEffect } from "react";
import { Line } from "@react-three/drei";
import { terrainBlockGeometry } from "./science-geometry";
import { TerrainMaterial, PlantStand } from "./natural-world";
import { WaterRibbon, GrassPatch, DebrisField } from "./geomorphic-terrain";
import * as THREE from "three";
import { TimeMarkers } from "./time-markers";
import { Buildings } from "./hazard-parts";
import { farmland, settlement } from "./hazard-utils";
import { CloudVolume, RainStreaks } from "../atmosphere-layers/weather-volumes";
import { landscapeRandom as random, landscapeNoise as noise } from "./landscape-noise";
import { catchmentHeight, catchmentRelief, streamDistance } from "./catchment-height";
// The storm view bends the whole drainage network, keeping the confluence fixed.
// The separate drainage-basin lab retains its straight labelled teaching transects.
function bend(x: number) {
  return Math.sin((x * Math.PI) / 2) * (0.15 + 0.09 * Math.cos(5 * x));
}
function stormHeight(x: number, z: number) {
  const local = z - bend(x);
  const d = streamDistance(x, local);
  const relief = catchmentRelief(x, local);
  const rock = 0.13 * (noise(x * 3, z * 3) - 0.46) + 0.055 * (noise(x * 9, z * 9) - 0.5);
  const shoulder =
    THREE.MathUtils.smoothstep(d, 0.12, 0.65) * THREE.MathUtils.smoothstep(relief, 0.08, 0.55);
  return relief + rock * shoulder;
}
const trees = Array.from({ length: 130 }, (_, i) => {
  const x = -1.85 + random(i + 3) * 3.7,
    z = -1.48 + random(i + 611) * 2.96;
  return [x, catchmentHeight(x, z), z] as [number, number, number];
}).filter(([x, y, z]) => streamDistance(x, z) > 0.22 && y < 1);
export function CatchmentLandscape({
  urban = 0,
  rain = 0,
  flow = 0.2,
  divide = false,
  runoff,
}: {
  urban?: number;
  rain?: number;
  flow?: number;
  divide?: boolean;
  runoff?: number;
}) {
  const storm = runoff !== undefined;
  const height = storm ? stormHeight : catchmentRelief;
  const offset = storm ? bend : () => 0;
  // Nothing here reads lab time while rendering: the flow markers and the rain move every drawn
  // frame, so the landscape re-renders only when its own settings change.
  const geometry = useMemo(() => {
    const g = terrainBlockGeometry(height, 5.12, 4.32, 200, -0.09),
      p = g.attributes.position,
      c = new Float32Array(p.count * 3),
      col = new THREE.Color(),
      tone = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        n = noise(x * 3 + 4, z * 3),
        d = streamDistance(x, storm ? z - bend(x) : z);
      // Valley meadows and fields, wooded mid-slopes, upland moor and rock near the divide.
      col.copy(farmland(x * 1.4, z * 1.4, 0.32));
      col.lerp(tone.set("#4f6b3c"), THREE.MathUtils.smoothstep(y, 0.28, 0.42) * 0.7);
      col.lerp(tone.set("#8a7b5c"), THREE.MathUtils.smoothstep(y, 0.62, 0.78) * 0.8);
      col.lerp(tone.set("#7a5f6b"), THREE.MathUtils.smoothstep(y, 0.75, 0.9) * n * 0.6);
      if (y > 0.82 && n > 0.62) col.lerp(tone.set("#8d877c"), 0.8);
      if (d < 0.1) col.lerp(tone.set("#5f8a4a"), 0.6);
      // Impervious surfaces spread across the lower catchment as urban cover rises.
      if (urban > 0 && y < 0.42 && z > 0.25 && x < 1.4 && noise(x * 5, z * 5) < urban * 1.2)
        col.lerp(tone.set("#7b7d7c"), 0.75);
      // Weathered rock on the outer slopes. Keep urban land inside the divide.
      const outside = Math.max(Math.abs(z) - 1.6, Math.abs(x) - 2);
      if (outside > 0) {
        const hillside = tone.set("#556445").multiplyScalar(0.65 + 0.65 * n);
        col.lerp(hillside, THREE.MathUtils.smoothstep(outside, 0, 0.14));
      }
      if (storm) {
        // Wet banks spread out from the low channel. Ridge rock is broken up by scree.
        const bank = 1 - THREE.MathUtils.smoothstep(d, 0.045, 0.15 + 0.04 * n);
        col.lerp(tone.set("#9b8963"), bank * 0.64);
        col.multiplyScalar(0.88 + 0.24 * noise(17 * x, 17 * z));
        col.lerp(tone.set("#afa798"), THREE.MathUtils.smoothstep(y, 0.65, 1) * n);
      }
      c.set([col.r, col.g, col.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    return g;
  }, [urban, height, storm]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const houses = useMemo(
    () =>
      urban > 0.02
        ? settlement(-0.3, 0.75, Math.round(urban * 45), 0.95, 0.06, 5, (x, z) => {
            const y = catchmentHeight(x, z);
            return (
              y < 0.42 && streamDistance(x, z) > 0.14 && z > 0.25 && z < 1.45 && Math.abs(x) < 1.85
            );
          })
        : [],
    [urban],
  );
  const line = (start: number, end: number, z0: number) =>
    Array.from({ length: 65 }, (_, i): [number, number, number] => {
      const x = start + ((end - start) * i) / 64,
        z = z0 * (1 - i / 64) + offset(x);

      return [x, height(x, z) + 0.025, z];
    });
  return (
    <group>
      <mesh geometry={geometry} receiveShadow castShadow>
        <TerrainMaterial attach="material-0" kind="grass" color="#d4d4d4" vertexColors />
        <meshStandardMaterial attach="material-1" color="#414439" roughness={1} />
      </mesh>
      {storm &&
        runoff > 0.001 &&
        [-1, 1].flatMap((sign) =>
          Array.from({ length: 6 }, (_, k) => {
            const outlet = 0.1 + k * 0.31;
            const path = Array.from({ length: 27 }, (_, i): [number, number, number] => {
              const u = (i / 26) * runoff;
              const x = outlet - u * (0.16 + random(k + 70) * 0.32);
              const z = offset(x) + sign * (0.025 + u * (0.8 + random(k + 5) * 0.6));
              return [x, height(x, z) + 0.015, z];
            }).reverse();
            return (
              <WaterRibbon
                key={sign * (k + 1)}
                path={path}
                width={0.012 + 0.041 * runoff}
                opacity={0.38 + 0.52 * runoff}
                color="#77c5db"
              />
            );
          }),
        )}
      <WaterRibbon path={line(-1.8, 2.56, 0)} width={0.045 + flow * 0.11} color="#4c97a4" />
      <DebrisField
        points={Array.from({ length: 60 }, (_, i) => {
          const x = -1.75 + ((i % 30) / 29) * 3.7,
            z =
              offset(x) +
              (i < 30 ? -1 : 1) * (storm ? 0.085 + random(i) * 0.06 : 0.08 + flow * 0.11);
          return [x, height(x, z) + 0.014, z];
        })}
        size={0.021}
        color="#aaa28a"
      />
      {[-1, 1].map((sign) => (
        <WaterRibbon
          key={sign}
          path={line(-1.7, 0, sign * 1.2)}
          width={0.022 + flow * 0.03}
          color="#62adba"
        />
      ))}
      <PlantStand
        kind="broadleaf"
        scale={0.1}
        seed={11}
        positions={trees
          .slice(Math.round(urban * trees.length))
          .map(([x, , z]): [number, number, number] => [
            x,
            height(x, z + offset(x)),
            z + offset(x),
          ])}
      />
      <Buildings
        items={storm ? houses.map((h) => ({ ...h, z: h.z + bend(h.x) })) : houses}
        ground={height}
      />
      <GrassPatch
        positions={Array.from({ length: 130 }, (_, i) => {
          const x = -1.85 + random(i + 117) * 3.7,
            z = -1.43 + random(i + 713) * 2.86;
          return [x, height(x, z + offset(x)), z + offset(x)] as [number, number, number];
        }).filter(([x, , z]) => streamDistance(x, z - offset(x)) > 0.13)}
        height={0.055}
      />
      {/* Seven markers run down each tributary toward the confluence. */}
      <TimeMarkers
        count={14}
        radius={0.015}
        color="#dbefdf"
        detail={[8, 6]}
        at={(t, j) => {
          const sign = j < 7 ? -1 : 1,
            u = (t + (j % 7) / 7) % 1,
            x = -1.7 + u * 1.7,
            z = sign * 1.2 * (1 - u) + offset(x);
          return [x, height(x, z) + 0.035, z];
        }}
      />
      {storm &&
        rain > 0 &&
        [
          [-1.24, -0.55],
          [-0.35, 0.72],
          [0.55, -0.73],
          [1.21, 0.59],
        ].map(([x, z], i) => <StormCloud key={i} x={x} z={z} seed={3 + i * 5} rain={rain} />)}
      {!storm &&
        rain > 0.02 &&
        [
          [-1.2, -0.7],
          [-0.2, 0.9],
          [0.9, -0.4],
          [1.5, 0.8],
        ]
          .slice(0, 1 + Math.round(Math.min(1, rain) * 3))
          .map(([x, z], i) => (
            <group key={i}>
              <CloudVolume
                position={[x, 1.45, z]}
                scale={[0.6, 0.22, 0.5]}
                seed={i * 5 + 3}
                opacity={0.55 + 0.3 * Math.min(1, rain)}
              />
              <RainStreaks
                position={[x, 1.3, z]}
                width={0.9}
                depth={0.8}
                height={1.1}
                count={Math.round(20 + 60 * Math.min(1, rain))}
              />
            </group>
          ))}
      {divide && (
        <Line
          points={[
            ...Array.from({ length: 33 }, (_, i): [number, number, number] => {
              const x = 2 - i / 8;
              return [x, catchmentHeight(x, -1.6) + 0.025, -1.6];
            }),
            ...Array.from({ length: 33 }, (_, i): [number, number, number] => {
              const z = -1.6 + i / 10;
              return [-2, catchmentHeight(-2, z) + 0.025, z];
            }),
            ...Array.from({ length: 33 }, (_, i): [number, number, number] => {
              const x = -2 + i / 8;
              return [x, catchmentHeight(x, 1.6) + 0.025, 1.6];
            }),
          ]}
          color="#e6c68b"
          lineWidth={2.5}
        />
      )}
    </group>
  );
}

// A single moving cloud base drives both the volume and the rain below it.
// Positions are a function of lesson time, so reversing the slider rewinds the shower.
function StormCloud({ x, z, seed, rain }: { x: number; z: number; seed: number; rain: number }) {
  const group = useRef<THREE.Group>(null);
  const strength = Math.min(1, rain);
  const drops = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(6 * 128), 3));
    return geometry;
  }, []);
  useEffect(() => () => drops.dispose(), [drops]);
  useLabFrame((t) => {
    const shift = (t * 6 - 0.5) * 0.55;
    if (group.current) group.current.position.x = x + shift;
    const count = Math.round(128 * strength);
    drops.setDrawRange(0, count * 2);
    const p = drops.attributes.position;
    for (let i = 0; i < count; i++) {
      const j = i + seed * 137;
      const f = (random(j) + t * (64 + random(j + 77) * 19)) % 1;
      const u = (random(j + 23) - 0.5) * 0.83,
        v = (random(j + 43) - 0.5) * 0.61;
      const floor = stormHeight(x + shift + u + 0.08, z + v) - 1.36;
      const h = -0.08 + (floor + 0.08) * f;
      p.setXYZ(2 * i, u + 0.08 * f, h, v);
      p.setXYZ(2 * i + 1, u + 0.08 * f + 0.006, Math.max(floor, h - 0.074), v);
    }
    p.needsUpdate = true;
  });
  return (
    <group ref={group} position={[x, 1.36, z]}>
      <CloudVolume
        scale={[0.66, 0.26, 0.51]}
        density={24}
        seed={seed}
        tint="#c4d1df"
        opacity={Math.min(1, strength * 6) * (0.55 + 0.4 * strength)}
      />
      <lineSegments geometry={drops} frustumCulled={false}>
        <lineBasicMaterial
          color="#6cb3de"
          transparent
          opacity={0.44 + 0.3 * strength}
          depthWrite={false}
        />
      </lineSegments>
    </group>
  );
}
