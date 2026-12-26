import { elevationGrid, waterFootprint, waterSides } from "./water";
import { nearestFraction, pointOn, sampleProfile, type Point, type Transect } from "./profile";
import { useEffect, useMemo, useState } from "react";
import { Line } from "@react-three/drei";
import * as THREE from "three";
import { useLabState } from "@/lib/store/lab-controls";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { Tag } from "../shared/kit";
import { TerrainMaterial } from "../shared/natural-world";
import { SectionMaterial } from "../shared/section-material";
import { withSurfaceY } from "../shared/section-utils";
import { landSectionGlsl } from "../shared/land-section";
import { REAL_TERRAIN_CREDIT, siteFrame, useRealHeights } from "../shared/real-terrain";
import { terrainBlockGeometry } from "../shared/science-geometry";
import { contours, hillHeight } from "./geometry";
import { useT } from "@/lib/i18n";

const SIDES = landSectionGlsl({ rock: "sandstone", soil: 0.03, regolith: 0.05, beds: 12 });
/** A height field in meters on the 6 × 4 block, with its scale and highest point. */
interface Field {
  h: (x: number, z: number) => number;
  lo: number;
  hi: number;
  /** Meters per scene unit, horizontally. */
  unitM: number;
  summit: [number, number];
}
function highest(h: (x: number, z: number) => number) {
  let best: [number, number] = [0, 0],
    top = -Infinity,
    low = Infinity;
  for (let i = 0; i <= 120; i++)
    for (let j = 0; j <= 80; j++) {
      const x = -3 + (6 * i) / 120,
        z = -2 + (4 * j) / 80,
        v = h(x, z);
      if (v > top) {
        top = v;
        best = [x, z];
      }
      low = Math.min(low, v);
    }
  return { summit: best, top, low };
}
const MODEL: Field = (() => {
  const { summit, top } = highest(hillHeight);
  return { h: hillHeight, lo: 0, hi: top, unitM: 100, summit };
})();
const REAL_ID = "sugarloaf-md" as const;

