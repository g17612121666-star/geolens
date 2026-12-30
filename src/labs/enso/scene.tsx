import { useMemo, useRef } from "react";
import { Color, type Group } from "three";
import { Line } from "@react-three/drei";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabFrame, useLabTick } from "../tick";
import { ensoSection } from "@/lib/ocean-circulation-science";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { StudyButton } from "../shared/study-button";
import { useLang, useT } from "@/lib/i18n";
import { patch, range, type XYZ } from "../shared/relief-geometry";
import { Skin } from "../shared/relief";
import { Margin } from "../shared/ocean-margin";
import { Current, Billows, type Puff } from "../shared/weather-flow";
import { RainStreaks } from "../atmosphere-layers/weather-volumes";
import { landscapeNoise as n, landscapeRandom as r } from "../shared/landscape-noise";
import { seaSurfaceTemperature, isothermX, sstColor, SST_GRADIENT } from "./sst";
import { mooring } from "./pacific";

function Convection({ x }: { x: number }) {
  const group = useRef<Group>(null);
  const cloud = useMemo(
    () =>
      Array.from({ length: 54 }, (_, i): Puff => {
        const a = r(i + 21) * 2 - 1,
          y = r(i + 81) * (1 - a * a);
        return [
          a * 0.63,
          0.93 + y * 0.57,
          -0.85 + 0.67 * (r(i + 51) - 0.5),
          0.23 + 0.09 * r(i + 254),
          0.17 + 0.14 * y,
          0.27,
          0.4 + 0.49 * y,
        ];
      }),
    [],
  );
  useLabFrame((t) => {
    if (group.current) {
      group.current.position.x = x + 0.058 * Math.sin(t * 4 * Math.PI);
      group.current.scale.y = 1 + 0.044 * Math.cos(t * 6 * Math.PI);
    }
  });
  return (
    <group ref={group} position={[x, 0, 0]}>
      <Billows puffs={cloud} />
      <RainStreaks
        height={0.9}
        width={1.09}
        depth={0.51}
        wind={-0.084}
        count={160}
        position={[0, 0.9, -0.8]}
      />
    </group>
  );
}
function Pacific({ phase, real }: { phase: number; real: boolean }) {
  const f = (real ? 1 : 10000) / 3000000;
  const model = useMemo(() => {
    const c = ensoSection(phase);
    const top = patch(198, 84, (u, v, col) => {
      const x = 5 * u - 2.5,
        w = n(45 * x, v * 56);
      sstColor(seaSurfaceTemperature(x, -v * 0.8, c.westTemperature, c.eastTemperature), col);
      col.multiplyScalar(0.88 + 0.23 * w);
      return [x, real ? 0 : 0.019 * w * Math.sin(v * Math.PI), -2 * v];
    });
    const face = patch(196, 100, (u, v, col) => {
      const { x, depth, sst } = mooring(phase, u);
      const d = 500 * v;
      sstColor(sst, col)
        .lerp(new Color("#1476a4"), 0.5 + 0.5 * Math.tanh((d - depth) / 24))
        .lerp(new Color("#061944"), v ** 0.74);
      col.multiplyScalar(0.92 + 0.12 * n(x * 26, v * 44));
      return [x, -d * f, 0];
    });
    const back = patch(24, 8, (u, v, col) => {
      col.set("#155c81");
      return [5 * u - 2.5, -500 * f * v, -2];
    });
    const contours = range(11).flatMap((a) => {
      const line = range(60).flatMap((v): XYZ[] => {
        const x = isothermX(20 + 10 * a, -v * 0.8, c.westTemperature, c.eastTemperature);
        return x === null ? [] : [[x, real ? 0.001 : 0.022, -2 * v]];
      });
      return line.length > 2 ? [line] : [];
    });
    const rising = range(51).map((t): XYZ => [
      2.28 - 0.25 * Math.cos(Math.PI * 2 * t) - 0.52 * t,
      -(8 + 320 * (1 - t) ** 2) * f,
      0.028,
    ]);
    return { c, top, face, back, contours, rising };
  }, [phase, real, f]);
  const { c } = model;
  return (
    <>
      <Margin edge={2.5} side={-1} base={-500 * f} />
      <Margin edge={2.5} side={1} base={-500 * f} />
      <Skin geometry={model.top} water />
      <Skin geometry={model.face} water />
      <Skin geometry={model.back} />
      {model.contours.map((p, i) => (
        <Line key={i} points={p} color="#fcf2cb" transparent opacity={0.65} lineWidth={1} />
      ))}
      {!real && (
        <>
          <Line
            points={[
              [-2.5, -c.westDepth * f, 0.018],
              [2.5, -c.eastDepth * f, 0.018],
            ]}
            color="#ffe353"
            lineWidth={3}
          />
          {phase !== 0 && (
            <Line
              points={[
                [-2.5, -180 * f, 0.013],
                [2.5, -60 * f, 0.013],
              ]}
              color="#fffef4"
              dashed
              dashSize={0.06}
              gapSize={0.05}
              lineWidth={1.6}
            />
          )}
          <Current
            points={model.rising}
            count={Math.round(3 + 4 * c.upwelling)}
            pace={c.upwelling * 4}
            size={0.078}
            color="#9efbff"
          />
        </>
      )}
      <Convection x={c.ascentX} />
      <Current
        points={range(96).map((t): XYZ => {
          const a = t * 2 * Math.PI;
          return [
            (2.19 + c.ascentX) / 2 + ((2.19 - c.ascentX) / 2) * Math.cos(a),
            1 - 0.82 * Math.sin(a),
            -0.14,
          ];
        })}
        color="#548698"
        size={0.112}
        count={Math.round(7 + 6 * c.tradeStrength)}
        pace={2 * c.tradeStrength}
      />
    </>
  );
}
export default function Enso() {
  const tr = useT(),
    es = useLang() === "es";
  const { params, setParam, trueScale } = useLabState("params", "setParam", "trueScale");
  useLabTick(1 / 35);
  const phase = params.enso ?? 0,
    c = ensoSection(phase),
    u = params.probe ?? 0.5;
  const probe = mooring(phase, u),
    y = -probe.depth / 300;
  return (
    <>
      <ScienceStudio
        slug="enso"
        camera={[0.54, 2.6, 8]}
        scale={tr("The section spans 15,000 km. Depths are enlarged 10,000 times.")}
        trueScale={tr(
          "Ocean scale is 3,000 km per unit. Airflow and coastal relief are schematic.",
        )}
      >
        <Pacific phase={phase} real={trueScale} />
        {!trueScale && (
          <group position={[probe.x, 0, 0.06]}>
            <Line
              points={[
                [0, 0.06, 0],
                [0, y, 0],
              ]}
              color="#122c42"
              lineWidth={2}
            />
            <mesh position={[0, 0.05, 0]}>
              <cylinderGeometry args={[0.07, 0.048, 0.074, 18]} />
              <meshStandardMaterial color="#ff5c13" />
            </mesh>
            <mesh position={[0, y, 0]}>
              <sphereGeometry args={[0.05, 16, 12]} />
              <meshBasicMaterial color="#fffdd2" />
            </mesh>
          </group>
        )}
      </ScienceStudio>
      <ScienceReadout>
        <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
          {[-1, 0, 1].map((p) => (
            <StudyButton key={p} aria-pressed={phase === p} onClick={() => setParam("enso", p)}>
              {tr(ensoSection(p).phase)}
            </StudyButton>
          ))}
          <label>
            {es ? "Boya" : "Buoy"}{" "}
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(u * 100)}
              onChange={(e) => setParam("probe", +e.target.value / 100)}
            />
          </label>
          <strong>
            {Math.round(u * 15000)} km · {probe.sst.toFixed(1)} °C · {probe.depth.toFixed(0)} m
          </strong>
        </div>
        {tr(
          "{phase}. The gold line lies {west} m below the surface in the west and {east} m in the east.",
          { phase: tr(c.phase), west: c.westDepth.toFixed(0), east: c.eastDepth.toFixed(0) },
        )}{" "}
        {!trueScale &&
          Math.abs(c.eastDepth - 60) > 1 &&
          tr("The dashed line marks the neutral phase.")}{" "}
        {/* The key may wrap on a phone; non-breaking spaces keep the swatch beside its ends. */}
        <span>
          {tr("Sea surface 20 °C")}
          {"\u00a0"}
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-24 rounded-sm align-middle"
            style={{ background: SST_GRADIENT }}
          />
          {"\u00a0"}
          {tr("30 °C, isotherms every 1 °C.")}
        </span>
        <br />
        {tr(
          "Change the phase to move the rain clouds. Press Play to follow the air and the upwelling off Peru. The motion shows a pattern within one phase. It cannot predict next winter’s rain.",
        )}
      </ScienceReadout>
    </>
  );
}
