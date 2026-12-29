import { useMemo, useState } from "react";
import { Color } from "three";
import { Line } from "@react-three/drei";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "../tick";
import { useT } from "@/lib/i18n";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { StudyButton } from "../shared/study-button";
import { TidalSurface } from "../shared/tidal-surface";
import { HabitatMesh, Drift, Skin } from "../shared/relief";
import { range, type XYZ } from "../shared/relief-geometry";
import { shoreMesh, ramp } from "../shared/shores";
import { landscapeRandom as rand } from "../shared/landscape-noise";
import { baseCoast, cliff, driftHeight, lagoon, spitEnd, lip, opening, hooked } from "./headland";
function Headland({ stage, compare }: { stage: number; compare: boolean }) {
  const rocks = useMemo(
    () => (stage < 2 ? [cliff(stage, 2)] : [cliff(stage, 0), cliff(stage, 1)]),
    [stage],
  );
  return (
    <>
      {rocks.map((geometry, i) => (
        <Skin key={i} geometry={geometry} />
      ))}
      {compare &&
        stage > 1 &&
        [lip, opening].map((h, i) => (
          <Line
            key={i}
            points={range(91).map((u): XYZ => {
              const x = -0.55 + u * 1.82;
              return [x, h(x), 0.21];
            })}
            dashed
            dashSize={0.07}
            gapSize={0.05}
            color="#fdb341"
            lineWidth={2}
          />
        ))}
      {range(39).map((u, i) => {
        const x = -1.52 + 3.81 * u,
          z = 0.29 + rand(i + 4) * 0.43,
          s = 0.035 + rand(i + 51) ** 3 * 0.15;
        if (x > -0.51 && x < 1.22 && stage < 2) return null;
        return (
          <mesh key={i} position={[x, -0.016, z]} rotation={[u, i, 2 * u]}>
            <dodecahedronGeometry args={[s]} />
            <meshStandardMaterial color="#a4947a" flatShading />
          </mesh>
        );
      })}
    </>
  );
}
export default function Coasts() {
  const tr = useT(),
    { params, trueScale, setParam } = useLabState("params", "trueScale", "setParam");
  useLabTick(1 / 37);
  const [compare, setCompare] = useState(false);
  const mode = Math.round(params.view ?? 0),
    stage = Math.round(params.stage ?? 1),
    constructive = params.constructive > 0.5,
    groyne = params.groyne > 0.5,
    drift = params.drift > 0.5,
    tip = spitEnd(params.spit ?? 0.6),
    v = trueScale || mode === 0 ? 1 : 2;
  const { land, bed, path } = useMemo(() => {
    const bed = (x: number, z: number) =>
      v *
      (mode === 0
        ? baseCoast(x, z)
        : mode === 1
          ? driftHeight(x, z, constructive, groyne)
          : lagoon(x, z, tip));
    const land = shoreMesh(
      bed,
      (x, z, y, c) => {
        c.set(mode === 0 ? "#d8c9a7" : "#efcd8d").lerp(
          new Color("#85964b"),
          ramp(mode === 0 ? (y - 1.03) / 0.26 : (y / v - 0.12) / 0.21),
        );
      },
      (x, z) => (bed(x, z) / v > (mode === 0 ? 1.22 : 0.33) ? 0.66 : 0),
    );
    const path = range(205).map((u): XYZ => {
      const steps = mode === 1 && groyne ? 6 : 13;
      const k = u * steps,
        frac = k % 1;
      const x =
        mode === 2
          ? -2.15 + u * (tip + 2.15)
          : -2.72 + (Math.floor(k) + Math.min(1, frac * 2)) * 0.436;
      const z =
        mode === 2
          ? hooked(x, tip) + 0.36
          : 0.59 -
            (constructive ? 1.04 : 0.8) * Math.sin(Math.PI * frac) +
            (groyne && x < 0 ? 0.44 * Math.exp(-x * x) : 0);
      return [x, Math.max(0, bed(x, z)) + 0.042, z];
    });
    return { land, bed, path };
  }, [mode, v, constructive, groyne, tip]);
  const sea = useMemo(() => (x: number, z: number) => 0.009 * Math.cos(z * 16 + x * 4), []);
  return (
    <>
      <ScienceStudio
        slug="coasts"
        camera={mode === 0 ? [2.85, 2.66, 7.8] : [1, 7.9, 4]}
        key={mode}
        scale={
          mode === 0
            ? tr("Headland: 1 scene unit = 10 m · common distances")
            : tr("Beach / spit: 1 scene unit = 20 m · vertical ×2")
        }
        trueScale={
          mode === 0
            ? tr("Headland: common 10 m scale · water symbols enlarged")
            : tr("Beach / spit: common 20 m scale · grains and vegetation enlarged")
        }
      >
        <HabitatMesh land={land} />
        <TidalSurface bed={bed} level={sea} wind={constructive ? 0.26 : 0.78} />
        {mode === 0 ? (
          <Headland stage={stage} compare={compare} />
        ) : (
          <>
            {mode === 1 &&
              groyne &&
              range(25).map((u, i) => (
                <mesh key={i} position={[0, 0.045, 1.21 - 2.24 * u]}>
                  <cylinderGeometry args={[0.051, 0.052, 0.55, 8]} />
                  <meshStandardMaterial color="#714d2e" />
                </mesh>
              ))}
            {drift && (
              <>
                <Line points={path} color="#ffe694" transparent opacity={0.68} lineWidth={1.3} />
                <Drift path={path} color="#fca029" radius={0.046} count={8} pace={1} />
              </>
            )}
          </>
        )}
      </ScienceStudio>
      <ScienceReadout>
        {mode === 0 && (
          <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
            {[tr("Cave"), tr("Arch"), tr("Stack"), tr("Stump")].map((n, i) => (
              <StudyButton
                key={n}
                aria-pressed={stage === i}
                onClick={() => {
                  setParam("stage", i);
                }}
              >
                {n}
              </StudyButton>
            ))}
            {stage >= 2 && (
              <StudyButton aria-pressed={compare} onClick={() => setCompare(!compare)}>
                {tr("Overlay former arch")}
              </StudyButton>
            )}
          </div>
        )}
        {mode === 0
          ? tr(
              "Look into the cave from the sea, then compare the arch, stack and stump. The chalk headland, banded with dark flint, stands on a wave-cut platform; the cave has a back wall.",
            )
          : mode === 1
            ? tr(
                "Swash moves grains diagonally up the beach; backwash returns them straight downslope. The zigzag is one simplified pathway.",
              )
            : tr(
                "A spit grows from the shore across a bay, sheltering a shallow lagoon with salt marsh behind it. Change Spit extent to compare its length; the water beyond its tip stays open.",
              )}{" "}
        <br />
        {mode === 1
          ? groyne
            ? tr(
                "Groyne on: grains are trapped on the up-drift side, so less reaches the beach beyond. The groyne creates no new sediment.",
              )
            : tr(
                "Toggle Constructive waves to compare a beach with a berm and an eroded beach; both are example profiles.",
              )
          : tr(
              "No erosion or growth rate is calculated. Rock structure, waves, tides and sediment supply control real coasts.",
            )}
      </ScienceReadout>
    </>
  );
}
