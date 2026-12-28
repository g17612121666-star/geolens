import { StudyButton } from "../shared/study-button";
import { useState } from "react";
import { GuideLine as Line } from "../shared/guide-line";
import { useMemo } from "react";
import * as THREE from "three";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "@/labs/tick";
import { settlingDistance, settlingVelocity } from "@/lib/fluvial-science";
import { ScienceStudio, ScienceReadout, Arrow } from "../shared/science-kit";
import { GeomorphicTerrain, GrassPatch, DebrisField } from "../shared/geomorphic-terrain";
import { ShallowWater } from "../shared/shallow-water";
import { Tag } from "../shared/kit";
import { landscapeNoise as noise, landscapeRandom as random } from "../shared/landscape-noise";
import { PlantStand } from "../shared/natural-world";
import { Buildings } from "../shared/hazard-parts";
import { farmland, settlement } from "../shared/hazard-utils";
import type { LandSection } from "../shared/land-section";
import { useT } from "@/lib/i18n";

// One meander bend: its apex lies away from the default camera, so the point bar inside it faces
// the viewer, and the channel swings back toward the front near each end of the block.
const AMPLITUDE = 1.1,
  WAVE = 1.05,
  /** Half the channel's width at the waterline. */
  HALF = 0.27,
  /** Water stands this far below the floodplain. */
  FREEBOARD = 0.032;
const bend = (x: number) => -AMPLITUDE * Math.cos(x * WAVE);
const inside = (x: number) => (Math.cos(x * WAVE) >= 0 ? 1 : -1);
/** Signed distance across the channel, positive toward the inside of the bend, measured square
 * to the channel so it keeps its width where it runs obliquely. */
const across = (x: number, z: number) =>
  ((z - bend(x)) * inside(x)) / Math.hypot(1, AMPLITUDE * WAVE * Math.sin(x * WAVE));
const bendStrength = (x: number) => Math.abs(Math.cos(x * WAVE));
const floodplain = (x: number) => 0.15 - 0.009 * x;
/** How far the point bar reaches inside the bend before the older floodplain begins. */
const barWidth = (x: number) => 0.18 + 0.85 * bendStrength(x);

/**
 * Point-bar reach: a steep cut bank (the river cliff) over a deep pool on the outside of the bend;
 * the bed shallows across the channel and rises as a bare sand bar, then older scroll ridges, on
 * the inside. The pool is deepest at the bend apex and shallow where the channel crosses over.
 */
function pointBarHeight(x: number, z: number) {
  const q = across(x, z),
    k = bendStrength(x),
    fp = floodplain(x) + 0.008 * (noise(x * 1.5, z * 1.5) - 0.5),
    water = fp - FREEBOARD,
    pool = 0.02 + 0.045 * k,
    // Bed: deepest under the outer bank, rising to the waterline at the inner edge.
    bed = water - pool * (1 - THREE.MathUtils.smoothstep(q, -HALF, HALF)),
    // Cut bank: the bed meets the floodplain in a near-vertical cliff.
    cliff = THREE.MathUtils.smoothstep(q, -HALF - 0.035, -HALF),
    outer = THREE.MathUtils.lerp(fp, bed, cliff);
  if (q < -HALF) return outer;
  if (q < HALF) return bed;
  // The bar rises gently from the water to the floodplain, crossed by low scroll ridges.
  const rise = THREE.MathUtils.smoothstep(q, HALF, HALF + barWidth(x)),
    scroll = q > HALF + 0.12 ? 0.0035 * Math.sin((q - HALF) * 45) * k * (1 - rise) : 0;
  return water + FREEBOARD * rise + scroll;
}
const pointBarLevel = (x: number) => floodplain(x) - FREEBOARD;

/** Straight reach with natural levees that thin across a lower backswamp. */
const leveeRise = (d: number) => 0.045 * Math.exp(-(((d - 0.3) / 0.16) ** 2));
function leveeHeight(x: number, z: number) {
  const d = Math.abs(z);
  return (
    0.14 -
    0.006 * x +
    leveeRise(d) -
    0.012 * THREE.MathUtils.smoothstep(d, 0.8, 1.5) -
    0.1 * Math.exp(-((d / 0.22) ** 8)) +
    0.004 * (noise(x * 2, z * 2) - 0.5)
  );
}

