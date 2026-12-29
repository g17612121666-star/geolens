import { useState } from "react";
import { passage } from "./station";
import { StudyButton } from "../shared/study-button";
import { useMemo } from "react";
import * as THREE from "three";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "@/labs/tick";
import { frontSection } from "@/lib/front-science";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { RainStreaks } from "../atmosphere-layers/weather-volumes";
import { Buildings } from "../shared/hazard-parts";
import { settlement } from "../shared/hazard-utils";
import { useT, useLang } from "@/lib/i18n";
import { Line } from "@react-three/drei";
import { patch, range, type XYZ } from "../shared/relief-geometry";
import { Skin } from "../shared/relief";
import { landscapeNoise as n, landscapeRandom as r } from "../shared/landscape-noise";
import { Billows, Current, type Puff } from "../shared/weather-flow";
const ground = (x: number, z: number) =>
  -0.02 +
  0.018 * n(5 * x, z) +
  Math.pow(Math.max(0, -z - 0.58), 2) * (0.15 + 0.21 * n(x * 3, z * 2));
function Valley() {
  const { fields, town } = useMemo(() => {
    const fields = patch(300, 160, (u, v, c) => {
      const x = 6 * u - 3,
        z = 3 * v - 1.5,
        y = ground(x, z),
        a = (x + 0.11 * z) * 4,
        b = (z - 0.14 * x) * 5;
      c.set("#719444").lerp(new THREE.Color("#e4b763"), r(Math.floor(a) + 82 * Math.floor(b)));
      if (Math.abs(Math.sin(a * Math.PI) * Math.sin(b * Math.PI)) < 0.08) c.multiplyScalar(0.62);
      if (Math.abs(z - 0.14 * Math.sin(3 * x)) < 0.026) c.set("#e0d7ac");
      c.lerp(new THREE.Color("#244e44"), THREE.MathUtils.smoothstep(-z, 0.55, 1.1)).multiplyScalar(
        0.72 + 0.48 * n(22 * x, 23 * z),
      );
      return [x, y, z];
    });
    return {
      fields,
      town: settlement(-0.45, 0.31, 48, 0.91, 0.095, 35, (_, z) => z > -0.4 && z < 1),
    };
  }, []);
  return (
    <group>
      <Skin geometry={fields} />
      <Buildings items={town} ground={ground} />
    </group>
  );
}
function Sky({ s }: { s: ReturnType<typeof frontSection> }) {
  const x0 = (s.occluded ? s.meeting : s.coldFront) / 100,
    x1 = (s.occluded ? s.meeting : s.warmFront) / 100;
  const storm = useMemo(() => {
    const p: Puff[] = [];
    for (let i = 0; i < 103; i++) {
      const a = r(i),
        x = -0.34 * a + (r(i + 465) - 0.5) * (0.38 + 0.38 * a ** 4);
      p.push([
        x,
        0.39 + 0.72 * a,
        r(i + 400) * 1.78 - 1,
        0.12 + 0.1 * r(757 + i),
        0.13 + 0.08 * r(i + 323),
        0.19,
        0.1 + 0.88 * a,
      ]);
    }
    return p;
  }, []);
  const sheet = useMemo(
    () =>
      range(88).map((_, i): Puff => {
        const x = r(i + 152) * 1.64;
        return [
          x,
          0.39 + x * 0.17 + r(i) * 0.086,
          r(i + 311) * 1.7 - 1,
          0.23,
          0.066 + 0.05 * r(i + 824),
          0.24,
          0.42 + 0.44 * r(i),
        ];
      }),
    [],
  );
  const base = (x: number) => s.warmBase(100 * x) * 0.2;
  return (
    <>
      <group position={[x0 - 0.08, 0, 0]}>
        <Billows puffs={storm} />
        <RainStreaks
          width={0.45}
          height={0.35}
          depth={1.62}
          count={310}
          position={[0, 0.35, -0.1]}
        />
      </group>
      <group position={[x1, 0, 0]} scale-x={Math.min(1, (3 - x1) / 1.85)}>
        <Billows puffs={sheet} />
        <RainStreaks
          width={0.85}
          height={0.42}
          depth={1.5}
          count={145}
          position={[0.46, 0.42, -0.1]}
        />
      </group>
      {[-1, 1].map((d) => {
        const origin = d < 0 ? x0 : x1;
        return (
          <Current
            key={d}
            color="#e77518"
            count={3}
            size={0.052}
            points={range(50).map((u): XYZ => {
              const x = origin + d * u * Math.min(1.9, 2.96 - origin * d);
              return [x, base(x) + 0.08 + 0.28 * u, 1.17];
            })}
          />
        );
      })}
    </>
  );
}
function Layers({ s }: { s: ReturnType<typeof frontSection> }) {
  const air = useMemo(
    () =>
      [
        { color: "#2367c2", lo: () => 0, hi: s.cold },
        { color: "#7f7ed7", lo: s.cold, hi: s.warmBase },
        { color: "#ffa035", lo: s.warmBase, hi: () => s.ceiling },
      ].map(({ color, lo, hi }) => {
        const face = patch(300, 2, (u, v, c) => {
          const x = 600 * u - 300;
          c.set(color).lerp(new THREE.Color("#ffffff"), 0.47 * v);
          return [x / 100, 0.2 * (lo(x) * (1 - v) + hi(x) * v), 1.49];
        });
        const top = patch(300, 2, (u, v, c) => {
          c.set(color);
          return [6 * u - 3, 0.2 * hi(600 * u - 300), 3 * v - 1.5];
        });
        return { face, top, color };
      }),
    [s],
  );
  return (
    <>
      {air.map(({ face, top, color }, i) => (
        <group key={color}>
          <mesh geometry={face}>
            <meshBasicMaterial
              vertexColors
              side={THREE.DoubleSide}
              transparent
              opacity={0.49}
              toneMapped={false}
              depthWrite={false}
            />
          </mesh>
          {i !== 2 && (
            <mesh geometry={top}>
              <meshBasicMaterial
                vertexColors
                side={THREE.DoubleSide}
                transparent
                opacity={0.24}
                toneMapped={false}
                depthWrite={false}
              />
            </mesh>
          )}
        </group>
      ))}
      {[-1, 1].map((d) => {
        const start = (s.occluded ? s.meeting : d < 0 ? s.coldFront : s.warmFront) / 100,
          color = d < 0 ? "#136ce8" : "#e94534";
        return (
          <group key={d}>
            <Line
              color={color}
              lineWidth={3}
              points={range(101).map((u): XYZ => {
                const x = start + (d * 3 - start) * u;
                return [x, 0.2 * s.warmBase(x * 100), 1.5];
              })}
            />
            {(!s.occluded || d < 0) && (
              <Line
                points={[
                  [start, 0.016, -1.45],
                  [start, 0.016, 1.5],
                ]}
                color={s.occluded ? "#9e39ae" : color}
                lineWidth={4}
              />
            )}
          </group>
        );
      })}
      {s.occluded && (
        <Line
          points={[
            [s.meeting / 100, 0, 1.5],
            [s.meeting / 100, s.liftAtMeeting * 0.2, 1.5],
          ]}
          color="#9638ad"
          lineWidth={4}
        />
      )}
    </>
  );
}
export default function Fronts() {
  const tr = useT();
  const { t, trueScale, setT } = useLabState("t", "trueScale", "setT");
  const [station, setStation] = useState<number | null>(null);
  const visit = passage(station ?? 120);
  const arrival = visit.hasWarmSector ? visit.warm : visit.cold;

  useLabTick(1 / 45);
  const f = trueScale ? 1 : 20,
    s = useMemo(() => frontSection(t), [t]);
  const [layers, setLayers] = useState(true),
    es = useLang() === "es";
  return (
    <>
      <ScienceStudio
        slug="fronts"
        lights={false}
        scale={tr("Vertical dimensions ×20 · cold slope 1:50 · warm slope 1:150")}
        trueScale={tr("Same scale in every direction · 1 scene unit = 100 km")}
        camera={[1, 3.95, 8]}
      >
        <hemisphereLight args={["#fffdfa", "#8496bf", 1.16]} />
        <directionalLight position={[-4, 5, 2]} intensity={1.85} />
        <group scale-y={f / 20}>
          <Valley />
          <Sky s={s} />
          {layers && <Layers s={s} />}
        </group>
        {station !== null && (
          <group position={[station / 100, 0, 1.525]}>
            <mesh position-y={0.235}>
              <cylinderGeometry args={[0.014, 0.014, 0.47]} />
              <meshBasicMaterial color="#744418" />
            </mesh>
            <mesh position-y={0.47}>
              <sphereGeometry args={[0.061]} />
              <meshBasicMaterial color="#ffb900" />
            </mesh>
          </group>
        )}
      </ScienceStudio>
      <ScienceReadout>
        <div className="flex flex-wrap mb-1 gap-2 items-center">
          <StudyButton aria-pressed={layers} onClick={() => setLayers(!layers)}>
            {es ? "Masas de aire" : "Air masses"}
          </StudyButton>
          <StudyButton onClick={() => setT(0.22)}>
            {es ? "Sector cálido" : "Warm sector"}
          </StudyButton>
          <StudyButton onClick={() => setT(0.94)}>{es ? "Oclusión" : "Occlusion"}</StudyButton>
          {[120, 210].map((x) => (
            <StudyButton
              key={x}
              aria-pressed={station === x}
              onClick={() => setStation(station === x ? null : x)}
            >
              {x === 120 ? tr("Station A") : tr("Station B")}
            </StudyButton>
          ))}
          {station !== null && (
            <>
              <StudyButton onClick={() => setT(arrival - 0.06)}>{tr("Before arrival")}</StudyButton>
              <StudyButton
                onClick={() =>
                  setT(visit.hasWarmSector ? (visit.warm + visit.cold) / 2 : visit.cold)
                }
              >
                {visit.hasWarmSector ? tr("Between fronts") : tr("Occluded front arrives")}
              </StudyButton>
              <StudyButton onClick={() => setT(visit.cold + 0.06)}>
                {tr("After passage")}
              </StudyButton>
            </>
          )}
        </div>
        {station !== null && (
          <div className="mb-1 text-xs">
            <div
              className="relative my-2 h-2 rounded-full"
              style={{
                background:
                  "linear-gradient(to right,#84bacf " +
                  arrival * 100 +
                  "%,#ec9973 " +
                  arrival * 100 +
                  "%,#ec9973 " +
                  visit.cold * 100 +
                  "%,#467cbe " +
                  visit.cold * 100 +
                  "%)",
              }}
            >
              <span
                className="absolute -top-1 h-4 w-0.5 bg-chalk"
                style={{ left: t * 100 + "%" }}
              />
            </div>
            <span className="text-glacier">
              {t < arrival
                ? tr("Cool air at the station. Will warm air reach the ground?")
                : t < visit.cold
                  ? tr("Warm air now reaches the station. The cold front is still approaching.")
                  : visit.hasWarmSector
                    ? tr("Cold air has replaced the warm air at A.")
                    : tr(
                        "At B the warm air passes overhead. Only cool and cold air reach the ground.",
                      )}
            </span>{" "}
            {tr("The strip tracks surface air from the start to the end of the run.")}
          </div>
        )}
        {tr("Section spans 600 km.")}{" "}
        {s.occluded
          ? tr(
              "Occluded: the cold front has caught the warm front, so the warm air no longer touches the ground. Its lowest point, where the two frontal surfaces meet, is {height} km above the ground.",
              { height: s.liftAtMeeting.toFixed(2) },
            )
          : tr("Surface warm sector {width} km wide.", {
              width: (s.warmFront - s.coldFront).toFixed(0),
            })}{" "}
        <br />
        {tr(
          "Play or drag Process to follow the faster cold front. Slopes and speeds are set by the model, and the clouds are for illustration. A front on a weather chart marks where a sloping boundary meets the ground.",
        )}
      </ScienceReadout>
    </>
  );
}
