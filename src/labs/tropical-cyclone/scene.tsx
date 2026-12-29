import { StudyButton } from "../shared/study-button";
import { useState } from "react";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "@/labs/tick";
import { tropicalVortex } from "@/lib/tropical-cyclone-science";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { EyeCloud } from "./eye-cloud";
import { CloudShield, RainCurtains } from "./cloud-shield";
import { OCEAN_DEPTH_UNITS, oceanTemperature } from "./field";
import { useT } from "@/lib/i18n";

type V3 = [number, number, number];
import { useMemo } from "react";
import { Color } from "three";
import { Line } from "@react-three/drei";
import { Billows, Current } from "../shared/weather-flow";
import { patch, range } from "../shared/relief-geometry";
import { Skin } from "../shared/relief";
import { landscapeNoise as noise } from "../shared/landscape-noise";
import { isotherm, towers } from "./spiral";
import { RainStreaks } from "../atmosphere-layers/weather-volumes";
import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import { Vector3 } from "three";
// Reorient only when crossing between plan view and section. Subsequent
// slice adjustments preserve the student's orbit and pan.
function StormView({ open }: { open: boolean }) {
  const { camera, controls, invalidate } = useThree();
  useLayoutEffect(() => {
    const orbit = controls as unknown as { target: Vector3; update: () => void } | null;
    if (!orbit) return;
    const d = camera.position.distanceTo(orbit.target);
    camera.position
      .set(0, open ? 4.4 : 19, 8.6)
      .setLength(d)
      .add(orbit.target);
    camera.lookAt(orbit.target);
    orbit.update();
    invalidate();
  }, [camera, controls, invalidate, open]);
  return null;
}
function Basin({ strength, wedge }: { strength: number; wedge: number }) {
  const water = useMemo(
    () =>
      patch(310, 130, (u, v, c) => {
        const r = v * 5.5,
          a = Math.PI / 2 + wedge + u * (Math.PI * 2 - 2 * wedge),
          x = r * Math.cos(a),
          z = r * Math.sin(a),
          n = noise(13 * x, 14 * z);
        c.set("#0b214e")
          .lerp(new Color("#17759a"), 0.19 + 0.35 * n + 0.24 * noise(3 * x, 3 * z))
          .multiplyScalar((0.48 + 0.36 * noise(54 * x, 58 * z)) * (r < 0.4 ? 0.7 : 1));
        return [x, 0.015 * n, z];
      }),
    [wedge],
  );
  const sections = useMemo(
    () =>
      [-1, 1].map((d) => {
        const a = Math.PI / 2 + wedge * d;
        const pos = (r: number, m: number): V3 => [
          r * Math.cos(a),
          (-OCEAN_DEPTH_UNITS * m) / 150,
          r * Math.sin(a),
        ];
        const section = patch(140, 48, (u, v, c) => {
          const temp = oceanTemperature(u * 5.5, v * 150, strength);
          c.set("#102956")
            .lerp(new Color("#26b9c0"), Math.max(0, Math.min(1, (temp - 16) / 9)))
            .lerp(new Color("#fa872b"), Math.max(0, (temp - 25) / 4));
          return pos(u * 5.5, v * 150);
        });
        const threshold = range(90).map((u) => pos(u * 5.5, isotherm(u * 5.5, strength)));
        return { section, threshold };
      }),
    [strength, wedge],
  );
  return (
    <>
      <Skin geometry={water} water />
      {wedge > 0 &&
        sections.map(({ section, threshold }, i) => (
          <group key={i}>
            <Skin geometry={section} water />
            <Line
              dashed
              dashSize={0.1}
              gapSize={0.05}
              points={threshold}
              color="white"
              lineWidth={2}
              renderOrder={5}
              depthTest={false}
              transparent
            />
          </group>
        ))}
    </>
  );
}
function Interior({ wedge }: { wedge: number }) {
  return (
    <>
      {[-1, 1].map((d) => {
        const a = Math.PI / 2 + d * wedge;
        const p = (r: number, y: number): V3 => [
          r * Math.cos(a) + d * Math.sin(a) * 0.26,
          y,
          r * Math.sin(a) - d * Math.cos(a) * 0.26,
        ];
        return (
          <group key={d}>
            <Current
              color="#ff761a"
              count={5}
              size={0.11}
              points={[
                p(4, 0.12),
                p(2, 0.1),
                p(0.94, 0.12),
                p(0.62, 0.31),
                p(0.61, 0.75),
                p(0.74, 1.37),
              ]}
            />
            <Current
              color="#1a89ff"
              count={4}
              size={0.105}
              points={[p(0.74, 1.37), p(1.39, 1.58), p(2.61, 1.5), p(4, 1.28)]}
            />
            {[2.55, 3.21, 3.84].map((r) => (
              <Current
                key={r}
                color="#ffcd72"
                count={1}
                size={0.071}
                points={range(34).map((u) => p(r + 0.06 * Math.sin(12 * u), 0.12 + u * 0.61))}
              />
            ))}
          </group>
        );
      })}
      <Current
        color="#caffff"
        points={[
          [0, 1.55, 0.13],
          [0, 0.86, 0.13],
          [0, 0.13, 0.13],
        ]}
        count={3}
        size={0.083}
      />
    </>
  );
}
export default function TropicalCyclone() {
  const tr = useT();
  const { params, t, trueScale, slice } = useLabState("params", "t", "trueScale", "slice");
  useLabTick(1 / 50);
  const [distance, setDistance] = useState(30);
  const strength = params.intensity ?? 0.7,
    maximum = 20 + 60 * strength,
    spin = params.sh > 0.5 ? 1 : -1,
    satellite = (params.satellite ?? 0) > 0.5,
    vertical = trueScale ? 0.2 : 1,
    turn = (spin * t * 7200) / 50000,
    center = tropicalVortex(0, maximum),
    open = slice > 0.02,
    wedge = open ? slice * Math.PI * 0.48 : 0;
  const puffs = useMemo(
    () => (satellite ? [] : towers(strength, spin, turn, wedge)),
    [satellite, strength, spin, turn, wedge],
  );
  const warmSea = oceanTemperature(4, 0, strength),
    coolSea = oceanTemperature(0.7, 0, strength);
  const reading = tropicalVortex(distance * 1000, maximum);
  const trace = Array.from(
    { length: 101 },
    (_, i) =>
      `${(25 + (i / 100) * 340).toFixed(3)},${(80 - (tropicalVortex((i / 100) * 150000, maximum).wind / 80) * 65).toFixed(3)}`,
  ).join(" ");
  return (
    <>
      <ScienceStudio
        slug="tropical-cyclone"
        lights={false}
        camera={[0, open ? 4.4 : 19, 8.6]}
        scale={
          satellite
            ? tr(
                "Cloud tops: NASA MODIS image of Hurricane Katrina, 28 August 2005 · 1 unit = 50 km · cloud height ×5 · ocean depth ×160",
              )
            : tr(
                "Idealized hurricane · 1 unit = 50 km · cloud height ×5 · ocean depth ×160 (top 150 m) · eye radius 15 km, strongest wind at 30 km",
              )
        }
        trueScale={tr(
          "Clouds at common scale: 15 km tops on a storm 550 km across. The ocean layer stays exaggerated so it remains visible",
        )}
      >
        <StormView open={open} />
        <hemisphereLight args={["#ecfaff", "#86a1be", 1.45]} />
        <directionalLight position={[-5, 7, 3]} intensity={2.27} />
        <mesh userData={{ fitProxy: true }} visible={false} position={[0, 0.55, 0]}>
          <boxGeometry args={[9.7, 2.3, open ? 5.9 : 9.6]} />
        </mesh>
        <group userData={{ noFit: true }}>
          <Basin wedge={wedge} strength={strength} />
          <group scale-y={vertical}>
            {satellite ? (
              <>
                <CloudShield slice={slice} spin={spin} t={t} maximum={maximum} vertical={1} />
                {!open && <RainCurtains vertical={1} maximum={maximum} />}
                <EyeCloud slice={slice} spin={spin} t={t} maximum={maximum} />
              </>
            ) : (
              <>
                <Billows puffs={puffs} />
                {range(19)
                  .slice(1)
                  .map((u, i) => {
                    const a = Math.PI / 2 + wedge + u * (Math.PI * 2 - 2 * wedge);
                    return (
                      <RainStreaks
                        key={i}
                        position={[0.82 * Math.cos(a), 0.65, 0.82 * Math.sin(a)]}
                        count={Math.round(24 + strength * 44)}
                        height={0.64}
                        depth={0.27}
                        width={0.26}
                      />
                    );
                  })}
              </>
            )}
            {open && <Interior wedge={wedge} />}
          </group>
          <mesh
            position={[(distance / 50) * Math.sin(wedge), 0.045, (distance / 50) * Math.cos(wedge)]}
            renderOrder={12}
          >
            <sphereGeometry args={[0.078]} />
            <meshBasicMaterial color="#ffb818" toneMapped={false} transparent depthTest={false} />
          </mesh>
        </group>
      </ScienceStudio>
      <ScienceReadout>
        <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
          {["0 km", "30 km", "75 km", "150 km"].map((n, i) => (
            <StudyButton
              key={n}
              aria-pressed={distance === [0, 30, 75, 150][i]}
              onClick={() => {
                setDistance([0, 30, 75, 150][i]);
              }}
            >
              {n}
            </StudyButton>
          ))}
          <strong>
            {reading.wind.toFixed(1)} m/s {(reading.pressure / 100).toFixed(1)} hPa
          </strong>
        </div>
        <svg
          viewBox="0 0 390 108"
          className="mx-auto h-24 w-full max-w-lg"
          role="img"
          aria-label={tr(
            "Idealized wind profile: peak at a radius of 30 kilometers, decreasing outward",
          )}
        >
          <line x1="25" x2="365" y1="80" y2="80" stroke="#8b9f9c" />
          <line
            x1={25 + (distance / 150) * 340}
            x2={25 + (distance / 150) * 340}
            y1={80 - (reading.wind / 80) * 65}
            y2={80}
            stroke="#ffdc85"
            strokeDasharray="3 3"
          />
          <circle
            cx={25 + (distance / 150) * 340}
            cy={80 - (reading.wind / 80) * 65}
            r={4}
            fill="#ffdc85"
          />
          <polyline points={trace} stroke="var(--color-sandstone)" fill="none" strokeWidth="2" />
          <text x="2" y="16" fill="var(--color-mist)" fontSize="12">
            {"80 m/s"}
          </text>
          <text x="25" y="102" fill="var(--color-mist)" fontSize="12">
            {"0 km"}
          </text>
          <text x="85" y="102" fill="var(--color-mist)" fontSize="12">
            {"30 km"}
          </text>
          <text x="325" y="102" fill="var(--color-mist)" fontSize="12">
            {"150 km"}
          </text>
        </svg>
        {tr(
          "Maximum tangential wind {wind} m/s · model center pressure {pressure} hPa · sea surface {warm} °C away from the core, {cool} °C under the eyewall.",
          {
            wind: maximum.toFixed(1),
            pressure: (center.pressure / 100).toFixed(0),
            warm: warmSea.toFixed(1),
            cool: coolSea.toFixed(1),
          },
        )}{" "}
        {spin < 0
          ? tr("Northern Hemisphere: counterclockwise viewed from above.")
          : tr("Southern Hemisphere: clockwise viewed from above.")}{" "}
        <br />
        {tr(
          "Use Cutaway to look inside. Orange arrows: warm, moist air flowing in and rising in the eyewall. Blue: outflow at the top. Pale: sinking air in the eye. Wavy lines: evaporation from the warm sea. The ocean colors show temperature; the dashed line is 26.5 °C. Clouds turn as in two hours of a steady, idealized vortex. The cloud structure is typical of a mature hurricane, not a particular storm; switch on Real cloud tops to compare with Hurricane Katrina. The model does not forecast intensity, rainfall, track or landfall.",
        )}
      </ScienceReadout>
    </>
  );
}
