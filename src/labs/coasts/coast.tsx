import { StudyButton } from "../shared/study-button";
import { useState } from "react";
import { useMemo, useEffect } from "react";
import * as THREE from "three";
import { Line } from "@react-three/drei";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "@/labs/tick";
import { ScienceStudio, ScienceReadout, Arrow } from "../shared/science-kit";
import { GeomorphicTerrain, DebrisField, GrassPatch } from "../shared/geomorphic-terrain";
import { CoastalWater } from "./coastal-water";
import { RockMaterial } from "../shared/rock-material";
import { CoastalRock as RockPrism, CoastalRockMaterial } from "./coastal-rock";
import { createHeadlandFront, cliffPoint } from "./cliff-geometry";
import { WaterSides } from "../shared/shallow-water";
import { landscapeNoise as noise, landscapeRandom } from "../shared/landscape-noise";

const box = (x: number, z: number, cx: number, cz: number, hx: number, hz: number) => {
  const qx = Math.abs(x - cx) - hx,
    qz = Math.abs(z - cz) - hz;
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0);
};
/** The rock outline in plan as a signed distance, negative inside; the seabed and the fallen
 * debris both follow it. */
const rockDistance = (x: number, z: number, stage: number) =>
  Math.min(
    box(x, z, -2.23, -0.83, 1.0, 1.8),
    stage < 2 ? box(x, z, -1.05, 0, 1.95, 0.65) : box(x, z, 0.6, 0, 0.36, 0.55),
  );
/** Wave-cut platform around the rock, deepening offshore, with a sandy beach in the cove. */
function seabed(stage: number) {
  return (x: number, z: number) => {
    const rock = rockDistance(x, z, stage),
      ledges = 0.012 * Math.sin(x * 9 + Math.sin(z * 5)) + 0.025 * (noise(x * 3, z * 3) - 0.5),
      // Next to the cliff the platform stands just above this low-tide water, with rock pools in
      // its hollows; offshore it slopes gently down beneath the sea.
      platform = 0.034 - 0.4 * THREE.MathUtils.smoothstep(rock, 0.1, 1.7) + ledges;
    const cove =
        THREE.MathUtils.smoothstep(-x, 1.5, 2.1) * THREE.MathUtils.smoothstep(z, 0.95, 1.2),
      beach = 0.07 - 0.16 * (z - 1.0) - 0.02 * (x + 2.4);
    return Math.max(platform, THREE.MathUtils.lerp(platform, beach, cove));
  };
}
/** Spit-and-bay geometry: the coast turns inland while the spit carries on across the bay. */
const coastZ = (x: number) =>
  x < -0.3
    ? -0.15 + 0.06 * Math.sin(x * 1.3)
    : -0.15 + 0.06 * Math.sin(-0.39) - 1.1 * THREE.MathUtils.smoothstep(x, -0.3, 2.4);
const spitTip = (progress: number) => 0.4 + 2.4 * progress;
const spitCentre = (x: number, tip: number) =>
  -0.06 - 0.06 * Math.max(0, x) - 0.3 * Math.exp(-(((x - tip) / 0.28) ** 2));
function spitHeight(x: number, z: number, tip: number) {
  const inland = coastZ(x) - z,
    land = inland > 0 ? 0.2 * THREE.MathUtils.smoothstep(inland, 0, 0.45) - 0.015 : -1,
    dunes = inland > 0.25 ? 0.05 * noise(x * 3, z * 3) : 0,
    c = spitCentre(x, tip),
    seaward = z - c;
  // Open sea deepens offshore; the lagoon behind the spit stays shallow, with marsh at its edge.
  const sea =
    seaward > 0
      ? -0.06 - 0.26 * THREE.MathUtils.smoothstep(seaward, 0.1, 1.6)
      : -0.045 + 0.06 * THREE.MathUtils.smoothstep(-inland, 0.4, 0) + 0.01 * noise(x * 6, z * 6);
  const along =
      THREE.MathUtils.smoothstep(x, -0.6, -0.3) *
      (1 - THREE.MathUtils.smoothstep(x, tip - 0.05, tip + 0.1)),
    ridge = 0.15 * Math.exp(-((seaward / 0.13) ** 2)) * along - 0.03;
  return Math.max(land + dunes, sea, ridge);
}

