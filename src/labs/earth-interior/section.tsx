import { useLayoutEffect, useEffect, useMemo } from "react";
import { Line, useTexture } from "@react-three/drei";
import * as T from "three";
import { useLabControls } from "@/lib/store/lab-controls";
import { landscapeNoise as n } from "../shared/landscape-noise";
import {
  R,
  bounds,
  probe,
  physicalDepth,
  surfaceDepth,
  traces,
  palette,
  along,
  type RayPoint,
} from "./earth";

type XYZ = [number, number, number];
const PI = Math.PI;
const radius = (depth: number, real: boolean) => 1 - surfaceDepth(depth, real) / R;
const project = (x: number, y: number, angle: number, lift = 0.005): XYZ => [
  x * Math.sin(angle),
  y,
  Math.abs(x) * Math.cos(angle) + lift,
];

const stops = ["#182752", "#57358c", "#ae3059", "#ef522b", "#ffbb31", "#fffac1"].map(
  (c) => new T.Color(c),
);

// An atlas in polar coordinates follows the radial scale of the instrument.
// The noise is illustrative and is not seismic tomography.
function faceMap(layer: number, heat: boolean) {
  const w = layer === 0 ? 24 : 192,
    h = 512,
    bytes = new Uint8Array(w * h * 4);
  const c = new T.Color(),
    a = new T.Color(),
    b = new T.Color();
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1),
      depth = bounds[layer] + (1 - u) * (bounds[layer + 1] - bounds[layer]);
    const temp = (probe(depth).temp / 5400) * 5,
      k = Math.min(4, Math.floor(temp));
    for (let y = 0; y < h; y++) {
      const phi = (y / (h - 1)) * PI;
      const f = n(8 * u + 5 * Math.sin(phi), 13 * phi);
      const vein = n(21 * u + 1.6 * f, 9 * phi + 2 * f);
      const grain = n(243 * u, 317 * phi);
      let light = 0.9 + 0.17 * grain;
      if (heat) c.copy(stops[k]).lerp(stops[k + 1], temp - k);
      else if (layer === 0) {
        c.set("#554638").lerp(a.set("#e0c59b"), 0.45 + 0.32 * Math.sin(23 * u + 2 * f));
      } else if (layer === 1) {
        c.set("#472027")
          .lerp(a.set("#c7562d"), 0.18 + 0.7 * vein)
          .lerp(b.set("#635745"), T.MathUtils.smoothstep(u, 0.66, 1) * 0.85);
        c.lerp(a.set("#ff942b"), Math.exp(-u * 16) * 0.86);
        light += 0.135 * Math.sin(44 * u + 3 * f + 2 * vein) + 0.15 * (f - 0.5);
      } else if (layer === 2) {
        const swirl = n(u * 9 + 2.2 * f, phi * 6 + 1.4 * vein);
        c.set("#ed671b").lerp(a.set("#ffe266"), 0.23 + 0.54 * swirl + 0.19 * (1 - u));
        light += 0.13 * Math.sin(95 * u + 18 * swirl + 11 * vein);
      } else {
        c.set("#fff5c2").lerp(a.set("#ffa350"), 0.45 * u * u);
      }
      light *= 1 - 0.22 * Math.exp(-Math.min(u, 1 - u) * 50);
      c.multiplyScalar(heat ? 1 : light).convertLinearToSRGB();
      const i = (y * w + x) * 4;
      bytes[i] = Math.min(255, c.r * 255);
      bytes[i + 1] = Math.min(255, c.g * 255);
      bytes[i + 2] = Math.min(255, c.b * 255);
      bytes[i + 3] = 255;
    }
  }
  const map = new T.DataTexture(bytes, w, h);
  map.colorSpace = T.SRGBColorSpace;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

function Cut({
  index,
  inner,
  outer,
  angle,
  heat,
  real,
}: {
  index: number;
  inner: number;
  outer: number;
  angle: number;
  heat: boolean;
  real: boolean;
}) {
  const set = useLabControls((s) => s.setParam);
  const map = useMemo(() => faceMap(index, heat), [index, heat]);
  useEffect(() => () => map.dispose(), [map]);
  const geometry = useMemo(() => {
    const g = new T.RingGeometry(inner, outer, 144, 1, -PI / 2, PI);
    const p = g.attributes.position,
      uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, i < 145 ? 0 : 1, (i % 145) / 144);
    return g;
  }, [outer, inner]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          geometry={geometry}
          rotation-y={side * angle - PI / 2}
          onClick={(e) => {
            if (e.delta > 4) return;
            e.stopPropagation();
            const r = e.object.worldToLocal(e.point.clone()).length();
            useLabControls.getState().setExplode(0);
            set("waves", 0);
            set("probeKm", Math.round(physicalDepth((1 - r) * R, real)));
          }}
        >
          <meshBasicMaterial
            map={map}
            color={heat || side === 1 || angle >= PI / 2 ? "#ffffff" : "#d5c4b7"}
            side={T.DoubleSide}
            toneMapped={false}
          />
        </mesh>
      ))}
    </>
  );
}
function Surface({ angle }: { angle: number }) {
  const textures = useTexture([
    "/textures/earth-day-small.webp",
    "/textures/earth-bump-small.webp",
    "/textures/clouds.png",
  ]);
  const maps = useMemo(
    () =>
      textures.map((src, i) => {
        const t = src.clone();
        t.wrapS = T.RepeatWrapping;

        t.anisotropy = 4;
        if (i === 0) t.colorSpace = T.SRGBColorSpace;
        t.needsUpdate = true;
        return t;
      }),
    [textures],
  );
  useEffect(() => () => maps.forEach((m) => m.dispose()), [maps]);
  useLayoutEffect(() => {
    // SphereGeometry normalizes UVs over the remaining arc. Keep longitude
    // fixed while the aperture changes, including relief and cloud cover.
    for (const map of maps) {
      map.offset.x = 0.39 + angle / (2 * PI);
      map.repeat.x = 1 - angle / PI;
    }
  }, [maps, angle]);
  const start = PI / 2 + angle,
    arc = 2 * (PI - angle);
  return (
    <>
      <mesh>
        <sphereGeometry args={[1, 128, 80, start, arc]} />
        <meshStandardMaterial
          map={maps[0]}
          bumpMap={maps[1]}
          bumpScale={0.013}
          roughness={0.78}
          emissiveMap={maps[0]}
          emissive="#555555"
        />
      </mesh>
      <mesh>
        <sphereGeometry args={[1.006, 100, 64, start, arc]} />
        <meshBasicMaterial
          map={maps[2]}
          color="#f2fbff"
          transparent
          opacity={0.59}
          depthWrite={false}
        />
      </mesh>
    </>
  );
}

