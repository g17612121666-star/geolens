import { StudyButton } from "../shared/study-button";
import { GuideLine as Line } from "@/labs/shared/guide-line";
import { useLabState } from "@/lib/store/lab-controls";
import { pressureWind } from "@/lib/energy-wind-science";
import { useLabTick } from "@/labs/tick";
import { ScienceStudio, ScienceReadout, Arrow } from "../shared/science-kit";
import { Tag } from "../shared/kit";
import { useEffect, useMemo, useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { airDisplacement, wrapParcel } from "./advection";
import { PlantStand, TerrainMaterial } from "../shared/natural-world";
import { terrainBlockGeometry } from "../shared/science-geometry";
import { Buildings } from "../shared/hazard-parts";
import { farmland, fbm, settlement } from "../shared/hazard-utils";
import { FlowWaterMaterial } from "../shared/flow-water";
import { CloudVolume } from "../atmosphere-layers/weather-volumes";
import { msg, useT } from "@/lib/i18n";

/** Isobar spacing implied by 0.001 m/s² over 150 km at 1.2 kg/m³, in hPa. */
const ISOBAR_HPA = (1.2 * 0.001 * 150000) / 100;
/** The force diagram: a parcel of air raised above the map on a plate, west of center. */
const FORCE_X = -0.4,
  PLATE_Y = 0.42,
  PLATE_R = 1.45;
const COMPASS = [
  msg("N"),
  msg("NE"),
  msg("E"),
  msg("SE"),
  msg("S"),
  msg("SW"),
  msg("W"),
  msg("NW"),
];
const toward = (u: number, v: number) =>
  COMPASS[Math.round((((Math.atan2(u, v) * 180) / Math.PI + 360) % 360) / 45) % 8];
const ss = (x: number, a: number, b: number) => THREE.MathUtils.smoothstep(x, a, b);
/** Regional landscape under the f-plane: a coast to the south-west, hills to the north-east.
 * Relief is hugely exaggerated beside the 150 km grid and plays no part in the wind model. */
function landHeight(x: number, z: number) {
  // Keep relief below the force plate. Narrow tidal inlets follow the
  // shoreline, while the headlands retain a continuous strip of beach.
  const shore = x - 0.6 * z + 0.23 * Math.sin(3.5 * z) + 0.3 * (fbm(x * 3, z * 3) - 0.5);
  const coast = ss(shore, -2.55, -1.99);
  const spur = fbm(x * 1.4 + 2, z * 1.4);
  const ridge = 1 - Math.abs(2 * fbm(x * 2 + 3, z * 3 + spur) - 1);
  const hills = 0.32 * ss(x - z * 0.5, 0.65, 3.6) * spur * (0.5 + 0.5 * ridge);
  return -0.082 * (1 - coast) + coast * (0.026 + 0.015 * (fbm(x * 3, z * 3) - 0.5) + hills);
}
// The field boundaries are viewed from high above. One instanced canopy
// per shrub avoids duplicating thousands of individual leaf triangles.
function Hedgerow({ points }: { points: [number, number, number][] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const bush = new THREE.Object3D();
    const tint = new THREE.Color();
    points.forEach(([x, y, z], i) => {
      const size = 0.65 + 0.35 * Math.sin(i * 3.4) ** 2;
      bush.position.set(x, y, z);
      bush.rotation.y = Math.atan(0.22 * Math.cos(1.1 * x));
      bush.scale.set(0.047, 0.041 * size, 0.023 * size);
      bush.updateMatrix();
      mesh.setMatrixAt(i, bush.matrix);
      mesh.setColorAt(i, tint.set("#335331").multiplyScalar(size));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [points]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, points.length]} castShadow receiveShadow>
      <icosahedronGeometry args={[1, 1]} />
      <meshStandardMaterial roughness={0.96} />
    </instancedMesh>
  );
}
function Landscape() {
  const geometry = useMemo(() => {
    const g = terrainBlockGeometry(landHeight, 6, 5.6, 200, -0.3),
      p = g.attributes.position,
      c = new Float32Array(p.count * 3),
      col = new THREE.Color(),
      tone = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      if (y < 0.013)
        col
          .set("#23566a")
          .lerp(tone.set("#4bb9b2"), ss(y, -0.075, -0.023))
          .lerp(tone.set("#e8ce99"), ss(y, -0.025, 0.003));
      // A calm backdrop: fields muted toward meadow, so the forces and wind stand out.
      else col.copy(farmland(x, z, 0.45)).lerp(tone.set("#8a9752"), 0.1);
      if (fbm(x * 1.6 + 7, z * 1.6) > 0.66) col.lerp(tone.set("#254d36"), 0.83);
      if (y > 0.07) col.lerp(tone.set("#847c68"), ss(y, 0.12, 0.23));
      c.set([col.r, col.g, col.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const trees = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let i = 0; out.length < 140 && i < 2500; i++) {
      const x = -2.9 + 5.8 * ((i * 0.618034) % 1),
        z = -2.7 + 5.4 * ((i * 0.7548777) % 1),
        y = landHeight(x, z);
      if (y > 0.01 && fbm(x * 1.6 + 7, z * 1.6) > 0.65) out.push([x, y - 0.003, z]);
    }
    return out;
  }, []);
  const hedges = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let row = -7; row <= 7; row += 2) {
      for (let i = 0; i < 91; i++) {
        const x = -2.88 + i * 0.064;
        const z = row * 0.36 - 0.2 * Math.sin(x * 1.1);
        const y = landHeight(x, z);
        if (y > 0.02 && y < 0.075 && fbm(x * 1.9, z + 3) > 0.57) out.push([x, y + 0.008, z]);
      }
    }
    return out;
  }, []);
  const towns = useMemo(
    () => [
      ...settlement(-0.9, 1.4, 12, 0.3, 0.05, 2, (x, z) => landHeight(x, z) > 0.01),
      ...settlement(1.2, -0.6, 10, 0.26, 0.05, 6),
      ...settlement(-1.6, -1.8, 8, 0.24, 0.05, 9),
    ],
    [],
  );
  return (
    <group>
      <mesh geometry={geometry} receiveShadow>
        <TerrainMaterial attach="material-0" kind="grass" color="#d4d4d4" vertexColors />
        <TerrainMaterial attach="material-1" kind="soil" color="#7a6450" />
      </mesh>
      <mesh position={[0, -0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.998, 5.598]} />
        <FlowWaterMaterial color="#136781" opacity={0.65} speed={0.2} />
      </mesh>
      <PlantStand kind="broadleaf" positions={trees} scale={0.084} seed={11} />
      <Hedgerow points={hedges} />
      <Buildings items={towns} ground={landHeight} />
    </group>
  );
}