/** Delta: a coastal plain behind the shoreline, and a fan-shaped lobe built out into the sea. */
const COAST = -1.2;
const branchZ = (b: number, x: number) =>
  x < COAST ? 0 : b * (x - COAST) * 0.38 + 0.05 * Math.sin(x * 3 + b);
/** Position within the lobe: 0 at the apex, 1 at the delta front. */
const lobe = (x: number, z: number) =>
  Math.hypot((x - COAST) / 2.7, z / (0.45 + 0.42 * Math.max(0, x - COAST)));
function deltaPlain(x: number, z: number) {
  if (x < COAST) return 0.11 - 0.035 * (x + 3);
  const seabed = Math.max(-0.15, 0.04 - 0.1 * (x - COAST)),
    top = 0.045 - (0.022 * (x - COAST)) / 2.7;
  return THREE.MathUtils.lerp(top, seabed, THREE.MathUtils.smoothstep(lobe(x, z), 0.82, 1.02));
}
function deltaHeight(x: number, z: number) {
  const plain = deltaPlain(x, z);
  let channel = 0;
  for (const b of x < COAST ? [0] : [-1, 0, 1]) {
    const d = Math.abs(z - branchZ(b, x));
    channel = Math.max(channel, 0.03 * Math.exp(-((d / 0.06) ** 2)));
  }
  return (
    plain -
    channel * THREE.MathUtils.smoothstep(plain, -0.02, 0.02) +
    0.003 * (noise(x * 3, z * 3) - 0.5)
  );
}

/** Cut-face sediments for each environment. */
const SECTIONS: LandSection[] = [
  {
    soilTone: "sandy",
    soil: 0.012,
    regolith: 0,
    // Older floodplain muds, then a fining-upward point-bar sequence: gravel lag, cross-bedded
    // sand, silt and clay.
    custom: `
  float y=p.y;
  if(y<-.08)return mix(vec3(.50,.48,.45),vec3(.44,.42,.40),step(.5,fract(y*90.)))*mix(.93,1.05,g);
  if(y<-.045){vec3 c=mix(vec3(.62,.57,.50),vec3(.70,.65,.57),g);
    float peb=smoothstep(.66,.72,sNoise(vec2(p.x+p.z,y)*vec2(70.,90.)));
    return mix(c,vec3(.46,.43,.39),peb*.8);}
  if(y<.07){float lam=fract((y+(p.x+p.z)*.25)*70.);
    return mix(vec3(.80,.70,.52),vec3(.71,.61,.45),smoothstep(.3,.7,lam))*mix(.93,1.05,g);}
  float lam=fract(y*120.);
  return mix(vec3(.58,.50,.40),vec3(.50,.43,.35),step(.5,lam))*mix(.93,1.05,g);`,
  },
  {
    soilTone: "loam",
    soil: 0.01,
    regolith: 0,
    // Flood silts drape the levees, thickest and sandiest beside the channel.
    custom: `
  float dz=abs(p.z),drape=.02+.045*exp(-sq((dz-.3)/.16));
  float base=.14-.006*p.x-.012*smoothstep(.8,1.5,dz);
  if(p.y>base-.012){
    float coarse=exp(-max(0.,dz-.25)*3.);
    float lam=step(.5,fract((p.y-base)*160.));
    vec3 silt=mix(vec3(.62,.53,.42),vec3(.74,.64,.48),coarse);
    return mix(silt,silt*.82,lam)*mix(.93,1.05,g);
  }
  float lam=fract((p.y+(p.x+p.z)*.2)*45.);
  vec3 sand=mix(vec3(.72,.64,.50),vec3(.62,.55,.43),smoothstep(.3,.7,lam));
  float peb=smoothstep(.66,.72,sNoise(vec2(p.x+p.z,p.y)*vec2(70.,90.)))*step(p.y,-.06)*step(-.12,p.y);
  if(p.y<-.12)sand=mix(vec3(.50,.48,.45),vec3(.44,.42,.40),step(.5,fract(p.y*90.)));
  return mix(sand,vec3(.46,.43,.39),peb*.8)*mix(.93,1.05,g);`,
  },
  {
    soilTone: "peat",
    soil: 0.01,
    regolith: 0,
    // Delta: flat topsets over seaward-dipping foresets over fine bottomsets.
    custom: `
  float front=1.6-1.3*smoothstep(.0,1.5,abs(p.z));
  if(p.y>.11)return mix(vec3(.55,.49,.40),vec3(.47,.42,.35),step(.5,fract(p.y*140.)))*mix(.93,1.05,g);
  if(p.y>-.1){
    float f=fract((p.y+(p.x-front)*.16)*55.);
    return mix(vec3(.78,.69,.52),vec3(.64,.56,.42),smoothstep(.35,.65,f))*mix(.92,1.06,g);
  }
  return mix(vec3(.46,.44,.42),vec3(.40,.38,.37),step(.5,fract(p.y*90.)))*mix(.93,1.05,g);`,
  },
];

