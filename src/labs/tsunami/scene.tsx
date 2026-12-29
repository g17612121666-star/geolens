import { StudyButton } from "../shared/study-button";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { GuideLine as Line } from "@/labs/shared/guide-line";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "@/labs/tick";
import { longWaveTransect, surfaceOffset, tsunamiStage } from "@/lib/ocean-wave-science";
import { ScienceStudio, ScienceReadout, Arrow } from "../shared/science-kit";
import { Tag } from "../shared/kit";
import { RockMaterial } from "../shared/rock-material";
import { TerrainMaterial, PlantStand } from "../shared/natural-world";
import { sectionSides } from "../shared/section-sides";
import { ShelfWater, WaterSection } from "../shared/shelf-water";
import { terrainBlockGeometry } from "../shared/science-geometry";
import { Buildings } from "../shared/hazard-parts";
import { farmland, fbm, settlement } from "../shared/hazard-utils";
import { useT } from "@/lib/i18n";

const TRANSECT = longWaveTransect();
/** 1 scene unit = 100 km horizontally. The ocean runs from x = -2.5 (source) to 2.5 (shelf). */
const X0 = -2.5,
  X1 = 2.5,
  COAST = 2.62,
  LAND = 3.45,
  HALF = 1.15,
  BASE_M = 6200,
  LAND_RELIEF = 4;

/** Water depth in meters along the 1-D transect, with a beach and coastal plain beyond it. */
function transectDepth(x: number) {
  if (x >= X1) return 100 - (x - X1) * 1100;
  const i = THREE.MathUtils.clamp(((x - X0) * 100000) / 2000, 0, TRANSECT.points.length - 1.0001),
    k = Math.floor(i),
    f = i - k;
  return TRANSECT.points[k].depth * (1 - f) + TRANSECT.points[k + 1].depth * f;
}

/** Seafloor or land height in meters; seamounts and canyons fade to the exact transect at the front. */
function floorMetres(x: number, z: number) {
  const front = 1 - THREE.MathUtils.smoothstep(z, HALF - 0.45, HALF - 0.05);
  let y = -transectDepth(x);
  if (x > COAST) {
    const inland = x - COAST;
    y =
      4 +
      60 * Math.min(1, inland / 0.5) ** 1.5 +
      50 * (fbm(x * 2.5, z * 2.5) - 0.5) * inland +
      320 * inland ** 2 * fbm(x * 6, z * 4);
  }
  const deep = 1 - THREE.MathUtils.smoothstep(x, -0.3, 0.6);
  const seamounts =
    1500 * Math.exp(-(((x + 1.4) / 0.22) ** 2) - ((z + 0.5) / 0.22) ** 2) +
    900 * Math.exp(-(((x + 0.6) / 0.16) ** 2) - ((z - 0.15) / 0.18) ** 2);
  const trench = -1600 * Math.exp(-(((x - X0 + 0.02) / 0.09) ** 2));
  const canyon = x > 0.7 && x < X1 ? -260 * Math.exp(-(((z + 0.35 + 0.1 * x) / 0.07) ** 2)) : 0;
  const roughness = 120 * (fbm(x * 3 + 2, z * 3) - 0.5);
  return y + front * (deep * (seamounts + roughness) + trench + canyon);
}