function AirTracers({
  displacement,
  velocity,
}: {
  displacement: [number, number];
  velocity: [number, number];
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const dummy = new THREE.Object3D(),
      direction = new THREE.Vector3(velocity[0], 0, -velocity[1]);
    if (direction.lengthSq() < 1e-10) direction.set(1, 0, 0);
    direction.normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
    for (let i = 0; i < 160; i++) {
      dummy.position.set(
        wrapParcel(((i % 16) / 16) * 5.4 + displacement[0] / 150000),
        0.24 + (i % 3) * 0.025,
        wrapParcel((Math.floor(i / 16) / 10) * 5.4 - displacement[1] / 150000),
      );
      dummy.quaternion.copy(q);
      dummy.scale.set(0.011, 0.06, 0.011);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [displacement, velocity]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 160]}>
      <capsuleGeometry args={[1, 1, 2, 6]} />
      <meshBasicMaterial color="#c1dad7" transparent opacity={0.6} />
    </instancedMesh>
  );
}
export default function Wind() {
  const tr = useT();
  const { params, t, setParam, setT } = useLabState("params", "t", "setParam", "setT");
  useLabTick(1 / 45);
  const coriolis = (params.coriolis ?? 1) > 0.5,
    friction = params.friction > 0.5,
    south = params.sh > 0.5,
    transient = params.transient > 0.5;
  const w = pressureWind(t * 86400, coriolis, friction, south, !transient),
    velocityScale = 0.07,
    forceScale = 1100,
    // Without Coriolis or friction the wind grows without limit; cap the drawn arrow.
    shown = Math.min(1, 40 / Math.max(w.speed, 1e-9)),
    across = (Math.atan2(w.v, Math.abs(w.u)) * 180) / Math.PI;
  const displacement = useMemo(
    () => airDisplacement(t * 86400, coriolis, friction, south, !transient),
    [t, coriolis, friction, south, transient],
  );
  // The wind label sits well past the wind arrow's tip, along its direction.
  const windTip = [w.u * velocityScale * shown, -w.v * velocityScale * shown],
    windLength = Math.hypot(windTip[0], windTip[1]) || 1,
    windLabel: [number, number, number] = [
      FORCE_X + windTip[0] + (windTip[0] / windLength) * 0.75,
      PLATE_Y + 0.14,
      windTip[1] + (windTip[1] / windLength) * 0.75,
    ];
  const forces = [
    {
      name: tr("Pressure gradient"),
      short: tr("Pressure"),
      vector: w.pressure,
      color: "#e4bd80",
      tone: "sandstone" as const,
      note: tr(
        "Air is pushed from high toward low pressure, at right angles to the isobars: 0.001 m/s² here, per kilogram of air.",
      ),
    },
    {
      name: tr("Coriolis"),
      short: tr("Coriolis"),
      vector: w.coriolis,
      color: "#88cbd8",
      tone: "glacier" as const,
      note: tr(
        "The Coriolis force acts at right angles to the wind. It points right in the Northern Hemisphere and left in the Southern Hemisphere. The faster the air moves, the stronger the force.",
      ),
    },
    {
      name: tr("Friction"),
      short: tr("Friction"),
      vector: w.drag,
      color: "#d39685",
      tone: "magma" as const,
      note: tr(
        "Near the ground, friction with the surface slows the wind and acts against its direction.",
      ),
    },
  ];
  return (
    <>
      <ScienceStudio
        slug="wind"
        camera={[1.5, 7, 5]}
        scale={tr(
          "North is up. The wind arrow has its own scale. The landscape shows where the wind blows",
        )}
        trueScale={tr(
          "A force arrow 1.1 units long represents 0.001 m/s². A wind arrow 0.7 units long represents 10 m/s",
        )}
      >
        <Landscape />
        <PressureField />
        <AirTracers displacement={displacement} velocity={[w.u, w.v]} />
        {[-2, -1, 0, 1, 2].map((z) => (
          <group key={z}>
            <Line
              points={Array.from({ length: 61 }, (_, i) => {
                const x = -2.95 + (i / 60) * 5.9;
                return [x, landHeight(x, z) + 0.012, z] as [number, number, number];
              })}
              color={z < 0 ? "#3f7fa8" : "#b8894c"}
              lineWidth={1.8}
            />
            <Tag
              pos={[2.75, landHeight(2.75, z) + 0.08, z]}
              text={tr("{z} hPa", { z: (1014 + z * ISOBAR_HPA).toFixed(1) })}
              note={tr(
                "Each isobar joins points of equal pressure. Here the lines are 150 km apart. Pressure changes by about {ISOBARHPA} hPa from one line to the next. We use an air density of 1.2 kg/m³ and an acceleration of 0.001 m/s².",
                { ISOBARHPA: ISOBAR_HPA.toFixed(1) },
              )}
              occlude={false}
            />
          </group>
        ))}
        <Tag
          pos={[-2.2, 0.1, -2.4]}
          text={tr("Lower pressure to the north")}
          short={tr("Low to the north")}
          priority={1}
          note={tr(
            "The fixed pressure gradient points north, across these parallel isobars. No fronts or curved pressure centers are included.",
          )}
          occlude={false}
        />
        <Tag
          pos={[-2.2, 0.1, 2.4]}
          text={tr("Higher pressure to the south")}
          short={tr("High to the south")}
          priority={1}
          note={tr(
            "The pressure-gradient force is 0.001 m/s² (force per kilogram of air). All force arrows show force per unit mass.",
          )}
          occlude={false}
        />
        <ForcePlate />
        <CloudVolume
          position={[FORCE_X, PLATE_Y + 0.07, 0]}
          scale={[0.17, 0.11, 0.17]}
          seed={4}
          opacity={0.9}
        />
        {forces.map((force) => {
          const tip: [number, number, number] = [
            FORCE_X + force.vector[0] * forceScale,
            PLATE_Y + 0.03,
            -force.vector[1] * forceScale,
          ];
          const length = Math.hypot(force.vector[0], force.vector[1]) * forceScale;
          return (
            <group key={force.name}>
              <Arrow from={[FORCE_X, PLATE_Y + 0.03, 0]} to={tip} color={force.color} width={4} />
              {length > 0.12 && (
                <Tag
                  pos={[
                    FORCE_X + (force.vector[0] * forceScale * (length + 0.4)) / length,
                    PLATE_Y + 0.08,
                    (-force.vector[1] * forceScale * (length + 0.4)) / length,
                  ]}
                  text={force.name}
                  short={force.short}
                  tone={force.tone}
                  priority={3}
                  note={force.note}
                  occlude={false}
                />
              )}
            </group>
          );
        })}
        {/* The wind: velocity, on its own scale, from the same parcel. */}
        <Arrow
          from={[FORCE_X, PLATE_Y + 0.06, 0]}
          to={[FORCE_X + w.u * velocityScale * shown, PLATE_Y + 0.06, -w.v * velocityScale * shown]}
          color="#f2f6f4"
          width={3.2}
        />
        {w.speed > 0.05 && (
          // Beyond the arrow's tip, so the label never covers the arrows it describes.
          <Tag
            pos={windLabel}
            text={tr("Wind {w} m/s", { w: w.speed.toFixed(1) })}
            short={`${w.speed.toFixed(0)} m/s`}
            priority={4}
            note={tr(
              "The white arrow shows wind speed and direction. A length of 0.7 units means 10 m/s. In steady flow, turn on Friction and watch the arrow tilt toward lower pressure.",
            )}
            occlude={false}
          />
        )}
        {!w.steady && (
          <Line
            points={Array.from({ length: 121 }, (_, i) => {
              const v = pressureWind((i / 120) * t * 86400, coriolis, friction, south, false);
              return [FORCE_X + v.u * velocityScale, PLATE_Y + 0.02, -v.v * velocityScale] as [
                number,
                number,
                number,
              ];
            })}
            color="#d8eee3"
            transparent
            opacity={0.6}
            lineWidth={1.4}
          />
        )}
      </ScienceStudio>
      <ScienceReadout>
        <div className="flex flex-wrap gap-2 mb-2">
          {WIND_STEPS.map(([label, c, f, moving, hours]) => (
            <StudyButton
              key={label}
              aria-pressed={
                c === Number(coriolis) &&
                f === Number(friction) &&
                moving === Number(transient) &&
                Math.abs(t - hours / 24) < 0.0001
              }
              onClick={() => {
                setT(hours / 24);
                setParam("coriolis", c);
                setParam("friction", f);
                setParam("transient", moving);
              }}
            >
              {tr(label)}
            </StudyButton>
          ))}
        </div>
        <p className="mb-1 text-glacier">
          {!coriolis && !friction
            ? t === 0
              ? tr("The air is still. Which way will the pressure force push it?")
              : tr("Pressure alone pushes the air across the isobars. Now add rotation.")
            : coriolis && !friction && transient
              ? tr(
                  "Compare the wind arrow with the pressure force. Switch hemispheres to reverse the deflection.",
                )
              : coriolis && friction && !transient
                ? tr("Drag slows the wind. It now crosses the isobars toward lower pressure.")
                : null}
        </p>
        {south
          ? tr("Southern hemisphere: wind {speed} m/s", { speed: w.speed.toFixed(1) })
          : tr("Northern hemisphere: wind {speed} m/s", { speed: w.speed.toFixed(1) })}{" "}
        {w.speed < 0.05
          ? tr("(air at rest)")
          : Math.abs(across) < 1
            ? tr("blowing from the {from} toward the {to}, along the isobars", {
                from: tr(toward(-w.u, -w.v)),
                to: tr(toward(w.u, w.v)),
              })
            : across > 0
              ? tr(
                  "blowing from the {from} toward the {to}, crossing the isobars at {angle}° toward lower pressure",
                  {
                    from: tr(toward(-w.u, -w.v)),
                    to: tr(toward(w.u, w.v)),
                    angle: Math.abs(across).toFixed(0),
                  },
                )
              : tr(
                  "blowing from the {from} toward the {to}, crossing the isobars at {angle}° toward higher pressure",
                  {
                    from: tr(toward(-w.u, -w.v)),
                    to: tr(toward(w.u, w.v)),
                    angle: Math.abs(across).toFixed(0),
                  },
                )}
        {". "}
        {w.steady
          ? tr("Steady force balance.")
          : tr("{hours} h after release from rest.", { hours: (t * 24).toFixed(1) })}{" "}
        <span className="text-sandstone">{tr("Gold: pressure gradient")}</span>
        {"\u2003"}
        <span className="text-glacier">{tr("Blue: Coriolis")}</span>
        {"\u2003"}
        <span className="text-magma">{tr("Coral: friction")}</span>
        {"\u2003"}
        {tr("White: wind velocity.")} <br />
        {w.steady ? "" : tr("The pale curve traces the wind since release.") + " "}
        {tr("Eastward {u}, northward {v} m/s.", { u: w.u.toFixed(2), v: w.v.toFixed(2) })}{" "}
        {w.steady ? tr("The pale streaks drift with the wind.") + " " : ""}
        {!coriolis && !friction
          ? tr(
              "Without Coriolis or friction, this constant gradient keeps accelerating the air (the arrow is capped at 40 m/s).",
            )
          : !friction && transient
            ? tr(
                "Without friction the wind keeps oscillating about the geostrophic wind and never settles.",
              )
            : tr(
                "Constant-Coriolis (f-plane) model with a fixed pressure gradient. Streaks leaving one edge reappear at the other (150 km per scene unit).",
              )}
      </ScienceReadout>
    </>
  );
}