const MEADOW = new THREE.Color("#86a55a"),
  SAND = new THREE.Color("#dcc596"),
  GRASS_BAR = new THREE.Color("#a7ad6d"),
  SWALE = new THREE.Color("#6f8a52"),
  WET = new THREE.Color("#8d8268"),
  MARSH = new THREE.Color("#7d915a"),
  REED = new THREE.Color("#a59a68"),
  MUD = new THREE.Color("#8b8170"),
  SWAMP = new THREE.Color("#6d7f4b");

export default function RiverDeposition() {
  const tr = useT();
  const { params, t, trueScale } = useLabState("params", "t", "trueScale");
  useLabTick(1 / 40);
  const [station, setStation] = useState(0);
  const zProbe = bend(0) + [-0.18, 0, 0.18][station],
    bed = pointBarHeight(0, zProbe),
    surface = pointBarLevel(0);
  const mode = Math.round(params.feature ?? 0),
    flood = params.flood > 0.5,
    grain = params.grain ?? 40,
    v = trueScale ? 1 : 5;
  const height = useMemo(
    () => (mode === 0 ? pointBarHeight : mode === 1 ? leveeHeight : deltaHeight),
    [mode],
  );
  const color = useMemo(
    () => (x: number, y: number, z: number) => {
      const c = new THREE.Color();
      if (mode === 0) {
        const q = across(x, z),
          h = pointBarHeight(x, z) - pointBarLevel(x),
          bar = barWidth(x);
        // Meadow floodplain with a few field boundaries.
        c.copy(farmland(x, z, 0.55)).lerp(MEADOW, 0.75);
        // The bar: bare sand from the waterline, then scroll ridges colonized by grass and
        // willow, alternating with damp swales, until the older floodplain.
        if (q > HALF - 0.04 && q < HALF + bar) {
          const sand = 0.1 + 0.22 * bendStrength(x),
            age = THREE.MathUtils.smoothstep(q, HALF + sand, HALF + bar),
            swale = 0.5 + 0.5 * Math.sin((q - HALF) * 45);
          c.copy(SAND)
            .lerp(GRASS_BAR, THREE.MathUtils.smoothstep(q, HALF + sand - 0.04, HALF + sand + 0.06))
            .lerp(
              SWALE,
              swale *
                0.6 *
                (1 - age * 0.7) *
                THREE.MathUtils.smoothstep(q, HALF + sand, HALF + sand + 0.1),
            )
            .lerp(MEADOW, age * 0.75);
        }
        if (h < 0.003) c.copy(WET);
        return c.getStyle();
      }
      if (mode === 1) {
        const d = Math.abs(z);
        if (d < 0.2) return WET.getStyle();
        c.copy(farmland(x, z, 0.5)).lerp(MEADOW, 0.3);
        c.lerp(SWAMP, THREE.MathUtils.smoothstep(d, 0.9, 1.5) * 0.75);
        c.lerp(SAND, Math.exp(-(((d - 0.24) / 0.05) ** 2)) * 0.6);
        return c.getStyle();
      }
      if (y < 0) return MUD.getStyle();
      c.copy(MARSH).lerp(REED, noise(x * 4, z * 4));
      if (x < COAST - 0.1) c.copy(farmland(x, z, 0.45)).lerp(MEADOW, 0.3);
      c.lerp(SAND, 1 - THREE.MathUtils.smoothstep(y, 0.008, 0.024));
      return c.getStyle();
    },
    [mode],
  );
  const level = useMemo(
    () =>
      mode === 0
        ? (x: number) => pointBarLevel(x)
        : mode === 1
          ? (x: number) => (flood ? 0.2 - 0.006 * x : 0.115 - 0.006 * x)
          : // Channel water sits just below the delta plain, and never below sea level.
            (x: number, z: number) => Math.max(0.012, deltaPlain(x, z) - 0.014),
    [mode, flood],
  );
  const tint = useMemo(
    () =>
      mode === 2
        ? // Muddy channel water and a sediment plume fanning out beyond the delta front.
          (x: number, z: number) => Math.max(0, 1 - Math.max(0, lobe(x, z) - 0.85) * 1.6)
        : mode === 1 && flood
          ? () => 0.85
          : () => 0.35,
    [mode, flood],
  );
  const paths = useMemo(
    () =>
      mode < 2
        ? [
            Array.from({ length: 181 }, (_, i) => {
              const x = -3 + (i / 180) * 6,
                z = mode === 0 ? bend(x) - 0.06 * inside(x) : 0;
              return [x, level(x, z) + 0.004, z] as [number, number, number];
            }),
          ]
        : [-1, 0, 1].map((b) =>
            Array.from({ length: 121 }, (_, i) => {
              const x = -3 + (i / 120) * 4.4,
                z = branchZ(b, x);
              return [x, level(x, z) + 0.004, z] as [number, number, number];
            }),
          ),
    [mode, level],
  );
  // Plants and houses sit outside the exaggerated group so they keep their true shape.
  const plants = useMemo(() => {
    const trees: [number, number, number][] = [],
      reeds: [number, number, number][] = [];
    for (let i = 0; i < 900 && trees.length < 60; i++) {
      const x = -2.85 + random(i + 7) * 5.7,
        z = -1.85 + random(i + 71) * 3.7,
        h = height(x, z),
        n = noise(x * 2.5 + 1, z * 2.5);
      const ok =
        mode === 0
          ? // Riparian trees above the cut bank, willows on the older scroll ridges.
            (across(x, z) < -HALF - 0.08 && across(x, z) > -HALF - 0.45 && n > 0.45) ||
            (across(x, z) > HALF + 0.55 && across(x, z) < HALF + barWidth(x) + 0.3 && n > 0.5) ||
            n > 0.8
          : mode === 1
            ? (Math.abs(Math.abs(z) - 0.32) < 0.08 && n > 0.35) || (Math.abs(z) > 1.3 && n > 0.7)
            : x < COAST - 0.2 && Math.abs(z) > 0.25 && n > 0.5;
      if (ok) trees.push([x, h * v - 0.004, z]);
    }
    for (let i = 0; i < 400 && reeds.length < 120; i++) {
      const x = -2.85 + random(i + 300) * 5.7,
        z = -1.85 + random(i + 371) * 3.7,
        h = height(x, z);
      const ok =
        mode === 0
          ? across(x, z) > HALF + 0.1 && across(x, z) < HALF + 0.3
          : mode === 1
            ? Math.abs(z) > 1.1
            : x > COAST && h > 0.016 && lobe(x, z) < 0.85;
      if (ok) reeds.push([x, h * v, z]);
    }
    return { trees, reeds };
  }, [mode, height, v]);
  const houses = useMemo(
    () =>
      mode === 1
        ? settlement(-1.6, 0.34, 7, 0.35, 0.06, 6, (x, z) => Math.abs(Math.abs(z) - 0.32) < 0.07)
        : mode === 2
          ? settlement(-2.3, 0.9, 6, 0.4, 0.06, 3, (x, z) => Math.abs(z) > 0.3)
          : [],
    [mode],
  );
  return (
    <>
      <ScienceStudio
        horizon
        slug="river-deposition"
        camera={[3.5, 4.3, 7]}
        scale={tr("600 × 400 m conceptual reach · relief ×5 · sediment symbols enlarged")}
        trueScale={tr(
          "1 scene unit = 100 m · one geometric scale · water, sediment and vegetation symbols enlarged",
        )}
      >
        <group scale={[1, v, 1]}>
          <GeomorphicTerrain
            height={height}
            color={color}
            base={-0.18}
            resolution={220}
            cliff={0.35}
            mottle={0.06}
            section={SECTIONS[mode]}
          />
          <ShallowWater
            land={height}
            level={level}
            deep={mode === 2 ? 0.12 : 0.07}
            tint={tint}
            sediment={mode === 2 ? "#a08a5c" : "#8f7e58"}
            shallowColour={mode === 2 ? "#7fae9f" : "#86ab98"}
            deepColour={mode === 2 ? "#23627a" : "#33707e"}
          />
          {paths.map((p, k) =>
            Array.from({ length: 13 }, (_, i) => {
              const a = p[Math.floor(((t + i / 13) % 1) * (p.length - 1))];
              return (
                <mesh key={`${k}-${i}`} position={[a[0], a[1] + 0.004, a[2]]} scale={[1, 1 / v, 1]}>
                  <sphereGeometry args={[0.019, 8, 6]} />
                  <meshBasicMaterial color="#edd1a3" />
                </mesh>
              );
            }),
          )}
          {mode === 0 ? (
            <>
              <Line
                points={[
                  [0, surface + 0.008, bend(0) - HALF],
                  [0, surface + 0.008, bend(0) + HALF],
                ]}
                color="#c7f1ff"
                dashed
                dashSize={0.036}
                gapSize={0.02}
              />
              <Line
                points={[
                  [0, bed, zProbe],
                  [0, surface + 0.046, zProbe],
                ]}
                depthTest={false}
                transparent
                renderOrder={7}
                color="#ffd274"
                lineWidth={3}
              />
              <mesh position={[0, surface + 0.046, zProbe]} scale={[1, 1 / v, 1]}>
                <sphereGeometry args={[0.036, 20, 12]} />
                <meshBasicMaterial color="#ffda88" />
              </mesh>
              <Tag
                pos={[-0.2, 0.15, bend(-0.2) + HALF + 0.35]}
                text={tr("Point bar")}
                note={tr(
                  "Sand and gravel build out on the inside of the bend, where the flow is slower and shallower. Older bars become the curved ridges behind, colonized by grass and trees. Spiraling (helicoidal) flow and sediment supply also shape the bar, so surface speed alone does not explain it.",
                )}
                occlude={false}
              />
              <Tag
                pos={[0.55, 0.24, bend(0.55) - HALF - 0.15]}
                text={tr("River cliff")}
                note={tr(
                  "On the outside of the bend the deepest, fastest flow undercuts the bank, which collapses to leave a steep cliff exposing the floodplain sediments.",
                )}
                occlude={false}
              />
              <Arrow
                from={[-0.5, 0.14, bend(-0.5) - 0.1]}
                to={[0.5, 0.14, bend(0.5) - 0.1]}
                color="#a2ced3"
                width={0.65}
              />
            </>
          ) : mode === 1 ? (
            <>
              <Tag
                pos={[0.2, 0.24, 0.32]}
                text={tr("Natural levee")}
                note={tr(
                  "When the river overtops its banks the flow slows at once, so the coarsest sediment drops beside the channel. Repeated floods build these low ridges. They are sedimentary landforms, not constructed flood defenses.",
                )}
                occlude={false}
              />
              <Tag
                pos={[1.7, 0.2, -1.4]}
                text={tr("Floodplain")}
                note={tr(
                  "Finer silt and clay travel farther in overbank flow and settle in the lower, wetter backswamp. The cut face shows the flood layers thinning away from the channel.",
                )}
                occlude={false}
              />
            </>
          ) : (
            <>
              <Tag
                pos={[0.5, 0.1, 0.75]}
                text={tr("Distributaries")}
                note={tr(
                  "A delta grows where the river supplies sediment faster than waves and tides remove it. Channels split and shift; the three branches here are illustrative. The cut face shows flat topsets over seaward-sloping foresets.",
                )}
                occlude={false}
              />
              <Tag
                pos={[1.7, 0.1, -1.1]}
                text={tr("River mouth")}
                note={tr(
                  "Not every river mouth builds a delta. Tides, waves, sea-level history and sediment supply can maintain an estuary instead. The brown plume shows sediment carried out into the sea.",
                )}
                occlude={false}
              />
            </>
          )}
        </group>
        <PlantStand kind="broadleaf" scale={0.1} seed={11} positions={plants.trees} />
        <GrassPatch
          positions={plants.reeds}
          height={0.05}
          color={mode === 2 ? "#9a9a5e" : "#7f9150"}
        />
        <Buildings items={houses} ground={(x, z) => height(x, z) * v} />
        {mode === 0 && (
          <DebrisField
            points={Array.from({ length: 70 }, (_, i) => {
              const x = -1.3 + random(i + 843) * 2.6,
                z = bend(x) + (HALF - 0.02 + random(i + 286) * 0.14) * inside(x);
              return [x, (height(x, z) + 0.002) * v, z] as [number, number, number];
            }).filter(([x, , z]) => across(x, z) > HALF - 0.05)}
            size={0.012}
            color="#b5a187"
          />
        )}
        {/* Stand the tube on the block top so the grain is not hidden behind the landscape. */}
        <group position={[-2.3, 0.18 * v + 0.45, -2.4]}>
          <mesh>
            <cylinderGeometry args={[0.19, 0.19, 0.9, 32, 1, true]} />
            <meshPhysicalMaterial
              color="#99c9d1"
              transparent
              opacity={0.16}
              roughness={0.15}
              side={2}
              depthWrite={false}
            />
          </mesh>
          <mesh
            position={[
              0,
              -0.45 + Math.max(0, 1 - (t * settlingVelocity(grain * 1e-6) * 1200) / 2) * 0.9,
              0,
            ]}
          >
            <icosahedronGeometry args={[0.05, 1]} />
            <meshStandardMaterial color="#d2be93" roughness={0.9} />
          </mesh>
          <Tag
            pos={[0, 0.65, 0]}
            text={tr("Settling · 2 m / 20 min")}
            note={tr(
              "A separate, enlarged tube, not at landscape scale. One play-through lasts 20 minutes; the grain falls through 2 m of still fresh water at its Stokes settling speed.",
            )}
            occlude={false}
          />
        </group>
      </ScienceStudio>
      <ScienceReadout>
        {mode === 0 && (
          <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
            {[tr("Outer bank"), tr("Midstream"), tr("Inner bank")].map((n, i) => (
              <StudyButton
                key={n}
                aria-pressed={station === i}
                onClick={() => {
                  setStation(i);
                }}
              >
                {n}
              </StudyButton>
            ))}
            <strong>{tr("Water depth {m} m", { m: ((surface - bed) * 100).toFixed(2) })}</strong>
          </div>
        )}
        {mode === 0
          ? tr(
              "Move the gold probe across the bend. Where does the river run deepest? The sandbar stays fixed as the water flows past.",
            )
          : mode === 1
            ? flood
              ? tr(
                  "Overbank flow shown · natural levees border a lower floodplain. Toggle Overbank water to compare.",
                )
              : tr(
                  "Channel flow shown · natural levees border a lower floodplain. Toggle Overbank water to compare.",
                )
            : tr(
                "A delta of river sediment, crossed by branching distributaries, builds out into the sea. Not every river mouth builds a delta; many end in estuaries.",
              )}{" "}
        <br />
        {tr(
          "Separate settling experiment: {grain} μm quartz spheres settle at {speed} mm/s in still 20 °C fresh water; at 0.1 m/s horizontal transport through 2 m depth, distance ≈ {distance} m. Turbulence and flocculation are excluded.",
          {
            grain: grain.toFixed(0),
            speed: (settlingVelocity(grain * 1e-6) * 1000).toFixed(2),
            distance: settlingDistance(grain * 1e-6).toFixed(0),
          },
        )}
      </ScienceReadout>
    </>
  );
}
