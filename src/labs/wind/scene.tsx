import { StudyButton } from "../shared/study-button";
import { useLabState } from "@/lib/store/lab-controls";
import { pressureWind } from "@/lib/energy-wind-science";
import { useLabTick } from "@/labs/tick";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import * as THREE from "three";
import { airDisplacement, wrapParcel } from "./advection";
import { msg, useT, useLang } from "@/lib/i18n";

/** Isobar spacing implied by 0.001 m/s² over 150 km at 1.2 kg/m³, in hPa. */
const ISOBAR_HPA = (1.2 * 0.001 * 150000) / 100;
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
import { useMemo, useState, useLayoutEffect, useRef, useEffect } from "react";
import { Line } from "@react-three/drei";
import { landscapeRandom as rand } from "../shared/landscape-noise";
import { range, type XYZ } from "../shared/relief-geometry";
function Dial() {
  const map = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 2048;
    const c = canvas.getContext("2d")!;
    c.translate(1024, 1024);
    c.scale(300, 300);
    const ocean = c.createLinearGradient(0, -3, 0, 3);
    ocean.addColorStop(0, "#126379");
    ocean.addColorStop(0.56, "#112d46");
    ocean.addColorStop(1, "#203757");
    c.fillStyle = ocean;
    c.fillRect(-4, -4, 8, 8);
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (let i = 0; i < 180; i++) {
      c.fillStyle = i % 15 ? "#89a8b2" : "#ffc77b";
      c.fillRect(-0.009, -3.36, 0.018, i % 15 ? (i % 5 ? 0.055 : 0.105) : 0.17);
      c.rotate(Math.PI / 90);
    }
    for (let i = 1; i <= 4; i++) {
      c.strokeStyle = "#a2e0f44a";
      c.lineWidth = 0.008;
      c.setLineDash([0.03, 0.04]);
      c.beginPath();
      c.arc(0, 0, i * 0.7, 0, 2 * Math.PI);
      c.stroke();
    }
    c.setLineDash([]);
    for (let z = -2; z <= 2; z++) {
      const w = Math.sqrt(9 - z * z);
      c.fillStyle = "#b0eaf598";
      c.fillRect(-w + 0.68, z - 0.007, 2 * w - 0.68, 0.014);
      c.fillStyle = "#c4efff";
      c.font = "500 .139px sans-serif";
      c.fillText((1014 + ISOBAR_HPA * z).toFixed(1), -w + 0.38, z);
    }
    c.font = "bold .21px sans-serif";
    for (let i = 0; i < 4; i++) {
      c.fillStyle = i ? "#d7ebe8" : "#ffcc87";
      c.fillText(
        "NESW"[i],
        3.04 * Math.sin((i * Math.PI) / 2),
        -3.04 * Math.cos((i * Math.PI) / 2),
      );
    }
    const m = new THREE.CanvasTexture(canvas);
    m.colorSpace = THREE.SRGBColorSpace;
    return m;
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <group>
      <mesh position-y={-0.11}>
        <cylinderGeometry args={[3.44, 3.4, 0.2, 160]} />
        <meshStandardMaterial color="#405a64" metalness={0.45} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2}>
        <circleGeometry args={[2048 / 600, 180]} />
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>
      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[3.417, 0.031, 12, 180]} />
        <meshStandardMaterial color="#dfb87c" />
      </mesh>
    </group>
  );
}
function Vector({
  east,
  north,
  color,
  y,
}: {
  east: number;
  north: number;
  color: string;
  y: number;
}) {
  const len = Math.hypot(east, north),
    h = Math.min(0.24, len * 0.45);
  if (len < 0.01) return null;
  return (
    <group rotation-y={Math.atan2(east, -north)} position-y={y}>
      <group rotation-x={Math.PI / 2}>
        <mesh position-y={(len - h) / 2}>
          <cylinderGeometry args={[0.036, 0.036, len - h, 16]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
        <mesh position-y={len - h / 2}>
          <coneGeometry args={[0.102, h, 24]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}
function Parcels({ d, u, v }: { d: number[]; u: number; v: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current!,
      m = new THREE.Object3D();
    m.rotation.y = Math.atan2(u, -v);
    for (let i = 0; i < 252; i++) {
      const x = wrapParcel(rand(i) * 6 + d[0] / 150000, 3),
        z = wrapParcel(rand(i + 753) * 6 - d[1] / 150000, 3);
      m.position.set(x, 0.04, z);
      m.scale
        .set(0.012, 0.012, 0.014 + Math.min(0.131, Math.hypot(u, v) * 0.005))
        .multiplyScalar(THREE.MathUtils.smoothstep(2.94 - Math.hypot(x, z), 0, 0.3));
      m.updateMatrix();
      mesh.setMatrixAt(i, m.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [d, u, v]);
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, 252]}
      userData={{ noFit: true }}
      frustumCulled={false}
    >
      <sphereGeometry args={[1, 6, 4]} />
      <meshBasicMaterial transparent opacity={0.53} color="#c1f3ff" />
    </instancedMesh>
  );
}
export default function Wind() {
  const tr = useT(),
    es = useLang() === "es";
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
  const [forces, show] = useState(true);
  const trace = range(121).map((a): XYZ => {
    const p = pressureWind(a * t * 86400, coriolis, friction, south, false),
      k = velocityScale * Math.min(1, 40 / Math.max(0.01, p.speed));
    return [p.u * k, 0.08, -p.v * k];
  });
  return (
    <>
      <ScienceStudio
        slug="wind"
        camera={[0, 9, 2.7]}
        scale={tr("North is up. The wind arrow has its own scale. Isobars are labelled in hPa")}
        trueScale={tr(
          "A force arrow 1.1 units long represents 0.001 m/s². A wind arrow 0.7 units long represents 10 m/s",
        )}
      >
        <Dial />
        <Parcels d={displacement} u={w.u} v={w.v} />
        {!w.steady && t > 0 && <Line points={trace} color="#dfecd9" lineWidth={2} />}
        {forces &&
          [w.pressure, w.coriolis, w.drag].map(([u, v], i) => (
            <Vector
              key={i}
              y={0.11 + 0.026 * i}
              east={u * forceScale}
              north={v * forceScale}
              color={["#ffbe3c", "#52c5ff", "#ff6950"][i]}
            />
          ))}
        <Vector
          y={0.2}
          east={w.u * shown * velocityScale}
          north={w.v * shown * velocityScale}
          color="#ffffff"
        />
        <mesh position-y={0.2}>
          <sphereGeometry args={[0.083]} />
          <meshBasicMaterial color="white" />
        </mesh>
      </ScienceStudio>
      <ScienceReadout>
        <div className="flex flex-wrap gap-2 mb-2">
          <StudyButton aria-pressed={forces} onClick={() => show(!forces)}>
            {es ? "Fuerzas" : "Forces"}
          </StudyButton>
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
          ? tr("Southern hemisphere: wind {speed} m/s", {
              speed: w.speed.toFixed(1),
            })
          : tr("Northern hemisphere: wind {speed} m/s", {
              speed: w.speed.toFixed(1),
            })}{" "}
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
          : tr("{hours} h after release from rest.", {
              hours: (t * 24).toFixed(1),
            })}{" "}
        <span className="text-sandstone">{tr("Gold: pressure gradient")}</span>
        {"\u2003"}
        <span className="text-glacier">{tr("Blue: Coriolis")}</span>
        {"\u2003"}
        <span className="text-magma">{tr("Coral: friction")}</span>
        {"\u2003"}
        {tr("White: wind velocity.")} <br />
        {w.steady ? "" : tr("The pale curve traces the wind since release.") + " "}
        {tr("Eastward {u}, northward {v} m/s.", {
          u: w.u.toFixed(2),
          v: w.v.toFixed(2),
        })}{" "}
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

const WIND_STEPS = [
  [msg("At rest"), 0, 0, 1, 0],
  [msg("Pressure only"), 0, 0, 1, 2],
  [msg("Add rotation"), 1, 0, 1, 2],
  [msg("Balance aloft"), 1, 0, 0, 2],
  [msg("Surface drag"), 1, 1, 0, 2],
] as const;
