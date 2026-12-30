import { Swell } from "../shared/swell";
import { memo, useMemo } from "react";
import { Line } from "@react-three/drei";
import { Color } from "three";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "../tick";
import { classroomDensity } from "@/lib/ocean-circulation-science";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { StudyButton } from "../shared/study-button";
import { useLang, useT } from "@/lib/i18n";
import { patch, range, type XYZ } from "../shared/relief-geometry";
import { Skin } from "../shared/relief";
import { Current } from "../shared/weather-flow";
import { Margin } from "../shared/ocean-margin";
import { landscapeNoise as n, landscapeRandom as r } from "../shared/landscape-noise";
import { cast, bed } from "./circuit";
import {
  densityParcelHeight,
  isothermDepth,
  temperatureColour,
  waterTemperature,
} from "./transport";

// Wrap the 6000 km measured section around an arc, preserving distance along it.
function arc(x: number, y: number, offset = 0): XYZ {
  const a = 0.39 * x,
    radius = 1.5 / 0.39;
  return [
    (radius + offset) * Math.sin(a),
    y,
    (radius + offset) * Math.cos(a) - radius * Math.cos(0.78),
  ];
}
const span = arc(2, 0)[0];
const Ocean = memo(function Ocean({ real, lines }: { real: boolean; lines: boolean }) {
  const data = useMemo(() => {
    const face = patch(248, 88, (u, v, c) => {
      const x = 4 * u - 2,
        d = bed(x) * v;
      temperatureColour(waterTemperature(x, d), c).multiplyScalar(0.95 + 0.14 * n(39 * x, d / 173));
      return arc(x, -d / 2000);
    });
    const floor = patch(248, 16, (u, v, c) => {
      const x = 4 * u - 2,
        d = bed(x) * (1 - v) + 4000 * v;
      c.set("#716355").multiplyScalar(
        0.48 + 0.35 * n(30 * x, d * 0.04) + 0.21 * Math.cos(d / 33 + x),
      );
      return arc(x, -d / 2000);
    });
    const top = patch(198, 64, (u, v, c) => {
      const x = 4 * u - 2,
        w = n(46 * x, 65 * v);
      c.set("#047f94")
        .lerp(new Color("#103455"), u)
        .lerp(new Color("#90edfe"), w ** 5 * 0.055);
      const [front, , z] = arc(x, 0);
      return [
        front * (1 - v) + ((span * x) / 2) * v,
        0.009 * w * Math.sin(v * Math.PI),
        z * (1 - v) - 2 * v,
      ];
    });
    const back = patch(90, 20, (u, v, c) => {
      c.set("#144069");
      return [span * (2 * u - 1), -2 * v, -2];
    });
    const path = range(181).map((t): XYZ => {
      const p = cast(t);
      return arc(p.x, -p.depth / 2000, 0.036);
    });
    const contours = [5, 10, 18].map((temp) =>
      range(251).flatMap((u): XYZ[] => {
        const x = 4 * u - 2,
          d = isothermDepth(x, temp);
        return d === null ? [] : [arc(x, -d / 2000, 0.013)];
      }),
    );
    const lanes = [-0.4, -1.08].map((z, i) =>
      range(80).map((u): XYZ => [4.4 * u - 2.28, 0.036, z + 0.18 * Math.sin(u * 9 + i)]),
    );
    return { face, floor, top, back, path, contours, lanes };
  }, []);
  return (
    <>
      <Margin edge={span} side={-1} base={-2} />
      <Margin edge={span} side={1} ice base={-2} />
      <Swell geometry={data.top} />
      <Skin geometry={data.back} />
      {!real &&
        data.lanes.map((points, i) => (
          <Current
            key={i}
            points={points}
            color="#ffe5a1"
            count={6}
            pace={2}
            size={0.047}
            opacity={0.43}
          />
        ))}
      <Skin geometry={data.floor} />
      <Skin geometry={data.face} water />
      {range(28).map((_, i) => (
        <mesh
          key={i}
          position={[1.57 + 1.02 * r(53 + i), 0.008, -0.12 - 1.72 * r(i + 1)]}
          rotation={[0, i, 0]}
          scale={[
            0.044 + r(i + 21) * 0.148,
            0.018 + 0.068 * r(i + 89) ** 3,
            0.04 + r(i + 25) * 0.11,
          ]}
        >
          <cylinderGeometry args={[0.87, 1.09, 1.6, 5 + (i % 4)]} />
          <meshStandardMaterial color="#dbf6ff" flatShading />
        </mesh>
      ))}
      {!real &&
        lines &&
        data.contours.map((p, i) => (
          <Line
            key={i}
            points={p}
            color="#fff9dc"
            dashed
            dashSize={0.055}
            gapSize={0.048}
            lineWidth={1.25}
          />
        ))}
      {!real && <Current points={data.path} color="#bbffff" count={14} pace={1} size={0.054} />}
    </>
  );
});
function Column({ x, level, color }: { x: number; level: number; color: string }) {
  return (
    <group position={[x, 0, 0]}>
      <mesh>
        <cylinderGeometry args={[0.54, 0.54, 2, 56]} />
        <meshPhysicalMaterial transparent opacity={0.24} color="#24a6cd" depthWrite={false} />
      </mesh>
      {[-1.04, 1].map((h) => (
        <mesh key={h} position={[0, h, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.542, 0.025, 8, 56]} />
          <meshStandardMaterial color="#346979" />
        </mesh>
      ))}
      <mesh position={[0, -1.09, 0]}>
        <cylinderGeometry args={[0.61, 0.7, 0.13, 48]} />
        <meshStandardMaterial color="#26485e" />
      </mesh>
      {[-1, 1].map((k) => (
        <Line
          key={k}
          points={[
            [k * 0.54, -1, 0],
            [k * 0.54, 1, 0],
          ]}
          color="#467d91"
          lineWidth={2}
        />
      ))}
      <Line
        points={[
          [0.4, -1, 0.405],
          [0.4, 1, 0.405],
        ]}
        color="#165979"
      />
      {range(11).map((u, i) => (
        <mesh key={i} position={[0.36, u * 2 - 1, 0.41]}>
          <boxGeometry args={[i % 5 ? 0.08 : 0.18, 0.014, 0.015]} />
          <meshBasicMaterial color="#175770" />
        </mesh>
      ))}
      <mesh position={[0, level, 0]}>
        <sphereGeometry args={[0.159, 32, 24]} />
        <meshPhysicalMaterial color={color} roughness={0.23} clearcoat={1} />
      </mesh>
      {Math.abs(level) > 0.025 && (
        <Line
          points={[
            [0, 0, 0],
            [0, level, 0],
          ]}
          dashed
          color={color}
          dashSize={0.04}
          gapSize={0.03}
          lineWidth={3}
        />
      )}
    </group>
  );
}
export default function Thermohaline() {
  const tr = useT(),
    es = useLang() === "es";
  const { params, t, trueScale, setT, setParam, play } = useLabState(
    "params",
    "t",
    "trueScale",
    "setT",
    "setParam",
    "play",
  );
  useLabTick(1 / 45);
  const temperature = params.temperature ?? 4,
    salinity = params.salinity ?? 35,
    view = params.view ?? 0;
  const difference = classroomDensity(temperature, salinity) - classroomDensity(10, 35);
  const stations = [0.25, 0.5, 0.75, 0],
    { x, depth: depthM } = cast(t),
    lines = params.contours !== 0;
  return (
    <>
      <ScienceStudio
        slug="thermohaline"
        fitKey={String(view)}
        camera={view ? [0.35, 1, 6] : [-1.3, 4, 8]}
        scale={
          view
            ? tr("Density experiment · one meter tank · parcel marker enlarged")
            : tr(
                "Overturning section · depth ×500 · temperatures schematic · routes and tracers illustrative",
              )
        }
        trueScale={
          view
            ? tr("Tank shown as in Teaching scale · parcel marker enlarged")
            : tr("6000 km section, 4 km deep · no vertical exaggeration")
        }
      >
        {view ? (
          <>
            <Column x={-0.82} level={0} color="#1a8399" />
            <Column x={0.82} level={densityParcelHeight(t, difference) + 1} color="#ff681d" />
          </>
        ) : (
          <group scale={[1, trueScale ? 0.002 : 1, 1]}>
            <Ocean real={trueScale} lines={lines} />
            <mesh position={arc(x, -depthM / 2000, 0.077)}>
              <sphereGeometry args={[0.075, 20, 16]} />
              <meshBasicMaterial color="#ffcb40" />
            </mesh>
          </group>
        )}
      </ScienceStudio>
      <ScienceReadout>
        <div className="mb-1 flex flex-wrap justify-center gap-2">
          <StudyButton
            aria-pressed={!!view}
            onClick={() => {
              setParam("view", +!view);
              setT(0);
            }}
          >
            {es ? "Dos columnas" : "Twin columns"}
          </StudyButton>
          {!view ? (
            <StudyButton
              aria-pressed={lines}
              disabled={trueScale}
              onClick={() => setParam("contours", +!lines)}
            >
              {es ? "Isotermas" : "Isotherms"}
            </StudyButton>
          ) : (
            <>
              {[
                [4, 35],
                [10, 35],
                [17, 34],
              ].map(([temp, s]) => (
                <StudyButton
                  key={temp}
                  aria-pressed={temperature === temp && salinity === s}
                  onClick={() => {
                    setParam("temperature", temp);
                    setParam("salinity", s);
                    setT(0);
                    play();
                  }}
                >
                  {temp} °C · {s} g/kg
                </StudyButton>
              ))}
              {es
                ? "Izquierda: referencia a 10 °C y 35 g/kg. Derecha: muestra."
                : "Left reference at 10 °C and 35 g/kg. Right sample."}
            </>
          )}
        </div>
        {view === 0 && (
          <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
            {[tr("Upper flow"), tr("Sinking water"), tr("Deep return"), tr("Rising water")].map(
              (n, i) => (
                <StudyButton
                  key={n}
                  aria-pressed={Math.abs((t % 1) - stations[i]) < 1e-6}
                  onClick={() => {
                    setT(stations[i]);
                  }}
                >
                  {n}
                </StudyButton>
              ),
            )}
            <strong>
              {depthM.toFixed(0)} m {waterTemperature(x, depthM).toFixed(1)} °C
            </strong>
          </div>
        )}
        {view === 0
          ? tr(
              es
                ? "El agua superficial cálida se desplaza hacia el hielo, se hunde y regresa en profundidad. La esfera dorada sigue el recorrido."
                : "Warm surface water flows toward the ice. Follow the gold tracer as it sinks, returns at depth and rises again.",
            )
          : `${tr(
              "{temperature} °C · Absolute Salinity {salinity} g/kg · density difference {difference} kg/m³.",
              {
                temperature,
                salinity: salinity.toFixed(1),
                difference: `${difference >= 0 ? "+" : ""}${difference.toFixed(2)}`,
              },
            )} ${
              Math.abs(difference) < 0.005
                ? tr("The parcel is neutral.")
                : difference > 0
                  ? tr("The denser parcel tends to sink.")
                  : tr("The lighter parcel rises toward the surface.")
            }`}{" "}
        <br />
        {view === 0 ? (
          tr(
            "Overturning also needs winds and mixing. The parcel experiment does not calculate AMOC strength or a shutdown threshold.",
          )
        ) : (
          <>
            <span className="formula">{"ρ = 1027 [1 − 0.0002(T − 10) + 0.00076(SA − 35)]"}</span>
            {". "}
            {tr("Play shows the direction of movement, not its speed.")}
          </>
        )}
      </ScienceReadout>
    </>
  );
}