export default function Tsunami() {
  const tr = useT();
  const { t, trueScale, setT } = useLabState("t", "trueScale", "setT");
  const [details, showDetails] = useState(false);
  useLabTick(1 / 55);
  const source = t < 0.15,
    uplift = Math.min(1, t / 0.15),
    seconds = Math.max(0, (t - 0.15) / 0.85) * (TRANSECT.totalTravel + 1200),
    f = trueScale ? 1 : 20,
    departed = seconds > TRANSECT.totalTravel + 1e-6,
    toY = (m: number) => (m / 100000) * f,
    floorY = (m: number) => toY(m > 0 && !trueScale ? m * LAND_RELIEF : m),
    waveY = (m: number, depth: number) => surfaceOffset(m, depth, trueScale);
  // Drawn rise of the uplifted seafloor block: enlarged, but always well below the sea surface.
  const rise = uplift * (trueScale ? toY(1) : 0.15 * Math.abs(toY(-4000))),
    sunk = 0.04 * Math.abs(toY(-4000));
  const elevation = (p: (typeof TRANSECT.points)[number]) =>
    tsunamiStage(p, t, TRANSECT.totalTravel);
  const floor = useMemo(() => {
    const g = terrainBlockGeometry(
      (x, z) => floorY(floorMetres(x + (X0 + LAND) / 2, z)),
      LAND - X0,
      HALF * 2,
      200,
      toY(-BASE_M),
    );
    g.translate((X0 + LAND) / 2, 0, 0);
    const p = g.attributes.position,
      c = new Float32Array(p.count * 3),
      col = new THREE.Color(),
      tone = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i),
        m = floorMetres(x, z),
        n = fbm(x * 4, z * 4);
      if (m > 0) {
        col.copy(farmland(x * 1.6, z * 1.6, 0.5));
        if (m < 12) col.lerp(tone.set("#d9c79f"), 0.9);
      } else {
        const depth = -m;
        col
          .set("#4f4a45")
          .lerp(tone.set("#7c6d58"), 1 - THREE.MathUtils.smoothstep(depth, 200, 3000))
          .lerp(tone.set("#b9a27a"), 1 - THREE.MathUtils.smoothstep(depth, 60, 260));
        col.multiplyScalar(0.88 + 0.24 * n);
      }
      c.set([col.r, col.g, col.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- floorY and toY are redefined each render and read only f, which is listed
  }, [f]);
  useEffect(() => () => floor.dispose(), [floor]);

  // Free surface: one row per transect point, plus a short stretch over the beach.
  const xs = useMemo(
    () => [
      ...TRANSECT.points.map((p) => p.x / 100000 + X0),
      ...Array.from({ length: 8 }, (_, i) => X1 + ((i + 1) / 8) * (COAST + 0.04 - X1)),
    ],
    [],
  );
  const NZ = 24;
  // Use actual transect samples for both the buoy positions and jump times.
  const gauges = [
    Math.round((TRANSECT.points.length - 1) * 0.26),
    Math.round((TRANSECT.points.length - 1) * 0.92),
  ];
  const water = useMemo(() => {
    const g = new THREE.BufferGeometry(),
      pos = new Float32Array(xs.length * NZ * 3),
      idx: number[] = [];
    xs.forEach((x, i) => {
      for (let j = 0; j < NZ; j++) {
        const z = -HALF + (j / (NZ - 1)) * HALF * 2,
          k = i * NZ + j;
        pos.set([x, 0, z], k * 3);
        if (i < xs.length - 1 && j < NZ - 1) idx.push(k, k + 1, k + NZ, k + 1, k + NZ + 1, k + NZ);
      }
    });
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(idx);
    return g;
  }, [xs]);
  useEffect(() => () => water.dispose(), [water]);
  // Front face of the water column, from the bed to the free surface at z = HALF.
  const column = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(xs.length * 2 * 3), 3).setUsage(
        THREE.DynamicDrawUsage,
      ),
    );
    const idx: number[] = [];
    for (let i = 0; i < xs.length - 1; i++) {
      const a = i * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    g.setIndex(idx);
    return g;
  }, [xs]);
  useEffect(() => () => column.dispose(), [column]);
  const heights = useMemo(
    () =>
      xs.map((x, i) => {
        const p = TRANSECT.points[Math.min(i, TRANSECT.points.length - 1)],
          // Over the beach the drawn surface eases back to sea level: run-up is not modeled.
          ease = 1 - THREE.MathUtils.smoothstep(x, X1, COAST + 0.04);
        return waveY(elevation(p), p.depth) * ease;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- waveY and elevation are redefined each render and read only t and trueScale, which are listed
    [xs, t, trueScale],
  );
  const sides = useMemo(() => sectionSides(xs.length - 1, NZ - 1), [xs]);
  useEffect(() => () => sides.geometry.dispose(), [sides]);
  useLayoutEffect(() => {
    const p = water.attributes.position as THREE.BufferAttribute,
      q = column.attributes.position as THREE.BufferAttribute;
    xs.forEach((x, i) => {
      for (let j = 0; j < NZ; j++) p.setY(i * NZ + j, heights[i]);
      q.setXYZ(i * 2, x, floorY(floorMetres(x, HALF)), HALF);
      q.setXYZ(i * 2 + 1, x, Math.max(heights[i], floorY(floorMetres(x, HALF))), HALF);
    });
    p.needsUpdate = true;
    q.needsUpdate = true;
    sides.update(
      p,
      (i, j) => i * NZ + j,
      (x, z) => floorY(floorMetres(x, z)),
    );
    water.computeVertexNormals();
    water.computeBoundingSphere();
    column.computeBoundingSphere();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- floorY is redefined each render from f; heights (listed) is recomputed whenever f changes
  }, [heights, water, column, xs, sides]);

  const crest = TRANSECT.points.reduce(
    (best, p) => (Math.abs(p.travel - seconds) < Math.abs(best.travel - seconds) ? p : best),
    TRANSECT.points[0],
  );
  const crestX = crest.x / 100000 + X0;
  const ground = useMemo(
    () => (x: number, z: number) => floorY(floorMetres(x, z)),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- floorY is redefined each render and reads only f, which is listed
    [f],
  );
  const town = useMemo(
    () =>
      settlement(
        3.0,
        0.05,
        30,
        0.6,
        0.076,
        2,
        (x, z) => x > COAST + 0.12 && x < LAND - 0.05 && Math.abs(z) < HALF - 0.05,
      ),
    [],
  );
  const trees = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let i = 0; out.length < 50 && i < 600; i++) {
      const x = COAST + 0.25 + (LAND - COAST - 0.3) * ((i * 0.618034) % 1),
        z = -HALF + 0.05 + (HALF * 2 - 0.1) * ((i * 0.7548777) % 1);
      if (fbm(x * 3, z * 3) > 0.58 && Math.hypot(x - 3.0, z - 0.05) > 0.35)
        out.push([x, ground(x, z) - 0.003, z]);
    }
    return out;
  }, [ground]);

  const profile = TRANSECT.points.map((p) => ({
      x: 30 + (p.x / TRANSECT.length) * 540,
      y: 55 - elevation(p) * 25,
    })),
    trace = profile.map((p) => `${p.x.toFixed(3)},${p.y.toFixed(3)}`).join(" ");
  return (
    <>
      <ScienceStudio
        slug="tsunami"
        camera={[-2.5, 3.75, 6.2]}
        scale={tr(
          "1 scene unit = 100 km · depth ×20 · wave height a further ×600 · land relief ×80 · troughs clipped above the bed · town illustrative",
        )}
        trueScale={tr(
          "Depth and wave at one common scale · a meters-high wave is invisible over 4 km of water",
        )}
      >
        <mesh geometry={floor} castShadow receiveShadow>
          <TerrainMaterial attach="material-0" kind="sand" color="#d2d2d2" vertexColors />
          <RockMaterial attach="material-1" color="#a28d73" strata />
        </mesh>
        <mesh geometry={water} receiveShadow>
          <ShelfWater />
        </mesh>
        <mesh geometry={sides.geometry}>
          <WaterSection depth={-toY(-4000)} />
        </mesh>
        <mesh geometry={column}>
          <WaterSection depth={-toY(-4000)} opacity={source ? 0.63 : 1} />
        </mesh>
        <Line
          points={xs.map(
            (x, i) => [x, heights[i] + 0.002, HALF + 0.002] as [number, number, number],
          )}
          color="#a8e2ee"
          lineWidth={2}
        />
        <Line
          points={[
            [X0, 0, HALF + 0.007],
            [X1, 0, HALF + 0.007],
          ]}
          color="#f4f5df"
          dashed
          dashSize={0.055}
          gapSize={0.04}
          lineWidth={1.4}
        />
        {gauges.map((j, i) => (
          <group key={j} position={[xs[j], heights[j], 0.28]}>
            <mesh>
              <cylinderGeometry args={[0.045, 0.064, 0.046, 18]} />
              <meshStandardMaterial color={i ? "#ff8f56" : "#ffdf65"} />
            </mesh>
            <mesh position={[0, 0.075, 0]}>
              <cylinderGeometry args={[0.006, 0.009, 0.11, 10]} />
              <meshStandardMaterial color="#34444c" />
            </mesh>
            <mesh position={[0, 0.136, 0]}>
              <sphereGeometry args={[0.014, 12, 8]} />
              <meshBasicMaterial color="#fff9ec" />
            </mesh>
          </group>
        ))}
        <PlantStand kind="palm" positions={trees} scale={0.105} seed={3} />
        <Buildings items={town} ground={ground} />
        {/* Uplifted block of seafloor under the source; its rise is enlarged to be visible. */}
        <mesh position={[X0 + 0.32, toY(-4000) - sunk + (sunk + rise) / 2, 0]}>
          <boxGeometry args={[0.6, sunk + rise, HALF * 2 - 0.01]} />
          <meshStandardMaterial color="#ddbb7f" roughness={0.8} />
        </mesh>
        {source ? (
          <>
            <Arrow
              from={[X0 + 0.32, toY(-4000) + 0.02, HALF + 0.06]}
              to={[X0 + 0.32, toY(-4000) + 0.2 + uplift * 0.45, HALF + 0.06]}
              color="#ddbb7f"
              width={2}
            />
            <Tag
              pos={[X0 + 0.32, 0.05, HALF]}
              text={tr("Seafloor uplift (enlarged)")}
              short={tr("Uplift")}
              tone="sandstone"
              note={tr(
                "Sudden slip on the fault pushes the seafloor up by about 1 m in a few minutes. The whole water column above is lifted, making a broad hump on the sea surface. The gold block and arrow show this uplift, greatly enlarged.",
              )}
              occlude={false}
            />
          </>
        ) : (
          !departed && (
            <>
              <Line
                points={Array.from(
                  { length: 13 },
                  (_, j) =>
                    [
                      crestX,
                      waveY(elevation(crest), crest.depth) + 0.012,
                      -HALF + (j / 12) * HALF * 2,
                    ] as [number, number, number],
                )}
                color="#f0c46e"
                lineWidth={3}
              />
              <Line
                points={[
                  [crestX, waveY(elevation(crest), crest.depth), HALF + 0.004],
                  [crestX, toY(-crest.depth), HALF + 0.004],
                ]}
                color="#f0c46e"
                lineWidth={1.5}
                dashed
                dashSize={0.025}
                gapSize={0.018}
              />
            </>
          )
        )}
        {details && (
          <>
            <Tag
              pos={[-1.7, 0.45, -0.4]}
              text={tr("Deep ocean · 4000 m")}
              short={tr("Deep ocean")}
              note={tr(
                "In deep water the wave travels at about 200 m/s with an amplitude of only 0.5 m. Its period is 20 minutes. The front edge shows the depth used in the calculation.",
              )}
              occlude={false}
            />
            <Tag
              pos={[1.8, 0.45, -0.4]}
              text={tr("Shelf · 100–200 m")}
              short={tr("Shelf")}
              note={tr(
                "Wave speed is √(g h), so it falls as the water shallows. Green’s law makes the amplitude grow as depth to the power −1/4, which keeps the wave’s energy flux constant while depth changes slowly.",
              )}
              occlude={false}
            />
            <Tag
              pos={[3.15, -0.2, HALF]}
              text={tr("Coast · run-up not modeled")}
              short={tr("Coast")}
              note={tr(
                "The calculation ends offshore in 100 m of water. It cannot tell us which buildings would flood.",
              )}
              occlude={false}
            />
          </>
        )}
        {!source && !departed && (
          <Tag
            pos={[crestX, waveY(elevation(crest), crest.depth) + 0.3, HALF]}
            text={`${crest.speed.toFixed(0)} m/s`}
            priority={2}
            tone="sandstone"
            note={tr(
              "Speed of the wave crest at this depth: c = √(g h). It slows as the water shallows, so the wave bunches up and grows taller.",
            )}
            occlude={false}
          />
        )}
      </ScienceStudio>
      <ScienceReadout>
        <div className="flex flex-wrap gap-1 mb-1">
          <StudyButton onClick={() => setT(0.12)}>{tr("Uplift")}</StudyButton>
          {gauges.map((j, i) => {
            const sample = TRANSECT.points[j];
            const at = 0.15 + (0.85 * sample.travel) / (TRANSECT.totalTravel + 1200);
            return (
              <StudyButton
                key={j}
                onClick={() => setT(at)}
                aria-pressed={Math.abs(t - at) < 0.00001}
              >
                {i ? tr("Orange buoy") : tr("Yellow buoy")} (
                {Number(elevation(sample).toFixed(2)).toFixed(2)} m)
              </StudyButton>
            );
          })}
          <StudyButton aria-pressed={details} onClick={() => showDetails(!details)}>
            {tr("Section notes")}
          </StudyButton>
        </div>
        <svg
          viewBox="0 0 600 125"
          className="mx-auto h-24 w-full"
          role="img"
          aria-label={tr(
            "Sea level along a 500 km section. The vertical scale runs from two meters below still water to two meters above.",
          )}
        >
          {[-2, 0, 2].map((y) => (
            <g key={y}>
              <line
                x1="30"
                x2="570"
                y1={55 - y * 25}
                y2={55 - y * 25}
                stroke="#526662"
                strokeDasharray={y === 0 ? undefined : "3 5"}
              />
              <text x="2" y={59 - y * 25} fill="var(--color-mist)" fontSize="11">
                {y} {"m"}
              </text>
            </g>
          ))}
          <polyline points={trace} fill="none" stroke="var(--color-ice)" strokeWidth="2" />
          {gauges.map((j, i) => (
            <g key={j}>
              <line
                x1={profile[j].x}
                x2={profile[j].x}
                y1={6}
                y2={105}
                stroke="currentColor"
                opacity={0.3}
                strokeDasharray="3 4"
              />
              <circle
                cx={profile[j].x}
                cy={profile[j].y}
                r={5}
                fill={i ? "#ff8f56" : "#ffdf65"}
                stroke="#3e4446"
              />
            </g>
          ))}
          <text x="32" y="122" fill="var(--color-mist)" fontSize="11">
            {"0 km"}
          </text>
          <text x="525" y="122" fill="var(--color-mist)" fontSize="11">
            {"500 km"}
          </text>
        </svg>
        {source
          ? tr(
              "The seabed rises {uplift} m, lifting the water above it. The gold arrow exaggerates that rise. As the water spreads both ways, we follow the wave heading toward land.",
              { uplift: uplift.toFixed(2) },
            )
          : departed
            ? tr("The central crest has passed the last sample. Watch the trailing trough.")
            : tr(
                "Propagation stage: {min} min · crest {speed} m/s at {depth} m depth. The central crest reaches 100 m depth at {total} min.",
                {
                  min: (seconds / 60).toFixed(1),
                  speed: crest.speed.toFixed(1),
                  depth: crest.depth.toFixed(0),
                  total: (TRANSECT.totalTravel / 60).toFixed(1),
                },
              )}{" "}
        <br />
        {tr(
          "Choose a buoy to stop the crest there. The dashed line marks still water. Read the height on the chart because the model enlarges the wave. It stops before the wave reaches shore.",
        )}
      </ScienceReadout>
    </>
  );
}
