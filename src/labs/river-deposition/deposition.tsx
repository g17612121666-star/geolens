import { grainDepth } from "@/lib/river-observations";
import { StudyButton } from "../shared/study-button";
import { useState } from "react";
import { useMemo } from "react";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "@/labs/tick";
import { settlingDistance, settlingVelocity } from "@/lib/fluvial-science";
import { useT } from "@/lib/i18n";
import { Color } from "three";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { HabitatMesh, Drift } from "../shared/relief";
import { shoreMesh, ramp } from "../shared/shores";
import { TidalSurface } from "../shared/tidal-surface";
import { range, type XYZ } from "../shared/relief-geometry";
import { bend, overbankLevel, plain, fork, mouth, riverBed } from "./alluvium";
export default function RiverDeposition() {
  const tr = useT(),
    { params, t, trueScale } = useLabState("params", "t", "trueScale");
  useLabTick(1 / 40);
  const [station, setStation] = useState(0),
    mode = Math.round(params.feature ?? 0),
    flood = params.flood > 0.5,
    grain = params.grain ?? 40,
    v = trueScale ? 1 : 5;
  const zProbe = bend(0) + [-0.39, 0, 0.48][station],
    surface = 0,
    bed = riverBed(0, 0, zProbe, 0);
  const time = mode === 2 ? Math.round(t * 48) / 48 : 0;
  const level = useMemo(
    () => () => (mode === 1 && flood ? overbankLevel * v : 0),
    [mode, flood, v],
  );
  const { ground, land, paths } = useMemo(() => {
    const ground = (x: number, z: number) => riverBed(mode, x, z, time) * v;
    const land = shoreMesh(
      ground,
      (x, z, y, c) => {
        const h = y / v;
        c.set("#caa465")
          .lerp(new Color("#f6dc96"), ramp(h / 0.016))
          .lerp(new Color(mode === 2 ? "#709449" : "#98aa57"), ramp((h - 0.018) / 0.018))
          .lerp(new Color("#456536"), ramp((h - 0.048) / 0.052));
        if (mode === 1 && Math.abs(z - plain(x)) > 0.88)
          c.set(
            ["#9eab54", "#a7b664", "#ba964e", "#83a356"][
              Math.floor(Math.abs(x * 1.35 + 5) + Math.floor(z * 2 + 6) * 3) % 4
            ],
          );
      },
      (x, z) =>
        mode === 1
          ? ground(x, z) / v > 0.06
            ? 0.53
            : 0
          : ground(x, z) / v > (mode === 2 ? 0.029 : 0.045)
            ? 0.65
            : 0,
      208,
    );
    const paths = (mode === 2 ? [-2, -1, 0, 1, 2] : [-1, 0, 1]).map((k) =>
      range(109).map((u): XYZ => {
        const x = mode === 2 ? -3.15 + (3.45 + mouth(time) - 0.285 * k * k) * u : -2.96 + 5.92 * u;
        const z = mode === 0 ? bend(x) + k * 0.31 : mode === 1 ? plain(x) + k * 0.24 : fork(x, k);
        return [x, 0.025, z];
      }),
    );
    return { ground, land, paths };
  }, [mode, time, v]);
  return (
    <>
      <ScienceStudio
        slug="river-deposition"
        camera={[1.8, 7, 5.6]}
        scale={tr("740 × 530 m reach · relief ×5 · sediment enlarged")}
        trueScale={tr("1 scene unit = 100 m · sediment enlarged")}
      >
        <HabitatMesh land={land} />
        <TidalSurface
          bed={ground}
          level={level}
          mud={mode === 1 && flood ? 0.7 : 0.29}
          wind={0.04}
        />
        <group position-y={level()}>
          {paths.map((path, i) => (
            <Drift
              key={i}
              path={path}
              pace={mode === 0 ? 3 - i * 0.8 : 2}
              radius={0.027}
              color={i === 0 ? "#f6ffff" : "#ffcb65"}
              count={9}
            />
          ))}
        </group>
        {mode === 0 && (
          <group position={[0, 0, zProbe]}>
            <mesh position-y={(0.48 + bed * v) / 2}>
              <cylinderGeometry args={[0.024, 0.024, 0.48 - bed * v, 12]} />
              <meshStandardMaterial color="#e79810" />
            </mesh>
            <mesh position-y={0.48}>
              <sphereGeometry args={[0.063]} />
              <meshStandardMaterial color="#ffd544" />
            </mesh>
            <mesh position-y={0.02} rotation-x={Math.PI / 2}>
              <torusGeometry args={[0.085, 0.014, 8, 26]} />
              <meshBasicMaterial color="#ffbe28" />
            </mesh>
          </group>
        )}
      </ScienceStudio>
      <ScienceReadout>
        <div className="flex items-center gap-2 mb-2">
          <div className="relative h-12 w-5 rounded-b-lg bg-[#80cce6]/50">
            <span
              className="absolute left-1/2 -translate-x-1/2 rounded-full bg-amber-500"
              style={{ width: 8, height: 8, top: grainDepth(grain, t) * 20 }}
            />
          </div>
          {tr("Settling · 2 m / 20 min")} · {(t * 20).toFixed(1)} min ·{" "}
          {grainDepth(grain, t).toFixed(2)} m
        </div>
        {mode === 0 && (
          <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
            {[tr("Outer bank"), tr("Midstream"), tr("Inner bank")].map((n, i) => (
              <StudyButton
                key={n}
                aria-pressed={station === i}
                onClick={() => {
                  setStation(i);
                }}
              >
                {n}
              </StudyButton>
            ))}
            <strong>{tr("Water depth {m} m", { m: ((surface - bed) * 100).toFixed(2) })}</strong>
          </div>
        )}
        {mode === 0
          ? tr(
              "Move the gold probe across the bend. Where does the river run deepest? The sandbar stays fixed as the water flows past.",
            )
          : mode === 1
            ? flood
              ? tr(
                  "Overbank flow shown · natural levees border a lower floodplain. Toggle Overbank water to compare.",
                )
              : tr(
                  "Channel flow shown · natural levees border a lower floodplain. Toggle Overbank water to compare.",
                )
            : tr(
                "A delta of river sediment, crossed by branching distributaries, builds out into the sea. Not every river mouth builds a delta; many end in estuaries.",
              )}{" "}
        <br />
        {tr(
          "Separate settling experiment: {grain} μm quartz spheres settle at {speed} mm/s in still 20 °C fresh water; at 0.1 m/s horizontal transport through 2 m depth, distance ≈ {distance} m. Turbulence and flocculation are excluded.",
          {
            grain: grain.toFixed(0),
            speed: (settlingVelocity(grain * 1e-6) * 1000).toFixed(2),
            distance: settlingDistance(grain * 1e-6).toFixed(0),
          },
        )}
      </ScienceReadout>
    </>
  );
}