/** A dark plate under the force diagram, so its pale arrows stand out in either theme. */
function ForcePlate() {
  return (
    <group position={[FORCE_X, PLATE_Y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh>
        <circleGeometry args={[PLATE_R, 64]} />
        <meshBasicMaterial color="#1c272e" transparent opacity={0.78} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0, 0.001]}>
        <ringGeometry args={[PLATE_R - 0.014, PLATE_R, 64]} />
        <meshBasicMaterial color="#8fa3ab" />
      </mesh>
    </group>
  );
}

/** Pressure shading: low (blue) to the north, high (warm) to the south, as on a chart. */
function PressureField() {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(6, 5.6, 1, 24),
      p = g.attributes.position,
      colors = new Float32Array(p.count * 3),
      low = new THREE.Color("#4f8fd0"),
      high = new THREE.Color("#e9a35e"),
      c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      // Plane local +y becomes world −z (north) after rotation.
      c.copy(high).lerp(low, (p.getY(i) + 2.8) / 5.6);
      colors.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
      <meshBasicMaterial vertexColors transparent opacity={0.55} depthWrite={false} />
    </mesh>
  );
}

const WIND_STEPS = [
  [msg("At rest"), 0, 0, 1, 0],
  [msg("Pressure only"), 0, 0, 1, 2],
  [msg("Add rotation"), 1, 0, 1, 2],
  [msg("Balance aloft"), 1, 0, 0, 2],
  [msg("Surface drag"), 1, 1, 0, 2],
] as const;
