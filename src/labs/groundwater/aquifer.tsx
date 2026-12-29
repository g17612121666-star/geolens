import { useMemo } from "react";
import { Color } from "three";
import { Line } from "@react-three/drei";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "../tick";
import { useLang, useT } from "@/lib/i18n";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { StudyButton } from "../shared/study-button";
import { patch, range, wild, type XYZ } from "../shared/relief-geometry";
import { HabitatMesh, Drift, Skin } from "../shared/relief";
import { landscapeNoise as n } from "../shared/landscape-noise";
import { transect, tracerRadius } from "./survey";
const land = (x: number, z: number) =>
  40 + (1.1 + Math.abs(x) * 1.7 - z * 3) * (0.75 + n(1.6 * x, z) * 0.55 + 0.2 * n(5 * x, 5 * z));
function Orchard() {
  const model = useMemo(
    () =>
      wild({
        length: 3.125,
        width: 2.35,
        cut: true,
        height: (x, z) => land(x, z) / 10,
        paint: (x, z, _, c) => {
          const f = z - 0.23 * Math.sin(3 * x);
          c.set(f > -0.55 ? "#97a443" : f > -0.66 ? "#e0ba7a" : "#506e30").lerp(
            new Color("#c2bb5b"),
            0.34 * n(5 * x, 3 * z),
          );
        },
        plant: (x, z) => (z - 0.23 * Math.sin(3 * x) < -0.7 ? 0.84 : 0.035),
        size: 0.073,
        count: 1750,
      }),
    [],
  );
  return <HabitatMesh land={model} />;
}
type Profile = ReturnType<typeof transect>;
function Bank({ model, confined }: { model: Profile; confined: boolean }) {
  const mesh = useMemo(
    () =>
      patch(300, 112, (u, v, c) => {
        const x = 3.125 * Math.sign(u - 0.5) * (2 * u - 1) ** 2,
          y = v * (land(x, 0) + 2) - 2;
        const seam = y + 0.52 * Math.sin(2 * x) + n(5 * x, y * 0.15) * 0.7;
        const shade =
          0.78 + 0.21 * n(x * 50, y * 7) + 0.08 * Math.sin(seam * 4) + 0.075 * n(14 * x, seam * 2);
        const wet = y <= model.saturated(x * 40);
        c.set(
          y < 0
            ? "#433732"
            : confined && y >= 12 && y < 15
              ? "#8d4d35"
              : wet
                ? "#238998"
                : "#dfaf6b",
        )
          .lerp(
            new Color(wet ? "#083859" : "#7c4b38"),
            0.2 + 0.21 * Math.sin(seam * 0.79) + 0.32 * (1 - v),
          )
          .multiplyScalar(shade);
        return [x, y / 10, 0];
      }),
    [model, confined],
  );
  return <Skin geometry={mesh} />;
}
function Fan({ model, confined }: { model: Profile; confined: boolean }) {
  const plane = useMemo(
    () =>
      patch(108, 68, (u, v, c) => {
        const r = 125 * u * u,
          a = v * Math.PI;
        c.set(confined ? "#fccb50" : "#49deed").lerp(
          new Color(confined ? "#b14021" : "#104186"),
          Math.min(1, model.drop(r) * 0.19),
        );
        return [(r * Math.cos(a)) / 40, model.level(r) / 10, (r * Math.sin(a)) / 40];
      }),
    [model, confined],
  );
  return <Skin geometry={plane} />;
}
function Bore({ x, h, active }: { x: number; h: number; active?: boolean }) {
  const y = land(x, 0) / 10 + 0.16,
    w = active ? 0.063 : 0.032;
  return (
    <group position={[x, 0, !active && x < 0.1 ? 0.165 : 0.044]}>
      <mesh position={[0, y / 2, 0]}>
        <cylinderGeometry args={[w, w, y, 24, 1, true, 1.45, 3.38]} />
        <meshStandardMaterial color="#566576" side={2} />
      </mesh>
      <mesh position={[0, h / 20, 0]}>
        <cylinderGeometry args={[w * 0.8, w * 0.8, h / 10, 16]} />
        <meshBasicMaterial color="#31cbf1" />
      </mesh>
      <mesh position={[0, h / 10, 0.028]}>
        <sphereGeometry args={[0.049, 16, 10]} />
        <meshBasicMaterial color="#fff5b7" />
      </mesh>
      <mesh position={[0, y, 0]}>
        <cylinderGeometry args={[w * 1.42, w * 1.42, 0.115, 16]} />
        <meshStandardMaterial color={active ? "#e35519" : "#ffe26f"} />
      </mesh>
      {active && (
        <Line
          points={[
            [0, y, 0],
            [0, y + 0.16, 0],
            [-0.24, y + 0.16, 0],
            [-0.24, y - 0.05, 0],
          ]}
          lineWidth={4}
          color="#536069"
        />
      )}
    </group>
  );
}
export default function Groundwater() {
  const tr = useT(),
    es = useLang() === "es";
  const { params, trueScale, setParam } = useLabState("params", "trueScale", "setParam");
  useLabTick(1 / 24);
  const H = params.head ?? 31,
    pump = (params.pump ?? 0) / 800,
    confined = params.confined > 0.5,
    radius = params.probeRadius ?? 10,
    fan = params.fan > 0.5;
  const model = useMemo(() => transect(pump * 800, H, confined), [pump, H, confined]);
  const atWell = model.level(0.2),
    reading = model.level(radius);
  const profile = range(301).map((u): XYZ => {
    const x = 3.125 * Math.sign(u - 0.5) * (2 * u - 1) ** 2;
    return [x, model.level(x * 40) / 10, 0.017];
  });
  return (
    <>
      <ScienceStudio
        slug="groundwater"
        scale={
          es
            ? "Perfil de 250 m · vertical ×4 · pozos y trazadores esquemáticos"
            : "250 m transect · vertical ×4 · well diameters and tracers illustrative"
        }
        trueScale={es ? "Escala uniforme · 40 m por unidad" : "Equal scales · 40 m per unit"}
        camera={[1.65, 2.45, 8]}
      >
        <group scale={[1, trueScale ? 0.25 : 1, 1]} position={[0, trueScale ? -0.54 : -2.15, 0]}>
          <Orchard />
          <Bank model={model} confined={confined} />
          {fan && <Fan model={model} confined={confined} />}
          <Line points={profile} color={confined ? "#ffca38" : "#7bffff"} lineWidth={3} />
          {pump > 0 && (
            <Line
              points={[
                [-3.125, H / 10, 0.016],
                [3.125, H / 10, 0.016],
              ]}
              dashed
              dashSize={0.08}
              gapSize={0.05}
              color="#fff9e2"
              lineWidth={1.6}
            />
          )}
          <Bore x={0} h={atWell} active />
          <Bore x={radius / 40} h={reading} />
          {pump > 0 &&
            [-1, 1].flatMap((sign) =>
              [0.21, 0.5, 0.79].map((depth, j) => (
                <Drift
                  key={sign * 4 + j}
                  path={range(100).map((u) => {
                    const r = tracerRadius(u);
                    return [(sign * r) / 40, (model.saturated(r) * depth) / 10, 0.024];
                  })}
                  count={10 + j}
                  pace={pump * 4}
                  radius={0.022}
                  color="#bbffff"
                />
              )),
            )}
          {pump > 0 && (
            <Drift
              path={[
                [0, 0.1, 0.09],
                [0, 2, 0.09],
                [0, land(0, 0) / 10 + 0.16, 0.09],
              ]}
              pace={pump * 6}
              count={10}
              radius={0.021}
            />
          )}
        </group>
      </ScienceStudio>
      <ScienceReadout>
        <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
          <StudyButton
            aria-pressed={pump === 0.5}
            onClick={() => setParam("pump", pump === 0.5 ? 0 : 400)}
          >
            {tr("Pump 400 m³ a day")}
          </StudyButton>
          <StudyButton aria-pressed={fan} onClick={() => setParam("fan", +!fan)}>
            {es ? "Superficie de carga" : "Head surface"}
          </StudyButton>
          <StudyButton aria-pressed={confined} onClick={() => setParam("confined", +!confined)}>
            {tr("Confined aquifer")}
          </StudyButton>
          {[1, 10, 50, 100].map((r) => (
            <StudyButton
              key={r}
              aria-pressed={radius === r}
              onClick={() => setParam("probeRadius", r)}
            >
              {r} m
            </StudyButton>
          ))}
          {pump === 0
            ? tr("Start the pump, then compare the water level near the well and farther away.")
            : tr("At {r} m from the well the head has fallen by {d} m.", {
                r: radius,
                d: (H - reading).toFixed(2),
              })}
        </div>
        <span className="formula">
          {tr(
            "Q = {q} m³/day · boundary head {head} m · well head {well} m · drawdown {drawdown} m.",
            {
              q: (pump * 800).toFixed(0),
              head: H.toFixed(1),
              well: atWell.toFixed(2),
              drawdown: (H - atWell).toFixed(2),
            },
          )}
        </span>{" "}
        <br />
        {confined
          ? tr(
              "Confined: the 12 m aquifer stays saturated; gold is the potentiometric surface (level water would rise to in a well).",
            )
          : tr("Unconfined: blue marks the top of saturated pores.")}{" "}
        {tr(
          "K = 10 m/day, fixed head at 500 m, well radius 0.2 m. Steady Thiem / Dupuit approximation.",
        )}{" "}
        {pump > 0
          ? tr("Play to watch water in the pores move toward the well, fastest close to it.")
          : tr("Raise Pump above zero to see water flow toward the well.")}
      </ScienceReadout>
    </>
  );
}
