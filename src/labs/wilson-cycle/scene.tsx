import { Current } from "../shared/weather-flow";
import { useLabTick } from "../tick";
import { useEffect, useMemo } from "react";
import { Color } from "three";
import { Line } from "@react-three/drei";
import { useLabState } from "@/lib/store/lab-controls";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { StudyButton } from "../shared/study-button";
import { STAGES, GAPS, KM, ARC, BELT, elevationKm } from "./section";
import { FRONT, reading, sectionX, reliefKm, plateDepth } from "./transect";
import { patch, range, type XYZ } from "../shared/relief-geometry";
import { Skin } from "../shared/relief";
import { landscapeNoise as n } from "../shared/landscape-noise";
import { gauss, ramp } from "../shared/shores";
import { useLang, useT } from "@/lib/i18n";
const base = -1.43;
function Landscape({ stage, relief, water }: { stage: number; relief: number; water: boolean }) {
  const { panels, ocean } = useMemo(() => {
    const gap = GAPS[stage],
      active = stage === 3 || stage === 4;
    const height = (x: number, z: number) => reliefKm(stage, x, z) * relief * KM;
    const extent = (z: number) => 3 - 0.62 * ramp((-z - 0.72) / 0.66);
    const panels = [
      patch(284, 126, (u, v, c) => {
        const z = FRONT * (2 * v - 1),
          x = (2 * u - 1) * extent(z),
          h = height(x, z),
          km = h / (relief * KM);
        const f = n(6 * x, 6 * z),
          g = n(28 * x, z * 30);
        if (h < 0) {
          c.set("#062e53")
            .lerp(new Color("#2497a1"), ramp((km + 6) / 5))
            .lerp(new Color("#96ede2"), ramp((km + 0.52) / 0.5));
          if (stage === 2) c.lerp(new Color("#f4b585"), gauss(sectionX(x, z) / 0.055) * 0.83);
        } else {
          c.set("#d7b973")
            .lerp(new Color("#346538"), ramp((km + 0.18) * 1.43) * (0.53 + 0.42 * f))
            .lerp(new Color("#7e6153"), ramp((km - 1.21) / 1.65))
            .lerp(new Color("#f5f6f2"), ramp((km + f + g - 4.1) / 1.34));
          if (stage === 5 && Math.abs(sectionX(x, z) - BELT) < 0.047) c.set("#474949");
        }
        c.multiplyScalar(0.76 + 0.4 * g + 0.12 * f);
        return [x, h, z];
      }),
    ];
    for (let side = 0; side < 4; side++)
      panels.push(
        patch(side < 2 ? 280 : 66, 128, (u, v, c) => {
          const z = side < 2 ? (side === 0 ? FRONT : -FRONT) : (2 * u - 1) * FRONT;
          const x = (side < 2 ? 2 * u - 1 : side === 2 ? -1 : 1) * extent(z),
            q = sectionX(x, z),
            h = height(x, z),
            y = base + (h - base) * v,
            d = h - y;
          const f = n(11 * x, 15 * y + z);
          const delta = Math.abs(q) - gap;
          const continent = stage === 5 ? 1 : ramp((delta + 0.14) / 0.29);
          const thick =
            stage === 5
              ? 0.7 + 0.55 * gauss((q - BELT) / 0.77)
              : stage === 0
                ? 0.34 + 0.36 * continent
                : 0.14 + 0.56 * continent;
          c.set("#523038").lerp(new Color("#cd582a"), ramp((-y - 0.67) / 0.86));
          if (d < thick)
            c.set(continent > 0.52 ? (d < thick * 0.46 ? "#c49259" : "#945e47") : "#1d485d");
          if (stage < 3) {
            const axis = stage === 0 ? 0.32 : 0.136;
            c.lerp(new Color("#ffac36"), gauss(q / (axis + 0.32 * d * d)) * ramp((d - 0.032) * 10));
          } else if (active && q >= gap) {
            const slab = plateDepth(stage, q, relief) - y;
            if (slab > 0 && slab < 0.14) c.set(slab < 0.022 ? "#89c0c4" : "#16394b");
            if (slab <= 0 && d > 0.013)
              c.lerp(
                new Color("#f79129"),
                gauss((q - gap - ARC + 0.08 * Math.sin(y * 8)) / (0.044 + 0.126 * d)),
              );
          } else if (stage === 5 && Math.abs(q - BELT + 0.11 * Math.sin(5 * y)) < 0.052 && d < 0.97)
            c.set("#324c4e");
          if (d < 0.12 && continent > 0.55)
            c.multiplyScalar(0.84 + 0.17 * Math.sin(142 * d + 2 * f));
          c.multiplyScalar(
            0.79 + 0.19 * f + 0.14 * n(70 * x + z, 74 * y) + 0.065 * Math.sin(y * 83 + 3 * f),
          );
          return [x, y, z];
        }),
      );
    const ocean =
      stage === 5
        ? []
        : [
            patch(185, 85, (u, v, c) => {
              const z = (2 * v - 1) * FRONT,
                x = -gap - 0.03 + u * (2 * gap + (active ? 0.47 : 0.09));
              const bend = sectionX(x, z) - x;
              c.set("#539fab").multiplyScalar(0.65 + 0.65 * n(x * 46, z * 61));
              return [x - bend, stage === 0 ? -0.15 * KM * relief : 0, z];
            }),
            patch(194, 8, (u, v, c) => {
              const x = -gap + u * (2 * gap + (active ? 0.42 : 0)),
                y = stage === 0 ? -0.15 * KM * relief : 0;
              c.set("#064075").lerp(new Color("#259dba"), v);
              return [x, Math.min(height(x, FRONT), y) * (1 - v) + v * y, FRONT + 0.002];
            }),
          ];
    return { panels, ocean };
  }, [stage, relief]);
  useEffect(() => () => ocean.forEach((g) => g.dispose()), [ocean]);
  return (
    <>
      {panels.map((g, i) => (
        <Skin key={i} geometry={g} water={i > 0} />
      ))}
      {water &&
        ocean.map((g, i) => (
          <mesh key={i} geometry={g}>
            <meshBasicMaterial
              vertexColors
              transparent
              opacity={i ? 0.52 : 0.25}
              depthWrite={false}
              side={2}
            />
          </mesh>
        ))}
    </>
  );
}
function Survey({ stage, km, relief }: { stage: number; km: number; relief: number }) {
  const { height, x, width } = reading(stage, km),
    y = height * KM * relief;
  const z = FRONT + 0.042,
    gap = GAPS[stage];
  const gold = "#ffce58";
  return (
    <>
      {width > 0 && (
        <Line
          points={[
            [-gap, 0.22, z],
            [-gap, 0.28, z],
            [gap, 0.28, z],
            [gap, 0.22, z],
          ]}
          color={gold}
          lineWidth={3}
        />
      )}
      <Line
        points={[
          [x, y, z],
          [x, 0.52, z],
        ]}
        color="#ffeeac"
        lineWidth={1.8}
        dashed
        dashSize={0.032}
        gapSize={0.017}
      />
      <mesh position={[x, y, z]}>
        <sphereGeometry args={[0.051]} />
        <meshBasicMaterial color="#ffcc28" toneMapped={false} />
      </mesh>
      <Line
        points={range(128).map((u): XYZ => [
          x,
          reliefKm(stage, x, (u * 2 - 1) * FRONT) * KM * relief + 0.009,
          (u * 2 - 1) * FRONT,
        ])}
        color="#fff6ac"
        lineWidth={1.5}
      />
    </>
  );
}
export default function WilsonCycle() {
  const tr = useT(),
    es = useLang() === "es";
  const { params, trueScale, setParam } = useLabState("params", "trueScale", "setParam");
  const stage = Math.round(params.stage ?? 2),
    f = trueScale ? 1 : 2,
    relief = f,
    gap = GAPS[stage];
  const km = params.stationKm ?? 150,
    water = (params.showSea ?? 1) > 0.5;
  const { playing: running, play, pause } = useLabState("playing", "play", "pause");
  useLabTick(1 / 19.2);
  const sample = reading(stage, km);
  const previous = stage > 0 ? elevationKm(stage - 1, sample.x) : null;
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => {
      if (stage === 5) pause();
      else setParam("stage", stage + 1);
    }, 3200);
    return () => clearTimeout(timer);
  }, [running, stage, setParam, pause]);
  return (
    <>
      <ScienceStudio
        slug="wilson-cycle"
        camera={[1.58, 4.65, 7.7]}
        scale={tr(
          "Depths and layer thicknesses ×2 · surface relief ×4 · idealized 300 km section through a basin · relief and layers schematic",
        )}
        trueScale={tr(
          "1 scene unit = 50 km in every direction · the section is not the full width of a real ocean",
        )}
      >
        <group scale-y={f}>
          <Landscape stage={stage} relief={relief} water={water} />
          {[-1, 1].map((side) => (
            <Current
              key={side}
              size={0.066}
              count={2}
              pace={3}
              color="#fff5d7"
              points={range(32).map((t): XYZ => {
                const u = stage < 3 ? t : 1 - t;
                const x = side * (1.76 + 0.94 * u);
                return [x, -0.245, FRONT + 0.045];
              })}
            />
          ))}
          <Survey stage={stage} km={km} relief={relief} />
        </group>
      </ScienceStudio>
      <ScienceReadout>
        <div className="mb-1 flex flex-wrap gap-2 items-center">
          <StudyButton
            aria-pressed={running}
            onClick={() => {
              if (!running && stage === 5) setParam("stage", 0);
              if (running) pause();
              else play();
            }}
          >
            {es
              ? running
                ? "Pausar"
                : "Ver secuencia"
              : running
                ? "Pause sequence"
                : "Play sequence"}
          </StudyButton>
          {stage !== 5 && (
            <StudyButton aria-pressed={water} onClick={() => setParam("showSea", water ? 0 : 1)}>
              {es ? "Agua" : "Water"}
            </StudyButton>
          )}
          <label>
            {es ? "Perfil" : "Transect"}{" "}
            <input
              type="range"
              min={0}
              max={300}
              step={1}
              value={km}
              onChange={(e) => setParam("stationKm", Number(e.target.value))}
            />{" "}
            {km} km
          </label>
          <span>
            {es ? "Elevación" : "Elevation"} {sample.height.toFixed(2)} km{" "}
            {previous !== null && (
              <>
                {" "}
                · Δ {(sample.height - previous).toFixed(2)} km{" "}
                {es ? "desde la fase anterior" : "from previous stage"}
              </>
            )}
          </span>
        </div>
        <div className="pointer-events-auto mb-2 flex flex-wrap justify-center gap-1">
          {STAGES.map((name, i) => (
            <button
              key={name}
              type="button"
              aria-pressed={i === stage}
              onClick={() => {
                pause();
                setParam("stage", i);
              }}
              className={`min-h-11 rounded-lg border px-2 text-xs ${i === stage ? "border-glacier text-chalk" : "border-white/10 text-mist"}`}
            >
              {i + 1}. {tr(name)}
            </button>
          ))}
        </div>
        <strong>{tr(STAGES[stage])}</strong>{" "}
        {stage > 0 &&
          stage < 5 &&
          tr("The gold bar spans {width} km of model ocean.", {
            width: Math.round((2 * gap) / KM),
          })}{" "}
        {stage < 3
          ? tr("Extension and spreading can open a basin.")
          : stage < 5
            ? tr(
                "The oceanic plate sinks at the trench. The lighter continental crust resists sinking.",
              )
            : tr(
                "Collision thickens the crust. Look along the seam between the continents for pieces of the old ocean floor.",
              )}{" "}
        <br />
        {tr(
          "Select a stage to compare the structure. The reference continental crust is 35 km thick and oceanic crust about 7 km thick.",
        )}
      </ScienceReadout>
    </>
  );
}
