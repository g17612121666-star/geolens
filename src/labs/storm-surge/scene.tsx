import { useState, useMemo } from "react";
import { Color } from "three";
import { Line } from "@react-three/drei";
import { useLabState } from "@/lib/store/lab-controls";
import { useT } from "@/lib/i18n";
import { ScienceStudio, ScienceReadout, Arrow } from "../shared/science-kit";
import { StudyButton } from "../shared/study-button";
import { TidalSurface } from "../shared/tidal-surface";
import { HabitatMesh } from "../shared/relief";
import { range, type XYZ } from "../shared/relief-geometry";
import { shoreMesh, ramp, inside } from "../shared/shores";
import { Buildings } from "../shared/hazard-parts";
import { settlement } from "../shared/hazard-utils";
import { CloudVolume, RainStreaks } from "../atmosphere-layers/weather-volumes";
import { shore, inland, bayGround, floodMap } from "./bay";
import { shelfSetup } from "@/lib/ocean-wave-science";

export default function Bay() {
  const tr = useT(),
    { params, setParam, trueScale } = useLabState("params", "setParam", "trueScale");
  const wind = params.wind ?? 30,
    pressure = params.pressure ?? 3000,
    depth = params.depth ?? 20;
  const [details, showDetails] = useState(false),
    levels = [5, 20, 50, 100];
  const result = shelfSetup(wind, depth, pressure),
    reference = shelfSetup(wind, 20, pressure);
  const level = result.coastalSetup,
    s = trueScale ? 1 / 20000 : 0.069;
  const { land, town, ground } = useMemo(() => {
    const ground = (x: number, z: number) => Math.max(-0.26, bayGround(x, z, depth) * s);
    const town = settlement(
      0,
      -1.18,
      72,
      2.42,
      0.125,
      22,
      (x, z) => inside(x, z) && Math.abs(x) < 2.08 && inland(x, z) > 0.26 && inland(x, z) < 0.85,
    );
    const land = shoreMesh(
      ground,
      (x, z, y, c) => {
        const d = inland(x, z);
        c.set("#e6d29b")
          .lerp(new Color("#87a456"), ramp((d - 0.08) / 0.18))
          .lerp(new Color("#785e42"), ramp((y - 0.48) / 0.52));
        if (
          d > 0.23 &&
          Math.abs(x) < 2.04 &&
          (Math.abs(Math.sin(x * 5.72)) < 0.15 || Math.abs(Math.sin(z * 7)) < 0.16)
        )
          c.set("#b0a78b");
      },
      (x, z) => (inland(x, z) > 0.18 && Math.abs(x) > 2.02 ? 0.88 : 0),
      226,
    );
    return { ground, town, land };
  }, [depth, s]);
  const wet = useMemo(() => floodMap(level, depth), [level, depth]);
  const water = useMemo(
    () => (x: number, z: number) => level * s * (0.82 + 0.18 * ramp(1 + inland(x, z) * 0.86)),
    [level, s],
  );
  const flood = { overtopped: town.some((b) => wet(b.x, b.z) && ground(b.x, b.z) < level * s) };
  const y = level * s;
  return (
    <>
      <ScienceStudio
        slug="storm-surge"
        camera={[-2.8, 5.6, 6.3]}
        scale={tr(
          "Storm bay · local shore enlarged · steady setup from a 100 km shelf · flooded areas are estimates",
        )}
        trueScale={tr("1 scene unit = 20 km · real sea-level rise is small beside shelf width")}
      >
        <HabitatMesh land={land} />
        <Buildings items={town} ground={ground} />
        <TidalSurface bed={ground} wet={wet} level={water} wind={wind / 45} />
        {wind > 0 &&
          [-1.16, 0, 1.16].map((x) => (
            <Arrow
              key={x}
              from={[x, 0.55, 1.98]}
              to={[x, 0.55, 1.88 - wind * 0.023]}
              color="#edae5a"
              width={2.4}
            />
          ))}
        {wind >= 15 && (
          <group position={[-2.36, 1.78, 1.13]}>
            {[0, 1, 2].map((i) => (
              <CloudVolume
                key={i}
                seed={2 + i * 7}
                position={[i * 0.58, 0.15 * Math.sin(i * 3.9), Math.cos(i * 4) * 0.14]}
                tint="#949dae"
                scale={[0.89, 0.53, 0.74]}
                opacity={0.55 + wind * 0.008}
                density={22}
              />
            ))}
            <group rotation-y={Math.PI / 2}>
              <RainStreaks
                position={[-0.35, -0.11, 0.5]}
                width={0.9}
                depth={1.96}
                count={260}
                height={1.16}
                wind={wind / 70}
              />
            </group>
          </group>
        )}
        <group position={[0.55, 0, shore(0.55)]}>
          {range(12).map((_, i) => (
            <mesh key={i} position-y={(i + 0.5) * Math.max(s, 0.04)}>
              <cylinderGeometry args={[0.022, 0.022, Math.max(s, 0.04), 12]} />
              <meshStandardMaterial color={i % 2 ? "#fffbea" : "#c52f1d"} />
            </mesh>
          ))}
          <mesh position-y={y} rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.07, 0.016, 8, 28]} />
            <meshBasicMaterial color="#ffbb27" />
          </mesh>
        </group>
        {details && (
          <>
            <Line
              points={[
                [-1.52, 0, 0.7],
                [1.63, 0, 0.7],
              ]}
              color="#ffdf81"
              dashed
              dashSize={0.064}
              gapSize={0.04}
              lineWidth={2}
            />
            <Line
              points={range(110).map((u): XYZ => {
                const x = -2.64 + u * 5.28;
                return [
                  x,
                  y + 0.023,
                  1.18 -
                    1.54 * Math.exp(-((x / 1.74) ** 2)) +
                    0.17 * Math.sin(4 * x) +
                    0.06 * Math.sin(9 * x),
                ];
              })}
              color="#f4c369"
              lineWidth={2}
            />
          </>
        )}
      </ScienceStudio>
      <ScienceReadout>
        <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
          {[0, 45].map((w) => (
            <StudyButton
              key={w}
              aria-pressed={wind === w && pressure === (w ? 8000 : 0) && depth === 5}
              onClick={() => {
                setParam("depth", 5);
                setParam("wind", w);
                setParam("pressure", w ? 8000 : 0);
              }}
            >
              {w ? tr("Storm · 5 m") : tr("Calm · 5 m")}
            </StudyButton>
          ))}
          <StudyButton aria-pressed={details} onClick={() => showDetails(!details)}>
            {tr("Section notes")}
          </StudyButton>
          {levels
            .map((d) => d + " m")
            .map((n, i) => (
              <StudyButton
                key={n}
                aria-pressed={depth === levels[i]}
                onClick={() => {
                  setParam("depth", levels[i]);
                }}
              >
                {n}
              </StudyButton>
            ))}
          <strong>
            {flood.overtopped
              ? tr("Coast flooded · dunes overtopped")
              : tr("Dunes hold back the sea")}
          </strong>
          {tr("At 20 m shelf depth the rise is {m} m.", { m: reference.coastalSetup.toFixed(2) })}
        </div>
        {tr(
          "Combined steady setup at the coast {setup} m · wind stress {stress} Pa · pressure drop {drop} Pa ({hpa} hPa), pressure-only rise {rise} m.",
          {
            setup: result.coastalSetup.toFixed(2),
            stress: result.stress.toFixed(2),
            drop: pressure,
            hpa: (pressure / 100).toFixed(0),
            rise: result.inverseBarometer.toFixed(2),
          },
        )}{" "}
        <br />
        {level > 0 && (
          <div aria-hidden className="my-1 h-2 overflow-hidden rounded-full bg-[#9fd8e6]">
            <div
              className="h-full bg-[#5fa6cf]"
              style={{ width: (100 * result.inverseBarometer) / level + "%" }}
            />
          </div>
        )}
        <span style={{ color: "#5fa6cf" }} aria-hidden="true">
          {"■"}
        </span>{" "}
        {tr("Rise from low pressure")}
        {" · "}
        <span style={{ color: "#9fd8e6" }} aria-hidden="true">
          {"■"}
        </span>{" "}
        {tr("Water piled up by the wind")}
        {". "}
        {tr(
          "Read the combined setup on the striped tide-gauge post at the coast. Flooding shown inland is a bathtub estimate; tides, waves and flood duration are left out, so this is not a flood forecast.",
        )}
      </ScienceReadout>
    </>
  );
}