export default function Contours() {
  const tr = useT();
  const { params, trueScale } = useLabState("params", "trueScale");
  const interval = params.interval ?? 10,
    real = (params.place ?? 0) > 0.5,
    mode = (params.mode3d ?? 1) > 0.5,
    factor = mode ? (trueScale ? 1 : 2.5) : 0;
  const meters = useRealHeights(real ? REAL_ID : null);
  const field: Field | null = useMemo(() => {
    if (!real) return MODEL;
    if (!meters) return null;
    const frame = siteFrame(REAL_ID, 6, 4),
      h = (x: number, z: number) => meters(...frame.uv(x, z)),
      { summit, top, low } = highest(h);
    return { h, lo: low, hi: top, unitM: frame.metersPerUnit, summit };
  }, [real, meters]);
  const [waterOn, setWaterOn] = useState(false);
  const [levelFraction, setLevelFraction] = useState(0.35);
  const level = field ? field.lo + (field.hi - field.lo) * levelFraction : 0;
  const grid = useMemo(() => (field && waterOn ? elevationGrid(field.h) : null), [field, waterOn]);
  const water = useMemo(
    () => (grid && field ? waterFootprint(grid, level, field.unitM) : null),
    [grid, level, field],
  );
  const sides = useMemo(() => (grid && mode ? waterSides(grid, level) : null), [grid, level, mode]);
  const [line, setLine] = useState<Transect>([
    [-3, 0],
    [3, 0],
  ]);
  const [fraction, setFraction] = useState(0.5);
  const [tool, setTool] = useState<"across" | "start" | "end" | "follow">("across");
  const [first, setFirst] = useState<Point | null>(null);
  const spot = useMemo(() => pointOn(line, fraction), [line, fraction]);
  const profile = useMemo(() => field && sampleProfile(line, field.h, field.unitM), [line, field]);
  function across([x, z]: Point) {
    setLine([
      [-3, z],
      [3, z],
    ]);
    setFraction((x + 3) / 6);
    setFirst(null);
    setTool("across");
  }
  useEffect(() => across(real ? [-1.5, 0.9] : [0, 0]), [real]);
  function measure(point: Point) {
    if (tool === "across") return across(point);
    if (tool === "start") {
      setFirst(point);
      setTool("end");
      return;
    }
    if (tool === "end" && first) {
      if (Math.hypot(point[0] - first[0], point[1] - first[1]) < 0.05) return;
      setLine([first, point]);
      setFirst(null);
      setFraction(0.5);
      setTool("follow");
      return;
    }
    setFraction(nearestFraction(line, point));
  }
  const g = useMemo(() => {
    if (!field) return null;
    const surface = (x: number, z: number) => ((field.h(x, z) - field.lo) / field.unitM) * factor;
    const geometry = withSurfaceY(terrainBlockGeometry(surface, 6, 4, 128, -0.16), surface);
    // Hypsometric tint: the color depends only on true height, as on a printed map.
    const p = geometry.attributes.position,
      colors = new Float32Array(p.count * 3),
      c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      tint(((field.h(p.getX(i), p.getZ(i)) - field.lo) / (field.hi - field.lo)) * 100, c);
      colors.set([c.r, c.g, c.b], i * 3);
    }
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return geometry;
  }, [field, factor]);
  useEffect(() => () => g?.dispose(), [g]);
  const lines = useMemo(
    () => (field ? contours(interval, field.h, field.lo, field.hi) : []),
    [interval, field],
  );
  // Index contours: every contour that is a multiple of the label step is drawn bold and labeled,
  // as on a printed map, so students can tell uphill from downhill.
  const labelStep = Math.ceil((real ? 50 : 20) / interval) * interval;
  const labeled = useMemo(() => {
    if (!field) return [];
    return (
      lines
        .filter((l) => l.height % labelStep === 0 && l.height < field.hi)
        .map((l, i) => ({
          height: l.height,
          at: alongLabelRay(field, l.height, LABEL_RAYS[i % LABEL_RAYS.length]),
        }))
        // A ray can miss a level on real, uneven ground; label only true crossings.
        .filter((l) => Math.abs(field.h(...l.at) - l.height) < interval / 4)
        // Leave room for the clicked-height tag and the summit, and keep labels apart.
        .filter((l) => Math.hypot(l.at[0] - spot[0], l.at[1] - spot[1]) > 0.8)
        .filter((l) => Math.hypot(l.at[0] - field.summit[0], l.at[1] - field.summit[1]) > 0.45)
        .filter((l) => line.every(([x, z]) => Math.hypot(l.at[0] - x, l.at[1] - z) > 0.55))
        .reduce<{ height: number; at: [number, number] }[]>(
          (kept, l) =>
            kept.every((k) => Math.hypot(k.at[0] - l.at[0], k.at[1] - l.at[1]) > 0.55)
              ? [...kept, l]
              : kept,
          [],
        )
    );
  }, [field, lines, labelStep, spot, interval, line]);
  if (!field || !g || !profile)
    return (
      <ScienceStudio slug="contours" scale={tr("Loading USGS elevation…")} camera={[4.8, 5.8, 7]}>
        <Tag pos={[0, 0.4, 0]} text={tr("Loading Sugarloaf Mountain…")} occlude={false} />
      </ScienceStudio>
    );
  const y = (h: number) => ((h - field.lo) / field.unitM) * factor;
  const choosing = tool === "start" || tool === "end";
  const sampled = field.h(...spot);
  const { samples, distance, rise, grade, high } = profile;
  const pxPerM = 48 / (field.hi - field.lo);
  const exaggeration = (pxPerM * distance) / 220;
  // Keep SVG coordinates identical across server and browser math libraries.
  const profileY = (h: number) => Number((56 - (h - field.lo) * pxPerM).toFixed(4));
  const actionClass =
    "pointer-events-auto min-h-8 rounded-md border border-current/30 px-2 text-xs hover:text-glacier";
  const barUnits = real ? 1000 / field.unitM : 1;
  return (
    <>
      <ScienceStudio
        slug="contours"
        fitKey={real ? "real" : "model"}
        scale={
          real
            ? tr(
                "Real terrain, Sugarloaf Mountain, Maryland · height exaggerated ×2.5 · {REALTERRAINCREDIT}",
                { REALTERRAINCREDIT: tr(REAL_TERRAIN_CREDIT) },
              )
            : tr(
                "Height exaggerated ×2.5 · Compare physical scale shows equal horizontal and vertical scales",
              )
        }
        trueScale={
          real
            ? tr("1 scene unit = {round} m in all directions · {REALTERRAINCREDIT}", {
                round: Math.round(field.unitM),
                REALTERRAINCREDIT: tr(REAL_TERRAIN_CREDIT),
              })
            : tr("1 scene unit = 100 m in all directions")
        }
        camera={[4.8, 5.8, 7]}
      >
        <group position={[0, -0.7, 0]}>
          <mesh
            geometry={g}
            receiveShadow
            onClick={(e) => {
              e.stopPropagation();
              if (e.delta < 6)
                measure([
                  Math.max(-3, Math.min(3, e.point.x)),
                  Math.max(-2, Math.min(2, e.point.z)),
                ]);
            }}
          >
            <TerrainMaterial
              attach="material-0"
              kind="grass"
              color="#ffffff"
              map={null}
              vertexColors
              normalScale={new THREE.Vector2(0.12, 0.12)}
              roughness={0.95}
            />
            <SectionMaterial attach="material-1" glsl={SIDES} surface cacheKey="contour-sides" />
          </mesh>
          {water && water.positions.length > 0 && (
            <group position={[0, y(level) + 0.007, 0]}>
              {sides && sides.length > 0 && (
                <mesh scale={[1, factor / field.unitM, 1]} renderOrder={1}>
                  <bufferGeometry>
                    <bufferAttribute attach="attributes-position" args={[sides, 3]} />
                  </bufferGeometry>
                  <meshBasicMaterial
                    color="#27769c"
                    transparent
                    opacity={0.65}
                    depthWrite={false}
                    side={THREE.DoubleSide}
                  />
                </mesh>
              )}
              <mesh renderOrder={2}>
                <bufferGeometry>
                  <bufferAttribute attach="attributes-position" args={[water.positions, 3]} />
                </bufferGeometry>
                <meshBasicMaterial
                  color="#199ee6"
                  transparent
                  opacity={0.58}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
              <lineSegments position={[0, 0.007, 0]} renderOrder={3}>
                <bufferGeometry>
                  <bufferAttribute attach="attributes-position" args={[water.shore, 3]} />
                </bufferGeometry>
                <lineBasicMaterial color="#9ff5ff" transparent depthWrite={false} />
              </lineSegments>
            </group>
          )}
          {lines.map((l) => (
            <Line
              key={l.height}
              segments
              points={l.points.map((p) => [p[0], y(l.height) + 0.008, p[1]])}
              color={l.height % labelStep === 0 ? "#6b3f1d" : "#8c5a33"}
              lineWidth={l.height % labelStep === 0 ? 2 : 1}
            />
          ))}
          {labeled.map((l) => (
            <Tag
              key={`h${l.height}`}
              pos={[l.at[0], y(l.height) + 0.03, l.at[1]]}
              text={`${l.height} m`}
              note={
                real
                  ? tr(
                      "Index contours are drawn bold and labeled with their height above sea level, so you can tell which way is uphill.",
                    )
                  : tr(
                      "Index contours are drawn bold and labeled with their height, so you can tell which way is uphill.",
                    )
              }
              tone="sandstone"
            />
          ))}
          {!real && (
            <>
              <Tag
                pos={[VALLEY[0], y(hillHeight(...VALLEY)) + 0.12, VALLEY[1]]}
                text={tr("Valley")}
                priority={1}
                note={tr(
                  "Low ground between two slopes. Where contours cross it, their V points uphill (upstream).",
                )}
                tone="glacier"
              />
              <Tag
                pos={[SPUR[0], y(hillHeight(...SPUR)) + 0.12, SPUR[1]]}
                text={tr("Spur")}
                priority={1}
                note={tr(
                  "A ridge of high ground sticking out from the hill. Its contours bend into a V or U that points downhill.",
                )}
                tone="moss"
              />
            </>
          )}
          {real && (
            <Tag
              pos={[field.summit[0], y(field.hi) + 0.32, field.summit[1]]}
              text={tr("Summit · {round} m", { round: Math.round(field.hi) })}
              priority={1}
              note={tr(
                "The highest point in this block of USGS elevation data. Look for spurs (contour Vs pointing downhill) and valleys (Vs pointing uphill) on its flanks.",
              )}
              occlude={false}
            />
          )}
          {mode && !choosing && (
            <Line
              points={[
                [spot[0], 0.005, spot[1]],
                [spot[0], y(sampled) + 0.015, spot[1]],
              ]}
              color="#f0b58b"
              lineWidth={1.2}
              dashed
              dashSize={0.04}
              gapSize={0.025}
            />
          )}
          {!choosing && (
            <Line
              points={samples.map(({ x, z, h }) => [x, y(h) + 0.02, z] as [number, number, number])}
              color="#e8613a"
              lineWidth={2.5}
            />
          )}
          {(first ? [first] : choosing ? [] : line).map(([x, z], i) => (
            <group key={i}>
              <mesh position={[x, y(field.h(x, z)) + 0.04, z]}>
                <sphereGeometry args={[0.055, 16, 12]} />
                <meshBasicMaterial color={i ? "#ffc77a" : "#62edd7"} />
              </mesh>
              <Tag
                pos={[x, y(field.h(x, z)) + 0.23, z]}
                text={i ? "B" : "A"}
                occlude={false}
                priority={3}
              />
            </group>
          ))}
          {!choosing && (
            <>
              {" "}
              <mesh position={[spot[0], y(sampled) + 0.025, spot[1]]}>
                <sphereGeometry args={[0.04, 20, 20]} />
                <meshStandardMaterial color="#ff9974" />
              </mesh>
              <Tag
                pos={[spot[0], y(sampled) + 0.22, spot[1]]}
                text={`${sampled.toFixed(1)} m`}
                priority={2}
                note={
                  tool === "follow"
                    ? tr("Move along the profile")
                    : real
                      ? tr(
                          "Click any point on the surface to measure its elevation above sea level.",
                        )
                      : tr(
                          "Click any point on the surface to measure its elevation above this model's datum.",
                        )
                }
                occlude={false}
              />
            </>
          )}
          {mode && (
            <group position={[field.summit[0], y(field.hi), field.summit[1]]} scale={0.6}>
              <mesh position={[0, 0.09, 0]} castShadow>
                <boxGeometry args={[0.07, 0.18, 0.07]} />
                <meshStandardMaterial color="#efeee8" roughness={0.6} />
              </mesh>
              <mesh position={[0, 0.185, 0]}>
                <cylinderGeometry args={[0.02, 0.025, 0.012, 16]} />
                <meshStandardMaterial color="#9a958a" metalness={0.5} roughness={0.4} />
              </mesh>
            </group>
          )}
          <Line
            points={[
              [-3, 0.01, 2.2],
              [-3 + barUnits, 0.01, 2.2],
            ]}
            color="#f4efe6"
            lineWidth={3}
          />
          <Tag
            pos={[-2.55 + barUnits, 0.01, 2.2]}
            text={real ? tr("1 km") : "100 m"}
            occlude={false}
            priority={1}
          />
        </group>
      </ScienceStudio>
      <ScienceReadout>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={actionClass}
            onClick={() => {
              setFirst(null);
              setTool("start");
            }}
          >
            {tr("Pick A and B")}
          </button>
          <button
            type="button"
            aria-pressed={waterOn}
            className={actionClass + " aria-pressed:text-glacier"}
            onClick={() => setWaterOn(!waterOn)}
          >
            {tr("Water level")}
          </button>
          {tool !== "across" && (
            <button type="button" className={actionClass} onClick={() => across(spot)}>
              {tr("Across the map")}
            </button>
          )}
          {tool === "follow" && (
            <button
              type="button"
              className={actionClass}
              onClick={() => {
                setLine([line[1], line[0]]);
                setFraction(1 - fraction);
              }}
            >
              {tr("Swap ends")}
            </button>
          )}
          {tool === "start" ? (
            tr("Select A on the terrain.")
          ) : first ? (
            tr("Select B away from A.")
          ) : (
            <span className="text-xs tabular-nums">
              {tr("Distance {d} m", { d: distance.toFixed(0) })}{" "}
              {tr("Rise {r} m", { r: rise.toFixed(1) })}{" "}
              {tr("Grade {g}%", { g: grade?.toFixed(1) ?? "—" })}
            </span>
          )}
        </div>
        {water && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-xs tabular-nums">
            <label className="flex items-center gap-2">
              {tr("Level {h} m", { h: level.toFixed(1) })}
              <input
                className="pointer-events-auto w-36 accent-glacier"
                aria-label={tr("Water level")}
                type="range"
                min={0}
                max={1000}
                value={Math.round(levelFraction * 1000)}
                onChange={(e) => setLevelFraction(e.target.valueAsNumber / 1000)}
              />
            </label>
            <span>
              {tr("Underwater {p}%", {
                p: ((water.area / (24 * field.unitM ** 2)) * 100).toFixed(1),
              })}
            </span>
            <span>{tr("Area {a} ha", { a: (water.area / 10000).toFixed(2) })}</span>
            <span>{tr("Volume {v} m³", { v: Math.round(water.volume).toLocaleString() })}</span>
            {!choosing && (
              <button
                type="button"
                className={actionClass}
                onClick={() =>
                  setLevelFraction(
                    Math.max(0, Math.min(1, (sampled - field.lo) / (field.hi - field.lo))),
                  )
                }
              >
                {tr("Match marker")}
              </button>
            )}
          </div>
        )}
        <div
          style={{ visibility: choosing ? "hidden" : "visible" }}
          className="relative mx-auto max-w-sm focus-within:outline focus-within:outline-glacier"
        >
          <svg viewBox="0 0 244 64" className="block h-auto w-full" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <line
                key={i}
                x1="12"
                y1={8 + 24 * i}
                x2="232"
                y2={8 + 24 * i}
                stroke="currentColor"
                opacity=".22"
                strokeDasharray="2 3"
              />
            ))}
            {water && (
              <rect
                x="12"
                y={profileY(level)}
                width="220"
                height={56 - profileY(level)}
                fill="#199ee6"
                opacity=".55"
              />
            )}
            <polygon
              points={`12,56 ${samples.map(({ fraction, h }) => `${12 + fraction * 220},${profileY(h)}`).join(" ")} 232,56`}
              fill="#c9b07a"
              fillOpacity={water ? "1" : ".25"}
              stroke="#e8613a"
              strokeWidth="1.3"
            />
            <line
              x1={12 + fraction * 220}
              x2={12 + fraction * 220}
              y1="5"
              y2="56"
              stroke="currentColor"
              strokeDasharray="2 2"
            />
            <circle
              cx={12 + fraction * 220}
              cy={profileY(sampled)}
              r="3"
              fill="#53dac6"
              stroke="#163835"
            />
            <text x="1" y="59" fontSize="9" fill="currentColor">
              A
            </text>
            <text x="235" y="59" fontSize="9" fill="currentColor">
              B
            </text>
          </svg>
          <input
            type="range"
            className="pointer-events-auto absolute inset-y-0 left-[5%] h-full w-[90%] cursor-ew-resize opacity-0"
            min="0"
            max="1"
            step={1 / 160}
            value={fraction}
            onChange={(e) => setFraction(e.currentTarget.valueAsNumber)}
            aria-label={tr("Move along the profile")}
            aria-valuetext={tr("{d} m from A at {h} m elevation", {
              d: (distance * fraction).toFixed(0),
              h: sampled.toFixed(1),
            })}
          />
        </div>
        <div
          style={{ visibility: choosing ? "hidden" : "visible" }}
          className="flex flex-wrap items-center justify-between gap-1 text-xs tabular-nums"
        >
          <span>
            {tr("{d} m from A at {h} m elevation", {
              d: (distance * fraction).toFixed(0),
              h: sampled.toFixed(1),
            })}
          </span>
          <button type="button" className={actionClass} onClick={() => setFraction(high.fraction)}>
            {tr("Highest point")}
          </button>
        </div>
        {water && !choosing && (
          <div className="text-xs text-glacier">
            {level > sampled
              ? tr("Depth at marker {d} m", { d: (level - sampled).toFixed(1) })
              : tr("Marker {d} m above water", { d: (sampled - level).toFixed(1) })}{" "}
            {tr("All low areas fill, even isolated hollows.")}
          </div>
        )}
        <br />
        {tr(
          "Drag along the profile to move the marker. Grade is the elevation change from A to B divided by horizontal distance.",
        )}{" "}
        {tr("Contour interval {interval} m. Vertical scale ×{factor}.", {
          interval,
          factor: exaggeration.toFixed(1),
        })}{" "}
        {real
          ? tr("Elevations are in meters above sea level at Sugarloaf Mountain, Maryland.")
          : tr("Elevations are measured from the base of the model.")}
      </ScienceReadout>
    </>
  );
}