const SEABED_ROCK = new THREE.Color("#8f8c7a"),
  PLATFORM = new THREE.Color("#b2afa1"),
  WEED = new THREE.Color("#5c6a44"),
  SEA_SAND = new THREE.Color("#b9a983"),
  BEACH = new THREE.Color("#dccb9f");
import { Tag } from "../shared/kit";
import { useT } from "@/lib/i18n";
function Headland({ stage, compare }: { stage: number; compare: boolean }) {
  const tr = useT();
  const geometry = useMemo(() => createHeadlandFront(stage === 0), [stage]);
  const bed = useMemo(() => seabed(stage), [stage]);
  const bedColour = useMemo(
    () => (x: number, y: number, z: number) => {
      const c = SEA_SAND.clone().lerp(SEABED_ROCK, THREE.MathUtils.smoothstep(y, -0.3, -0.12));
      // The exposed platform: pale chalk, wetter and weedier toward the sea.
      c.lerp(PLATFORM, THREE.MathUtils.smoothstep(y, -0.02, 0.03) * 0.8);
      if (y > -0.12 && noise(x * 4 + 2, z * 4) > 0.55) c.lerp(WEED, 0.6);
      if (z > 1 && x < -1.4) c.lerp(BEACH, THREE.MathUtils.smoothstep(y, -0.06, 0.0));
      return c.getStyle();
    },
    [],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  const grasses = useMemo(
    () =>
      Array.from({ length: 110 }, (_, i) => {
        const random = (salt: number) => {
          const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
          return v - Math.floor(v);
        };
        const x = -3.02 + random(1) * 1.3,
          z = -2.4 + random(2) * 1.42;
        const top = x < -2.3 ? 1.69 + ((x + 3.15) / 0.85) * 0.14 : 1.83 - ((x + 2.3) / 0.7) * 0.03;
        const point = cliffPoint(x, top, z + 0.83);
        point[2] -= 0.83;
        return point;
      }),
    [],
  );
  return (
    <>
      <RockPrism
        points={[
          [-3.15, -0.3],
          [-1.3, -0.3],
          [-1.2, 1.52],
          [-1.6, 1.8],
          [-2.3, 1.83],
          [-3.15, 1.69],
        ]}
        depth={3.6}
        position={[0, 0, -0.83]}
      />
      <GrassPatch positions={grasses} height={0.075} color="#7e8860" />
      <GeomorphicTerrain
        height={bed}
        color={bedColour}
        width={7}
        depth={5}
        resolution={200}
        base={-0.55}
        cliff={0.5}
        mottle={0.05}
        section={{ rock: "chalk", soil: 0, regolith: 0.02, beds: 3.2, bedOffset: 0.3 }}
      />
      <WaterSides land={bed} level={() => 0.02} width={7} depth={5} color="#164a5a" />
      {compare && stage >= 2 && (
        <mesh geometry={geometry} renderOrder={3}>
          <meshBasicMaterial color="#bbe5ff" transparent opacity={0.28} depthWrite={false} />
        </mesh>
      )}
      {stage < 2 ? (
        <>
          <mesh geometry={geometry} castShadow receiveShadow>
            <CoastalRockMaterial />
          </mesh>
          {stage === 0 && (
            <RockPrism
              points={[
                [-3, -0.2],
                [0.9, -0.2],
                [0.86, 1.5],
                [0.5, 1.82],
                [-0.7, 1.69],
                [-3, 1.73],
              ]}
              depth={0.82}
              position={[0, 0, -0.24]}
            />
          )}
        </>
      ) : (
        <>
          <RockPrism
            points={[
              [-3, -0.2],
              [-1.12, -0.2],
              [-1.19, 0.6],
              [-1.32, 0.88],
              [-1.23, 1.36],
              [-1.28, 1.52],
              [-1.8, 1.85],
              [-3, 1.73],
            ]}
            depth={1.3}
          />
          <RockPrism
            points={
              stage === 2
                ? [
                    [0.22, -0.2],
                    [0.9, -0.2],
                    [0.95, 0.43],
                    [0.8, 0.85],
                    [0.86, 1.5],
                    [0.55, 1.73],
                    [0.37, 1.2],
                    [0.28, 0.67],
                  ]
                : [
                    [0.2, -0.2],
                    [0.94, -0.2],
                    [0.86, 0.1],
                    [0.66, 0.16],
                    [0.4, 0.17],
                    [0.26, 0.08],
                  ]
            }
            depth={1.05}
            top={stage === 3 ? "#9c9b88" : undefined}
          />
        </>
      )}
      <Tag
        pos={[-0.9, 0.08, 1.25]}
        text={tr("Wave-cut platform")}
        short={tr("Platform")}
        tone="glacier"
        note={tr(
          "A gently sloping rock shelf left behind as waves cut the cliff back, shown here at low tide: exposed at the cliff foot, with rock pools and fallen chalk blocks and flints, and sloping under the sea offshore. It shows where the cliff once stood.",
        )}
        occlude={false}
      />
      <Tag
        priority={1}
        pos={stage === 3 ? [0.57, 0.6, 0] : stage === 2 ? [0.6, 2.05, 0] : [0.35, 2.2, -0.6]}
        text={[tr("Sea cave"), tr("Sea arch"), tr("Sea stack"), tr("Stump")][stage]}
        note={tr(
          "Waves exploit joints in the chalk to enlarge a cave. It can break through to form an arch; the roof collapses to leave a stack, and erosion lowers the stack to a stump. Rock structure controls the details, and the stages are not dated.",
        )}
        occlude={false}
      />
    </>
  );
}
/** Chalk blocks and flint cobbles fallen from the cliffs, lying on the platform at their foot. */
function CliffFootDebris({ stage }: { stage: number }) {
  const { blocks, flints } = useMemo(() => {
    const bed = seabed(stage),
      blocks: [number, number, number][] = [],
      flints: [number, number, number][] = [];
    for (let i = 0; i < 900 && blocks.length < 46; i++) {
      const x = -3.2 + 4.6 * landscapeRandom(i + 11),
        z = -2.4 + 3.6 * landscapeRandom(i + 503),
        d = rockDistance(x, z, stage);
      // Close under the cliffs, thinning outward; none on the cove beach.
      if (d < 0.04 || d > 0.42 || landscapeRandom(i + 77) > 1.15 - d * 2.2) continue;
      if (z > 0.95 && x < -1.4) continue;
      (landscapeRandom(i + 9) > 0.7 ? flints : blocks).push([x, bed(x, z) + 0.012, z]);
    }
    return { blocks, flints };
  }, [stage]);
  return (
    <>
      <DebrisField points={blocks} size={0.075} color="#cfccc0" />
      <DebrisField points={flints} size={0.04} color="#55575a" />
    </>
  );
}
export default function Coasts() {
  const tr = useT();
  const { params, t, trueScale, setParam } = useLabState("params", "t", "trueScale", "setParam");
  useLabTick(1 / 40);
  const [compare, setCompare] = useState(false);
  const mode = Math.round(params.view ?? 0),
    stage = Math.round(params.stage ?? 1),
    constructive = params.constructive > 0.5,
    groyne = params.groyne > 0.5,
    drift = params.drift > 0.5,
    progress = params.spit ?? 0.6,
    v = trueScale ? 1 : 2;
  const height = useMemo(
    () => (x: number, z: number) => {
      if (mode === 1) {
        const base = -0.16 * z;
        return (
          base +
          (constructive ? 0.13 : 0) * Math.exp(-(((z + 0.9) / 0.32) ** 2)) +
          (groyne
            ? (x < 0
                ? 0.13 * Math.exp((-x * x) / 0.5)
                : -0.06 * THREE.MathUtils.smoothstep(x, 0, 0.8)) *
              Math.exp(-(((z + 0.1) / 0.7) ** 2))
            : 0)
        );
      }
      return spitHeight(x, z, spitTip(progress));
    },
    [mode, constructive, groyne, progress],
  );
  const color = useMemo(
    () => (x: number, y: number, z: number) => {
      const h = y,
        c = new THREE.Color("#8b8b70")
          .lerp(new THREE.Color("#d8c79e"), THREE.MathUtils.smoothstep(h, 0.01, 0.07))
          .lerp(new THREE.Color("#cdbb92"), THREE.MathUtils.smoothstep(h, 0.08, 0.14));
      // Shingle on the berm crest, then marram-covered dunes and grassland inland.
      c.lerp(new THREE.Color("#9d9585"), Math.exp(-(((h - 0.12) / 0.025) ** 2)) * 0.5);
      c.lerp(new THREE.Color("#9da36a"), THREE.MathUtils.smoothstep(h, 0.17, 0.26) * 0.8);
      c.lerp(
        new THREE.Color("#7c9a55"),
        THREE.MathUtils.smoothstep(-z, 1.3, 1.9) * THREE.MathUtils.smoothstep(h, 0.15, 0.2),
      );
      // Salt marsh in the sheltered, shallow water behind the spit.
      if (mode === 2 && h > -0.02 && h < 0.03 && z < spitCentre(x, spitTip(progress)) && x > -0.3)
        c.lerp(new THREE.Color("#7c8a55"), 0.7);
      return c.multiplyScalar(0.96 + 0.08 * noise(x * 10, z * 10)).getStyle();
    },
    [mode, progress],
  );
  const headlandBed = useMemo(() => seabed(stage), [stage]);
  const zigzag = useMemo(
    () =>
      Array.from({ length: 17 }, (_, i) => {
        const x = -2.8 + Math.floor(i / 2) * 0.7 + (i % 2) * 0.7,
          z = i % 2 ? -0.5 : 0.6;
        return [x, height(x, z) + 0.055, z] as [number, number, number];
      }).filter((p) => p[0] <= (groyne ? 0.05 : 3)),
    [height, groyne],
  );
  return (
    <>
      <ScienceStudio
        horizon
        slug="coasts"
        camera={[4.3, 3.4, 7]}
        scale={
          mode === 0
            ? tr("Headland: 1 scene unit = 10 m · common distances")
            : tr("Beach / spit: 1 scene unit = 20 m · vertical ×2")
        }
        trueScale={
          mode === 0
            ? tr("Headland: common 10 m scale · water symbols enlarged")
            : tr("Beach / spit: common 20 m scale · grains and vegetation enlarged")
        }
      >
        {mode === 0 ? (
          <Headland stage={stage} compare={compare} />
        ) : (
          <group scale={[1, v, 1]}>
            <GeomorphicTerrain
              height={height}
              color={color}
              width={7}
              depth={5}
              resolution={200}
              base={-0.4}
              cliff={0.3}
              mottle={0.05}
              section={{ rock: "sand", soilTone: "sandy", soil: 0.015, regolith: 0, beds: 5 }}
            />
            <GrassPatch
              positions={Array.from({ length: 145 }, (_, i) => {
                const a = i * 2.399,
                  r = Math.sqrt((i * 0.618) % 1),
                  x = -1.7 + Math.cos(a) * r * 1.15,
                  z = -1.25 + Math.sin(a) * r * 0.56;
                return [x, height(x, z), z] as [number, number, number];
              }).filter((p) => p[1] > 0.13)}
              height={0.06}
            />
            {mode === 1 && groyne && (
              <group>
                {Array.from({ length: 12 }, (_, i) => (
                  <mesh
                    key={i}
                    position={[0.015 * Math.sin(i * 17), 0.08, -1.02 + i * 0.16]}
                    rotation={[0.02, Math.sin(i * 13) * 0.1, 0.04 * Math.sin(i)]}
                    castShadow
                  >
                    <boxGeometry args={[0.16, 0.36, 0.145]} />
                    <RockMaterial color="#655d4b" />
                  </mesh>
                ))}
              </group>
            )}
            {mode === 1 && drift && (
              <>
                <Line points={zigzag} color="#f0c889" lineWidth={1.4} />
                {Array.from({ length: 13 }, (_, i) => {
                  const u = ((t + i / 13) % 1) * (zigzag.length - 1),
                    j = Math.floor(u),
                    a = new THREE.Vector3(...zigzag[j]).lerp(
                      new THREE.Vector3(...zigzag[Math.min(j + 1, zigzag.length - 1)]),
                      u - j,
                    );
                  if (groyne && a.x > -0.05) return null;
                  return (
                    <mesh key={i} position={a}>
                      <sphereGeometry args={[0.035, 10, 8]} />
                      <meshBasicMaterial color="#f5d8a0" />
                    </mesh>
                  );
                })}
              </>
            )}
            <Tag
              pos={[-1.6, 0.75, -1.3]}
              text={
                mode === 1
                  ? constructive
                    ? tr("Berm-building example")
                    : tr("Eroded profile example")
                  : tr("Mainland")
              }
              note={
                mode === 1
                  ? tr(
                      "These two beach profiles show a possible net gain (a berm) or loss of sand. Real outcomes also depend on wave height and period, grain size, beach slope and tide level.",
                    )
                  : tr(
                      "The spit is attached to the mainland at this end. Sediment drifting along the coast feeds its growth.",
                    )
              }
              occlude={false}
            />
            {mode === 1 && groyne && (
              <Tag
                pos={[-0.55, 0.42, -0.2]}
                text={tr("Sand trapped up-drift")}
                note={tr(
                  "The groyne interrupts longshore drift, so sand accumulates on the up-drift side and the beach there widens.",
                )}
                occlude={false}
              />
            )}
            <Tag
              pos={
                mode === 1
                  ? groyne
                    ? [2.2, 0.35, -0.3]
                    : [1.7, 0.55, 0.8]
                  : [
                      Math.max(0.5, spitTip(progress) - 0.6),
                      0.35,
                      spitCentre(Math.max(0.5, spitTip(progress) - 0.6), spitTip(progress)),
                    ]
              }
              text={
                mode === 1
                  ? groyne
                    ? tr("Down-drift supply reduced")
                    : tr("Longshore transport")
                  : tr("Spit")
              }
              note={
                mode === 1
                  ? tr(
                      "Swash runs up the beach at an angle and backwash returns straight down the slope, so grains zigzag along the shore; currents also move sediment. The groyne traps this supply, though on real coasts some sand passes round groynes and wave direction changes.",
                    )
                  : tr(
                      "A spit is attached to land at one end and grows into open water as drifting sediment builds up. A hooked end can record changing waves and currents. Sheltered water behind it fills with mud and salt marsh. Spit extent is a chosen shape, not a predicted growth rate.",
                    )
              }
              occlude={false}
            />
          </group>
        )}
        {mode === 0 ? (
          <CoastalWater height={headlandBed} vertical={1} stage={stage} />
        ) : (
          <>
            <CoastalWater height={height} vertical={v} stage={stage} />
            <WaterSides
              land={(x, z) => height(x, z) * v}
              level={() => 0.02}
              width={7}
              depth={5}
              color="#164a5a"
            />
          </>
        )}
        {mode === 0 && <CliffFootDebris stage={stage} />}

        <Arrow from={[-2, 0.55, 2]} to={[-1.3, 0.55, 0.8]} width={5} color="#a7d0d3" />
        <Tag
          pos={[-2.7, 1.1, 2.4]}
          text={tr("Wave approach")}
          priority={1}
          note={tr("Waves reach the shore at an angle. The arrow is a symbol, not to scale.")}
          occlude={false}
        />
        {mode === 2 && drift && (
          <>
            <Arrow from={[-2.8, 0.3, 0.45]} to={[-0.6, 0.3, 0.3]} width={5} color="#f0c889" />
            <Tag
              pos={[-1.7, 0.05, 1.1]}
              text={tr("Longshore drift")}
              priority={2}
              note={tr(
                "Sediment moved along the coast by oblique waves keeps traveling in the same direction where the coast turns inland, and is deposited to build the spit.",
              )}
              occlude={false}
            />
          </>
        )}
      </ScienceStudio>
      <ScienceReadout>
        {mode === 0 && (
          <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
            {[tr("Cave"), tr("Arch"), tr("Stack"), tr("Stump")].map((n, i) => (
              <StudyButton
                key={n}
                aria-pressed={stage === i}
                onClick={() => {
                  setParam("stage", i);
                }}
              >
                {n}
              </StudyButton>
            ))}
            {stage >= 2 && (
              <StudyButton aria-pressed={compare} onClick={() => setCompare(!compare)}>
                {tr("Overlay former arch")}
              </StudyButton>
            )}
          </div>
        )}
        {mode === 0
          ? tr(
              "Look into the cave from the sea, then compare the arch, stack and stump. The chalk headland, banded with dark flint, stands on a wave-cut platform; the cave has a back wall.",
            )
          : mode === 1
            ? tr(
                "Swash moves grains diagonally up the beach; backwash returns them straight downslope. The zigzag is one simplified pathway.",
              )
            : tr(
                "A spit grows from the shore across a bay, sheltering a shallow lagoon with salt marsh behind it. Change Spit extent to compare its length; the water beyond its tip stays open.",
              )}{" "}
        <br />
        {mode === 1
          ? groyne
            ? tr(
                "Groyne on: grains are trapped on the up-drift side, so less reaches the beach beyond. The groyne creates no new sediment.",
              )
            : tr(
                "Toggle Constructive waves to compare a beach with a berm and an eroded beach; both are example profiles.",
              )
          : tr(
              "No erosion or growth rate is calculated. Rock structure, waves, tides and sediment supply control real coasts.",
            )}
      </ScienceReadout>
    </>
  );
}
