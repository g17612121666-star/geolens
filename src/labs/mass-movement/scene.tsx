import { useMemo, useState } from "react";
import { Color } from "three";
import { Line } from "@react-three/drei";
import { useLabControls, useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "../tick";
import { useT } from "@/lib/i18n";
import { slumpStability, slumpBase, SLUMP } from "@/lib/slump-science";
import { slideColumn, hillside, Region, rotate, slipSpan } from "./slide";
import { HabitatMesh, Skin } from "../shared/relief";
import { wild, patch, range, smooth, type XYZ } from "../shared/relief-geometry";
import { Woodland } from "../shared/woodland";
import { landscapeNoise as n, landscapeRandom as rand } from "../shared/landscape-noise";
import { Buildings } from "../shared/hazard-parts";
import { settlement } from "../shared/hazard-utils";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { StudyButton } from "../shared/study-button";

const soil = new Color("#8b4b2e"),
  grass = new Color("#a9af5b");
const road = (z: number) => -0.88 + 0.26 * Math.sin(z * 2.56);
const moving = settlement(-0.21, -0.55, 4, 0.51, 0.24, 17, (x, z) => x > -0.53 && z < -0.18);
const village = settlement(2.63, -0.47, 8, 0.86, 0.21, 21, (x) => x > 2.19 && x < 3.12);
function Hillside({ angle, cut, rain }: { angle: number; cut: boolean; rain: number }) {
  const { land, wall, trees, sizes, ground } = useMemo(() => {
    const ground = (x: number, z: number) =>
      slideColumn(x, z, angle).height +
      smooth(1.08, 2.2, Math.abs(z)) * (n(x * 1.6, z * 2) * 0.38 + 0.06 * n(x * 8, z * 8));
    const land = wild({
      length: 3.7,
      width: 2.5,
      cut,
      height: ground,
      resolution: 148,
      count: 1850,
      size: 0.095,
      paint: (x, z, y, c) => {
        const q = slideColumn(x, z, angle),
          d = Math.abs(q.from - road(z));
        c.set("#5e853f").lerp(grass, n(q.from * 2.5, z * 3));
        if (q.region === Region.Scarp || q.region === Region.Toe)
          c.lerp(soil, 0.7 + 0.28 * n(x * 13, z * 12));
        else if (d < 0.145) c.set(d < 0.113 ? "#646061" : "#dac299");
        else if (q.region === Region.Block)
          c.lerp(soil, 0.7 * smooth(0.03, 0.24, angle) * n(q.from * 13, z * 7));
        c.multiplyScalar(1 - 0.16 * rain);
      },
      plant: (x, z) =>
        !slipSpan(z) || x < -2.68 || (x > 1.99 && z > 0.68)
          ? Math.abs(x - road(z)) > 0.22
            ? 0.75
            : 0
          : 0,
    });
    const wall = patch(190, 12, (u, v, c) => {
      const x = -3.7 + 7.4 * u,
        y = ground(x, 0);
      c.set("#75462d").lerp(new Color("#dcb78c"), v * 0.8 + 0.18 * n(x * 4, v * 5));
      return [x, -0.2 + v * (y + 0.2), 0];
    });
    const trees: XYZ[] = [],
      sizes: number[] = [];
    for (let i = 0; i < 320; i++) {
      const x = -2.37 + 3.68 * rand(i),
        z = 1.07 * (2 * rand(340 + i) - 1),
        s = slipSpan(z);
      if (
        !s ||
        x < s.left + 0.06 ||
        x > s.right - 0.5 ||
        Math.abs(x - road(z)) < 0.23 ||
        (cut && z > -0.09) ||
        (x > -0.63 && z < 0) ||
        rand(212 + i) > 0.56
      )
        continue;
      trees.push([x, hillside(x) - 0.024, z]);
      sizes.push(0.06 + rand(i + 765) * 0.095);
    }
    return { land, wall, trees, sizes, ground };
  }, [angle, cut, rain]);
  return (
    <>
      <HabitatMesh land={land} />
      <Buildings items={cut ? village.filter((b) => b.z < -0.13) : village} ground={ground} />
      <group position-y={SLUMP.centreY} rotation-z={angle}>
        <group position-y={-SLUMP.centreY}>
          <Buildings items={moving} ground={hillside} />
          <Woodland trees={trees} sizes={sizes} />
        </group>
      </group>
      {cut && (
        <>
          <Skin geometry={wall} />
          <Line
            points={range(120).map((u): XYZ => {
              const x = SLUMP.left + (SLUMP.right - SLUMP.left) * u;
              return [x, slumpBase(x), 0.014];
            })}
            color="#ffb02b"
            lineWidth={3}
          />
          {rain > 0 && (
            <Line
              points={range(100).map((u): XYZ => {
                const x = SLUMP.left + (SLUMP.right - SLUMP.left) * u;
                return [x, slumpBase(x) + rain * (hillside(x) - slumpBase(x)), 0.02];
              })}
              color="#3cc5ff"
              dashed
              dashSize={0.075}
              gapSize={0.04}
              lineWidth={2}
            />
          )}
        </>
      )}
    </>
  );
}
export default function Slope() {
  const tr = useT(),
    [cut, setCut] = useState(false);
  const { params, setParam, setT } = useLabState("params", "setParam", "setT");
  useLabTick(1 / 30);
  const rain = params.rain ?? 0.15,
    result = useMemo(() => slumpStability(rain), [rain]),
    reach = 0.3 * Math.min(1, Math.max(0, (1 - result.factor) / 0.2)),
    angle = useLabControls((s) => Math.round(s.t * reach * 400) / 400);
  const crown = [SLUMP.left, hillside(SLUMP.left)],
    back = rotate(crown[0], crown[1], angle);
  return (
    <>
      <ScienceStudio
        slug="mass-movement"
        camera={[3.6, 4.2, 7.1]}
        fitKey={String(cut)}
        scale={tr(
          "One common scale · rotation after failure is illustrative · trees and roots enlarged",
        )}
        trueScale={tr(
          "One common scale · rotation after failure is illustrative · trees and roots enlarged",
        )}
      >
        <Hillside angle={angle} cut={cut} rain={rain} />
      </ScienceStudio>
      <ScienceReadout>
        <StudyButton aria-pressed={cut} onClick={() => setCut(!cut)}>
          {tr("Slip surface")}
        </StudyButton>
        <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
          {[tr("Low pressure"), tr("Before slip"), tr("Mid-slide"), tr("After slip")].map(
            (n, i) => (
              <StudyButton
                key={n}
                aria-pressed={
                  i === 0
                    ? rain === 0
                    : rain === 1 && angle === Math.round([0, 0, 0.5, 1][i] * reach * 400) / 400
                }
                onClick={() => {
                  setParam("rain", i === 0 ? 0 : 1);
                  setT([0, 0, 0.5, 1][i]);
                }}
              >
                {n}
              </StudyButton>
            ),
          )}
          {tr("Crown drop {m} m", { m: ((crown[1] - back[1]) * 10).toFixed(2) })}
        </div>
        <div className="mx-auto mb-2 max-w-md" aria-hidden="true">
          <p className="mb-1 text-[11px] text-mist">
            {tr("Factor of safety (resisting ÷ driving forces): below 1 the slope fails")}
          </p>
          <div className="relative h-2.5 rounded-full bg-gradient-to-r from-[#d0402f] via-[#e3b04b] to-[#4c9a5b]">
            <span
              className="absolute top-[-4px] h-[18px] w-[3px] rounded bg-chalk"
              style={{
                left: `${Math.min(100, Math.max(0, ((result.factor - 0.5) / 1.5) * 100))}%`,
              }}
            />
            <span
              className="absolute top-[-6px] h-[22px] w-px bg-chalk/60"
              style={{ left: "33.3%" }}
            />
          </div>
          <div className="mt-1 flex justify-between text-[11px] text-mist">
            <span>{tr("0.5 · fails")}</span>
            <span>{tr("1.0 · balance")}</span>
            <span>{tr("2.0 · stable")}</span>
          </div>
        </div>
        {tr("Starting factor of safety {factor} · maximum pore pressure {pressure} kPa.", {
          factor: result.factor.toFixed(2),
          pressure: result.maxPressure.toFixed(1),
        })}{" "}
        {result.factor < 1
          ? tr("Driving forces exceed resistance: Play shows the slump rotating (illustrative).")
          : tr("Resistance exceeds driving forces: increase Pore pressure to compare.")}{" "}
        <br />
        {tr(
          "The Bishop calculation is for the central section on the cut face, with cohesion of 2 kPa, a friction angle of 15° and unit weight of 20 kN/m³ for the starting slope.",
        )}
      </ScienceReadout>
    </>
  );
}