/** Feature labels, placed on the carved valley axis and the spur ridge in geometry.ts. */
const VALLEY: [number, number] = [-0.2, 1.25];
const SPUR: [number, number] = [1.4, -0.8];
/**
 * Contour labels alternate between two smooth slopes east and west of the summit where height
 * falls steadily, so neighboring labels do not sit on top of each other.
 */
const LABEL_RAYS: [number, number][] = [
  [-0.82, 0.56],
  [0.95, 0.3],
];
function alongLabelRay(field: Field, level: number, dir: [number, number]): [number, number] {
  const len = Math.hypot(dir[0], dir[1]),
    at = (t: number): [number, number] => [
      field.summit[0] + (dir[0] / len) * t,
      field.summit[1] + (dir[1] / len) * t,
    ];
  let lo = 0,
    hi = 2.5;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (field.h(...at(mid)) > level) lo = mid;
    else hi = mid;
  }
  return at((lo + hi) / 2);
}

const TINT = [
  { h: 0, c: new THREE.Color("#6f9a5a") },
  { h: 30, c: new THREE.Color("#a7b56a") },
  { h: 60, c: new THREE.Color("#c9b178") },
  { h: 85, c: new THREE.Color("#a7805a") },
  { h: 100, c: new THREE.Color("#8a6a52") },
];
function tint(height: number, out: THREE.Color) {
  for (let i = 1; i < TINT.length; i++)
    if (height <= TINT[i].h) {
      const f = (height - TINT[i - 1].h) / (TINT[i].h - TINT[i - 1].h);
      return out.copy(TINT[i - 1].c).lerp(TINT[i].c, Math.max(0, f));
    }
  return out.copy(TINT[TINT.length - 1].c);
}
