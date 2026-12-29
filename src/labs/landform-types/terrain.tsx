import { StudyButton } from "../shared/study-button";
import { Line } from "@react-three/drei";
import { useMemo, useState } from "react";
import * as THREE from "three";
import { useLabState } from "@/lib/store/lab-controls";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { Buildings } from "../shared/hazard-parts";
import { landscapeNoise as noise } from "../shared/landscape-noise";
import {
  BASIN_CENTER,
  BASIN_OUTLET,
  NAMES,
  canyonRiver,
  hillStream,
  landformHeight,
  plainRiver,
} from "./shapes";
import { useT } from "@/lib/i18n";
const height = landformHeight;
/** Readout numbers for each form at true scale (1 unit = 1 km), sampled on a 50 m grid. */
const STATS = NAMES.map((_, kind) => {
  const n = 80,
    d = 4 / n,
    slopes: number[] = [];
  let hi = -Infinity,
    lo = Infinity;
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= n; j++) {
      const x = -2 + i * d,
        z = -2 + j * d,
        h = height(kind, x, z);
      hi = Math.max(hi, h);
      lo = Math.min(lo, h);
      if (i < n && j < n) {
        const gx = (height(kind, x + d, z) - h) / d,
          gz = (height(kind, x, z + d) - h) / d;
        slopes.push((Math.atan(Math.hypot(gx, gz)) * 180) / Math.PI);
      }
    }
  slopes.sort((p, q) => p - q);
  return {
    hi: Math.round(hi * 100) * 10,
    lo: Math.round(lo * 100) * 10,
    relief: Math.round((hi - lo) * 100) * 10,
    typical: Math.round(slopes[Math.floor(slopes.length / 2)]),
    steepest: Math.round(slopes[slopes.length - 1]),
  };
});
function riverPath(kind: number): [number, number][] {
  const n = 90;
  if (kind === 1)
    return Array.from({ length: n }, (_, i) => [-2 + (4 * i) / (n - 1), 0]).map(([x]) => [
      x,
      hillStream(x),
    ]);
  if (kind === 2)
    // Down the canyon and out across the lowland, in the groove it has cut through the talus.
    return Array.from({ length: n }, (_, i) => {
      const z = -2 + (4 * i) / (n - 1);
      return [canyonRiver(z), z];
    });
  if (kind === 3)
    return Array.from({ length: n }, (_, i) => [-2 + (4 * i) / (n - 1), 0]).map(([x]) => [
      x,
      plainRiver(x),
    ]);
  if (kind === 4) {
    // From the far side of the basin floor, past the town and out through the gap in the rim.
    const ca = Math.cos(BASIN_OUTLET),
      sa = Math.sin(BASIN_OUTLET);
    return Array.from({ length: n }, (_, i) => {
      const s = -0.75 + (3.1 * i) / (n - 1),
        wobble = 0.07 * Math.sin(s * 3.5);
      return [BASIN_CENTER[0] + s * ca - wobble * sa, BASIN_CENTER[1] + s * sa + wobble * ca];
    }).filter(([x, z]) => Math.abs(x) < 2 && Math.abs(z) < 2) as [number, number][];
  }
  return [];
}
import { sampleLand } from "../shared/field-sample";
import { HabitatMesh, Channel } from "../shared/relief";
import { settlement } from "../shared/hazard-utils";
import { ramp } from "../shared/shores";
import type { XYZ } from "../shared/relief-geometry";
function Tile({
  kind,
  x,
  vertical,
  station,
}: {
  kind: number;
  x: number;
  vertical: number;
  station: number;
}) {
  const { land, ground, town, path } = useMemo(() => {
    const ground = (x: number, z: number) => vertical * height(kind, x, z);
    const distance = (x: number, z: number) =>
      kind === 3
        ? Math.abs(z - plainRiver(x))
        : kind === 1
          ? Math.abs(z - hillStream(x))
          : kind === 2
            ? Math.abs(x - canyonRiver(z))
            : 9;
    const fields = ["#a7b951", "#d7b764", "#b0bf75", "#7c9855", "#a7a047"];
    const land = sampleLand(
      2,
      2,
      -0.075,
      ground,
      (x, z, y, c) => {
        const h = y / vertical,
          g = noise(x * 9, z * 9);
        if (kind === 0)
          c.set("#567642")
            .lerp(new THREE.Color("#90806b"), ramp((h - 0.44) / 0.29))
            .lerp(new THREE.Color("#f5fcff"), ramp((h + g * 0.17 - 1.06) / 0.23));
        if (kind === 1) c.set("#97b854").lerp(new THREE.Color("#d7c377"), noise(x * 1.3, z * 2));
        if (kind === 2)
          c.set(h > 0.92 ? "#9a9b4c" : h < 0.14 ? "#c5a062" : "#b4653f").multiplyScalar(
            0.89 + 0.16 * Math.sin(h * 68),
          );
        if (kind === 3) {
          const a = (x + 0.34 * z + 3) * 2.2,
            b = (z - 0.34 * x + 3) * 2.7;
          c.set(fields[(Math.floor(a) * 3 + Math.floor(b)) % 5]);
          if (a % 1 < 0.085 || b % 1 < 0.06) c.multiplyScalar(0.68);
        }
        if (kind === 4) c.set("#c6c563").lerp(new THREE.Color("#487447"), ramp((h - 0.15) / 0.3));
        if (distance(x, z) < 0.115) c.set("#e2c892");
        c.multiplyScalar(0.79 + 0.25 * g + 0.14 * noise(x * 34, z * 33));
      },
      (x, z, y, c, top) => {
        c.set(top - y < 0.045 ? "#654627" : "#917854").multiplyScalar(
          0.83 + 0.1 * Math.cos(y * 37 + x + z),
        );
      },
      (x, z) => {
        const h = height(kind, x, z);
        if (distance(x, z) < 0.125) return 0;
        if (kind === 0) return h < 0.56 ? 0.82 : 0;
        if (kind === 3) return distance(x, z) < 0.24 ? 0.63 : 0.016;
        if (kind === 2) return h > 0.93 ? 0.069 : 0;
        return h > 0.21 ? 0.4 : 0.084;
      },
    );
    const town =
      kind === 3 ? settlement(0.74, 0.91, 20, 0.48, 0.091, 1, (x, z) => distance(x, z) > 0.27) : [];
    const path = riverPath(kind)
      .filter(([x, z]) => Math.abs(x) < 1.95 && Math.abs(z) < 1.95)
      .map(([x, z]): XYZ => [x, ground(x, z) + 0.018, z]);
    return { ground, land, town, path };
  }, [kind, vertical]);
  const y = ground(station, 0);
  return (
    <group position-x={x}>
      <HabitatMesh land={land} />
      <Buildings items={town} ground={ground} />
      {path.length > 1 && <Channel path={path} count={0} width={kind === 3 ? 0.09 : 0.047} />}
      <Line
        points={[
          [station, y + 0.035, 0],
          [station, y + 0.38, 0],
        ]}
        lineWidth={2}
        color="#ffaf20"
      />
      <mesh position={[station, y + 0.38, 0]}>
        <sphereGeometry args={[0.059, 18, 12]} />
        <meshStandardMaterial color="#ffb914" emissive="#984400" />
      </mesh>
    </group>
  );
}
function Transect({ kind, station, ceiling }: { kind: number; station: number; ceiling: number }) {
  const path = useMemo(
    () =>
      Array.from(
        { length: 161 },
        (_, i) => i * 2 + "," + (62 - (58 * height(kind, i / 40 - 2, 0)) / ceiling).toFixed(2),
      ).join(" "),
    [kind, ceiling],
  );
  return (
    <svg viewBox="0 0 320 66" aria-hidden="true" className="w-full h-14" preserveAspectRatio="none">
      <polygon points={"0,62 " + path + " 320,62"} fill="#4cad99" fillOpacity=".38" />
      <path d="M0 62H320" stroke="currentColor" opacity=".45" />
      <polyline points={path} fill="none" stroke="#ffd382" strokeWidth="1.8" />
      <path d={`M${(station + 2) * 80} 0v62`} stroke="currentColor" strokeDasharray="3 2" />
      <circle
        cx={(station + 2) * 80}
        cy={(62 - (58 * height(kind, station, 0)) / ceiling).toFixed(2)}
        r={3.6}
        fill="#ffc442"
      />
    </svg>
  );
}
export default function LandformTypes() {
  const tr = useT();
  const [station, setStation] = useState(0);
  const pairs = [
    [0, 1],
    [2, 3],
    [2, 4],
  ];
  const { params, trueScale, setParam } = useLabState("params", "trueScale", "setParam"),
    a = Math.round(params.left ?? 0),
    b = Math.round(params.right ?? 3),
    f = trueScale ? 1 : 2;
  return (
    <>
      <ScienceStudio
        horizon
        slug="landform-types"
        camera={[0.65, 6.3, 8]}
        scale={tr(
          "Both samples: 4 × 4 km · relief ×2 · identical comparison scale · trees and buildings enlarged",
        )}
        trueScale={tr(
          "Both samples: 1 scene unit = 1 km · common horizontal and vertical scale · trees, buildings and boulders enlarged",
        )}
      >
        {[a, b].map((kind, i) => (
          <Line
            key={i}
            points={Array.from({ length: 161 }, (_, j): [number, number, number] => {
              const x = -2 + j / 40;
              return [x + (i ? 2.17 : -2.17), height(kind, x, 0) * f + 0.025, 0];
            })}
            color="#ffd382"
            lineWidth={2.6}
          />
        ))}
        <Tile kind={a} x={-2.17} station={station} vertical={f} />
        <Tile kind={b} x={2.17} station={station} vertical={f} />
      </ScienceStudio>
      <ScienceReadout>
        <div className="grid grid-cols-2 gap-3">
          {[a, b].map((kind, i) => (
            <Transect
              key={i}
              kind={kind}
              station={station}
              ceiling={Math.max(STATS[a].hi, STATS[b].hi) / 1000}
            />
          ))}
        </div>
        <div className="flex items-center gap-3 tabular-nums">
          <b>{Math.round(height(a, station, 0) * 1000)} m</b>
          <input
            className="flex-1 accent-amber-400"
            type="range"
            min="-2"
            max="2"
            step=".025"
            aria-label={tr("Both gold lines cross 4 km of ground from west to east.")}
            value={station}
            onChange={(e) => setStation(Number(e.target.value))}
          />
          <b>{Math.round(height(b, station, 0) * 1000)} m</b>
        </div>
        <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
          {[tr("Mountain and hill"), tr("Plateau and plain"), tr("Plateau and basin")].map(
            (n, i) => (
              <StudyButton
                key={n}
                aria-pressed={a === pairs[i][0] && b === pairs[i][1]}
                onClick={() => {
                  setParam("left", pairs[i][0]);
                  setParam("right", pairs[i][1]);
                }}
              >
                {n}
              </StudyButton>
            ),
          )}
          {tr("Both gold lines cross 4 km of ground from west to east.")}
        </div>
        {tr(
          "{a} and {b} at the same scale. Compare elevation, local relief, slope and the shape of the surface separately.",
          { a: tr(NAMES[a]), b: tr(NAMES[b]) },
        )}
        <span className="mt-2 grid grid-cols-2 gap-3">
          {[a, b].map((kind, i) => (
            <span key={i}>
              <strong>
                {i === 0
                  ? tr("Left: {name}", { name: tr(NAMES[kind]) })
                  : tr("Right: {name}", { name: tr(NAMES[kind]) })}
              </strong>{" "}
              <br />
              {tr("Highest point {hi} m · lowest {lo} m", {
                hi: STATS[kind].hi.toLocaleString("en-US"),
                lo: STATS[kind].lo.toLocaleString("en-US"),
              })}{" "}
              <br />
              {tr("Local relief")} <strong>{STATS[kind].relief.toLocaleString("en-US")} m</strong>{" "}
              <br />
              {tr("Typical slope {typical}° · steepest {steepest}°", {
                typical: STATS[kind].typical,
                steepest: STATS[kind].steepest,
              })}
            </span>
          ))}
        </span>{" "}
        <br />
        {tr(
          "Choose any two of the five forms. These are invented surfaces, not real places. Heights are measured from the scene's zero level, taken as sea level; local relief is highest minus lowest point in the 4 × 4 km sample. Slopes are true-scale values, whatever the relief setting. Color and texture help you read them; they do not show origin, climate or rock type.",
        )}
      </ScienceReadout>
    </>
  );
}
