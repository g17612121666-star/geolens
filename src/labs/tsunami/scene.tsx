import { Inlet } from "./shore";
import { useMemo, useState } from "react";
import { Color } from "three";
import { Line } from "@react-three/drei";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "../tick";
import { ScienceStudio, ScienceReadout, Arrow } from "../shared/science-kit";
import { StudyButton } from "../shared/study-button";
import { range, type XYZ } from "../shared/relief-geometry";
import { HabitatMesh } from "../shared/relief";
import { shoreMesh, inside, ramp } from "../shared/shores";
import { TidalSurface } from "../shared/tidal-surface";
import { Buildings } from "../shared/hazard-parts";
import { settlement } from "../shared/hazard-utils";
import { tsunamiStage } from "@/lib/ocean-wave-science";
import { useT } from "@/lib/i18n";
import { coastHeight, coastDistance, arcLevel, origin, transect as TRANSECT } from "./arc";
const gauges = [65, 230];
function Peninsula({ physical }: { physical: boolean }) {
  const { land, town, ground } = useMemo(() => {
    const ground = (x: number, z: number) => coastHeight(x, z) * (physical ? 0.008 : 1);
    const town = settlement(
      2.9,
      0,
      38,
      0.79,
      0.087,
      1,
      (x, z) => inside(x, z) && coastDistance(x, z) > 0.19 && Math.abs(z) < 0.75,
    );
    const land = shoreMesh(
      ground,
      (x, z, y, c) => {
        const h = coastHeight(x, z);
        c.set("#f4dc9d")
          .lerp(new Color("#88a156"), ramp(h / 0.15))
          .lerp(new Color("#655e54"), ramp((h - 0.4) / 0.55));
      },
      (x, z) => (coastDistance(x, z) > 0.17 && (Math.abs(z) > 0.7 || x > 3.26) ? 0.92 : 0),
    );
    return { land, town, ground };
  }, [physical]);
  return (
    <>
      <HabitatMesh land={land} />
      <Buildings items={town} ground={ground} />
    </>
  );
}
export default function Tsunami() {
  const tr = useT(),
    { t, trueScale, setT } = useLabState("t", "trueScale", "setT");
  const [details, showDetails] = useState(false);
  const [offshoreTime, saveTime] = useState<number | null>(null);
  useLabTick(1 / 55);
  const source = t < 0.15,
    uplift = Math.min(1, t / 0.15),
    seconds = Math.max(0, (t - 0.15) / 0.85) * (TRANSECT.totalTravel + 1200),
    departed = seconds > TRANSECT.totalTravel + 0.000001;
  const elevation = (p: (typeof TRANSECT.points)[number]) =>
    tsunamiStage(p, t, TRANSECT.totalTravel);
  const profile = TRANSECT.points.map((p) => ({
      x: 30 + (p.x / TRANSECT.length) * 540,
      y: 55 - elevation(p) * 25,
    })),
    trace = profile.map((p) => p.x.toFixed(3) + "," + p.y.toFixed(3)).join(" ");
  const crest = TRANSECT.points.reduce((a, b) =>
    Math.abs(a.travel - seconds) < Math.abs(b.travel - seconds) ? a : b,
  );
  const level = useMemo(() => arcLevel(t, trueScale), [t, trueScale]);
  const bottom = useMemo(
    () => (x: number, z: number) => coastHeight(x, z) * (trueScale ? 0.008 : 1),
    [trueScale],
  );
  const radius = crest.x / 100000;
  if (offshoreTime !== null)
    return (
      <Inlet
        back={() => {
          setT(offshoreTime);
          saveTime(null);
        }}
      />
    );
  return (
    <>
      <ScienceStudio
        slug="tsunami"
        camera={[-2.8, 6.9, 6.1]}
        scale={tr(
          "Radial wave · 500 km along the buoy line · height exaggerated · offshore model only",
        )}
        trueScale={tr("Wave height at map scale · land and buoys schematic")}
      >
        <Peninsula physical={trueScale} />
        <TidalSurface bed={bottom} level={level} wave />
        {gauges.map((j, i) => {
          const x = origin + j / 50;
          return (
            <group key={j} position={[x, level(x, 0), 0]}>
              <mesh>
                <cylinderGeometry args={[0.069, 0.092, 0.092, 20]} />
                <meshStandardMaterial color={i ? "#fa6219" : "#ffcd14"} />
              </mesh>
              <mesh position-y={0.12}>
                <cylinderGeometry args={[0.009, 0.009, 0.19, 8]} />
                <meshStandardMaterial color="#37403e" />
              </mesh>
              <mesh position-y={0.22}>
                <sphereGeometry args={[0.041, 12, 8]} />
                <meshBasicMaterial color={i ? "#ff6213" : "#ffc614"} />
              </mesh>
            </group>
          );
        })}
        {source ? (
          <Arrow
            from={[origin, 0.015, 0]}
            to={[origin, 0.35 + uplift * 0.55, 0]}
            color="#f5b437"
            width={3}
          />
        ) : (
          !departed &&
          radius > 0.04 && (
            <Line
              points={range(83).map((u): XYZ => {
                const a = (u - 0.5) * 2 * Math.min(1.34, 1.82 / radius),
                  x = origin + radius * Math.cos(a),
                  z = radius * Math.sin(a);
                return [x, level(x, z) + 0.014, z];
              })}
              color="#fff5c3"
              lineWidth={2}
            />
          )
        )}
        {details && (
          <Line
            points={range(151).map((u): XYZ => {
              const x = origin + 5 * u;
              return [x, level(x, 0) + 0.015, 0];
            })}
            dashed
            dashSize={0.066}
            gapSize={0.04}
            color="#ffc444"
            lineWidth={2}
          />
        )}
      </ScienceStudio>
      <ScienceReadout>
        <div className="flex flex-wrap gap-1 mb-1">
          <StudyButton
            onClick={() => {
              saveTime(t);
              setT(0);
            }}
          >
            {tr("Shore sequence")}
          </StudyButton>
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
                cy={profile[j].y.toFixed(3)}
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