export function Planet({
  slice,
  explode,
  heat,
  real,
  waves,
  km,
  oblique,
}: {
  slice: number;
  explode: number;
  heat: boolean;
  real: boolean;
  waves: boolean;
  km: number;
  oblique: boolean;
}) {
  const a = PI * 0.5 * slice;
  const separated = explode > 0.01;
  const study = waves && !separated && slice > 0.05;
  return (
    <group rotation-z={-0.29}>
      {[0, 1, 2, 3].map((index) => {
        const outer = radius(bounds[index], real),
          inner = radius(bounds[index + 1], real);
        const angle =
          study || heat || separated ? a : a * (1 - [0, 0.04, 0.23, 0.77][index] * (1 - slice));
        const args: [number, number, number, number, number] = [
          outer,
          96,
          64,
          PI / 2 + angle,
          2 * (PI - angle),
        ];
        return (
          <group key={index} position-x={[-1.52, -0.39, 0.73, 1.61][index] * explode}>
            {index === 0 ? (
              <Surface angle={angle} />
            ) : (
              <mesh>
                <sphereGeometry args={args} />
                <meshStandardMaterial
                  color={palette[index]}
                  roughness={index === 1 ? 0.86 : 0.28}
                  metalness={index === 1 ? 0 : 0.33}
                  emissive={index === 3 ? "#ffba54" : index === 2 ? "#a34104" : "#210c08"}
                />
              </mesh>
            )}
            {inner > 0 && separated && (
              <mesh>
                <sphereGeometry args={[inner, 80, 48, args[3], args[4]]} />
                <meshStandardMaterial
                  side={T.BackSide}
                  color={["#604b36", "#81361e", "#ed8a29"][index]}
                />
              </mesh>
            )}
            {slice > 0 && (
              <Cut
                index={index}
                outer={outer}
                inner={inner}
                angle={angle}
                heat={heat}
                real={real}
              />
            )}
          </group>
        );
      })}
      {study ? (
        <Paths angle={a} oblique={oblique} real={real} />
      ) : (
        !separated &&
        slice > 0.05 &&
        km >= 0 && <Probe real={real} km={km} angle={a} heat={heat} slice={slice} />
      )}
    </group>
  );
}
function Probe({
  real,
  km,
  angle,
  heat,
  slice,
}: {
  real: boolean;
  km: number;
  angle: number;
  heat: boolean;
  slice: number;
}) {
  const point = (depth: number) => {
    const r = radius(depth, real),
      i = probe(depth).layer;
    const a = heat ? angle : angle * (1 - [0, 0.04, 0.23, 0.77][i] * (1 - slice));
    return project(0.8 * r, 0.6 * r, a, 0.016);
  };
  const marks = [0, ...bounds.slice(1, -1).filter((b) => b < km), km].map(point);
  return (
    <>
      {km > 0 && (
        <Line points={marks} color="white" lineWidth={2} dashed dashSize={0.028} gapSize={0.013} />
      )}
      <mesh position={point(km)}>
        <sphereGeometry args={[0.031, 24, 16]} />
        <meshBasicMaterial color="#002638" />
      </mesh>
      <mesh position={point(km)}>
        <torusGeometry args={[0.035, 0.009, 10, 32]} />
        <meshBasicMaterial color="#8cffff" />
      </mesh>
    </>
  );
}
function Paths({ angle, oblique, real }: { angle: number; oblique: boolean; real: boolean }) {
  const t = useLabControls((s) => s.t),
    p = traces[+oblique],
    s = traces[2],
    seconds = p[p.length - 1].seconds * t;
  const pos = (q: RayPoint) => {
    const r = Math.hypot(q.x, q.y),
      k = radius(R - r, real) / r;
    return project(q.x * k, q.y * k, angle, 0.012);
  };
  return (
    <>
      {[p, s].map((path, i) => {
        const points = path.map(pos),
          spot = pos(along(path, seconds));
        const color = i ? "#ffb635" : "#61eeff";
        return (
          <group key={i}>
            <Line points={points} color="#1b1519" lineWidth={5} />
            <Line
              points={points}
              color={color}
              lineWidth={3}
              dashed={i === 1}
              dashSize={0.04}
              gapSize={0.016}
              position-z={0.004}
            />
            <mesh position={spot}>
              <sphereGeometry args={[0.035, 20, 16]} />
              <meshBasicMaterial color={color} />
            </mesh>
            {i === 1 && seconds >= path[4].seconds && (
              <mesh position={spot}>
                <torusGeometry args={[0.054, 0.009, 8, 40]} />
                <meshBasicMaterial color="#fff3ac" />
              </mesh>
            )}
          </group>
        );
      })}
    </>
  );
}
