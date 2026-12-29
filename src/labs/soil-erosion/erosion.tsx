import { StudyButton } from "../shared/study-button";
import { plotWater } from "./water";
import { useLabControls, useLabState } from "@/lib/store/lab-controls";
import { soilExport } from "@/lib/soil-erosion-science";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { RainStreaks } from "../atmosphere-layers/weather-volumes";
import { Fragment, useMemo } from "react";
import { useLabTick } from "../tick";
import { landscapeRandom as random, landscapeNoise as n } from "../shared/landscape-noise";
import { GrassPatch } from "../shared/geomorphic-terrain";
import { HabitatMesh, Drift, Channel } from "../shared/relief";
import { range, type XYZ } from "../shared/relief-geometry";
import { shoreMesh } from "../shared/shores";
import { centre, slope, groove, hillside, incision } from "./field-bed";
import { useT } from "@/lib/i18n";
export default function SoilErosion() {
  const tr = useT(),
    { params, trueScale } = useLabState("params", "trueScale");
  useLabTick(1 / 55);
  const time = useLabControls((s) => Math.round(s.t * 60) / 60),
    covered = params.veg > 0.5,
    wind = params.wind > 0.5;
  const { land, grass, plots } = useMemo(() => {
    const budgets = [false, covered].map((c) => soilExport(time * 60, c, wind));
    const loss = budgets.map((b) => (b.meanLossMm / 5000) * (trueScale ? 1 : 30));
    const ground = hillside(loss, time, wind, covered);
    const land = shoreMesh(
      ground,
      (x, z, y, c) => {
        const p = Number(x > 0),
          d = x - centre(p);
        if (Math.abs(d) > 1 || Math.abs(z) > 2) c.set("#829349");
        else if (covered && p) c.set(n(7 * x, z * 3) > 0.5 ? "#89a23d" : "#71943d");
        else
          c.set(wind ? "#cd9056" : "#ae653b").multiplyScalar(
            0.73 +
              0.5 * n(5 * x, z * 4) -
              (wind ? 0 : 0.55 * incision(d, z) * Math.min(1, time * 9)),
          );
      },
      (x, z) => (Math.abs(x) > 2.32 || z < -2.11 ? 0.75 : 0),
      198,
    );
    const grass = covered
      ? range(1750).map((_, i): XYZ => {
          const x = 0.14 + 1.9 * random(i + 99),
            z = 3.94 * (random(i + 1950) - 0.5);
          return [x, ground(x, z) - 0.008, z];
        })
      : [];
    const plots = budgets.map((b, p) => {
      const x = centre(p),
        green = p === 1 && covered;
      const paths = (wind ? range(green ? 3 : 16) : [-2, -1, 1, 2]).map((k, i) =>
        range(96).map((u): XYZ => {
          const z = -1.88 + 3.88 * u;
          const a =
            x + (wind ? 1.75 * (random(i + 4) - 0.5) + 0.08 * Math.sin(12 * u + i) : groove(z, k));
          const y = ground(a, z);
          return [
            a,
            y +
              (wind
                ? 0.044 + (green ? 0.1 : 0.26) * Math.abs(Math.sin(i + u * 14)) + 0.35 * u ** 6
                : green
                  ? 0.014
                  : 0.027),
            z,
          ];
        }),
      );
      return { x, green, paths, fill: b.exported / soilExport(60, false).exported };
    });
    return { land, grass, plots };
  }, [covered, trueScale, time, wind]);
  return (
    <>
      <ScienceStudio
        slug="soil-erosion"
        camera={[-1.65, 5.7, 6.4]}
        scale={tr(
          "Two 20 × 10 m runoff plots on one 12% slope · surface lowering exaggerated ×30 · rill depths schematic · raindrops and grains enlarged",
        )}
        trueScale={tr(
          "1 scene unit = 5 m · true mean surface lowering · rill depths schematic · raindrops and grains still enlarged",
        )}
      >
        <HabitatMesh land={land} />
        {covered && <GrassPatch positions={grass} height={0.098} color="#779338" />}
        {plots.map(({ x, green, paths, fill }, p) => (
          <Fragment key={p}>
            {!wind && (
              <RainStreaks
                position={[x, 1.64, 0]}
                width={2}
                depth={4}
                height={1.38}
                count={350}
                wind={0.05}
              />
            )}
            {[-1, 1].map((k) => (
              <mesh key={k} position={[x + k, slope(0) + 0.019, 0]} rotation-x={Math.atan(0.12)}>
                <boxGeometry args={[0.036, 0.093, 4.05]} />
                <meshStandardMaterial color="#61472e" />
              </mesh>
            ))}
            {time > 0 &&
              paths.map((path, i) =>
                wind ? (
                  <Drift
                    key={i}
                    path={path}
                    count={green ? 3 : 9}
                    pace={2 + i * 0.08}
                    radius={green ? 0.015 : 0.024}
                    color="#f4c077"
                  />
                ) : (
                  <Channel
                    key={i}
                    path={path}
                    width={green ? 0.012 : 0.038}
                    count={green ? 2 : 7}
                    pace={green ? 1 : 2.6}
                    color={green ? "#75bcd3" : "#b77a35"}
                  />
                ),
              )}
            <group position={[x, 0.087, 2.116]}>
              <mesh>
                <boxGeometry args={[2.04, 0.12, 0.265]} />
                <meshStandardMaterial color="#5e6561" />
              </mesh>
              <mesh position-y={0.062}>
                <boxGeometry args={[1.96, 0.009, 0.207]} />
                <meshStandardMaterial color="#303733" />
              </mesh>
              {!wind && fill > 0 && (
                <mesh position-y={0.067 + fill * 0.054}>
                  <boxGeometry args={[1.96, 0.108 * fill, 0.206]} />
                  <meshStandardMaterial color={green ? "#78b7bd" : "#b77735"} />
                </mesh>
              )}
            </group>
          </Fragment>
        ))}
      </ScienceStudio>
      <SoilReadout covered={covered} wind={wind} />
    </>
  );
}
function SoilReadout({ covered, wind }: { covered: boolean; wind: boolean }) {
  const tr = useT();
  const { t, setT } = useLabState("t", "setT"),
    a = soilExport(t * 60, false, wind),
    b = soilExport(t * 60, covered, wind);
  return (
    <ScienceReadout>
      <div className="flex flex-wrap gap-2 items-center mb-2">
        {tr("Model minute {minute}", { minute: (t * 60).toFixed(1) })}
        {[10, 30, 60].map((m) => (
          <StudyButton
            key={m}
            aria-pressed={Math.abs(t * 60 - m) < 0.001}
            onClick={() => setT(m / 60)}
          >
            {m} min
          </StudyButton>
        ))}
        {covered && a.exported > 0.01 && (
          <span className="text-glacier">
            {tr("Cover kept {kg} kg of soil from leaving the plot.", {
              kg: (a.exported - b.exported).toFixed(1),
            })}
          </span>
        )}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {[a, b].map((plot, i) => {
          const grass = i === 1 && covered;
          const water = plotWater(t * 60, grass);
          return (
            <div key={i} className="text-xs tabular-nums">
              <strong>
                {i === 0
                  ? tr("Bare plot (left)")
                  : grass
                    ? tr("Covered plot (right)")
                    : tr("Bare plot (right)")}
              </strong>
              {!wind && (
                <div className="flex items-center gap-2">
                  <span className="w-36">{tr("Runoff {l} L", { l: water.runoff.toFixed(0) })}</span>
                  <div className="flex-1 rounded-full bg-white/10 h-1.5">
                    <div
                      className="h-full rounded-full bg-[#67bde6]"
                      style={{ width: (100 * water.runoff) / 3600 + "%" }}
                    />
                  </div>
                </div>
              )}
              <div className="flex items-center gap-2">
                <span className="w-36">
                  {tr("Soil lost {kg} kg", { kg: plot.exported.toFixed(1) })}
                </span>
                <div className="flex-1 rounded-full bg-white/10 h-1.5">
                  <div
                    className="h-full rounded-full bg-[#dc9e61]"
                    style={{
                      width: (100 * plot.exported) / soilExport(60, false, wind).exported + "%",
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {!wind && (
        <p className="text-xs text-mist mt-1">
          {tr(
            "Both plots get 30 mm of rain per hour. The model lets 12 mm soak into bare soil and 24 mm into grass each hour.",
          )}
        </p>
      )}
      <br />
      <div className="overflow-x-auto">
        <dl className="mt-1 grid w-fit grid-cols-[auto_auto_auto_auto_auto] gap-x-5 gap-y-0.5 text-left tabular-nums">
          <dt />
          <dd className="text-mist">{tr("Still in place")}</dd>
          <dd className="text-mist">{tr("In transport")}</dd>
          <dd className="text-mist">{tr("Carried off (exported)")}</dd>
          <dd className="text-mist">{tr("Ground lowered (average)")}</dd>
          {[
            { name: tr("Bare plot (left)"), r: a },
            { name: covered ? tr("Covered plot (right)") : tr("Bare plot (right)"), r: b },
          ].map(({ name, r }) => (
            <Fragment key={name}>
              <dt className="text-mist">{name}</dt>
              <dd>{r.remaining.toFixed(0)} kg</dd>
              <dd>{r.moving.toFixed(0)} kg</dd>
              <dd>{r.exported.toFixed(0)} kg</dd>
              <dd>{r.meanLossMm.toFixed(2)} mm</dd>
            </Fragment>
          ))}
        </dl>
      </div>
      <p className="mt-2">
        {tr(
          "Each plot starts with 6000 kg of loose soil. Lowering includes soil still moving downhill. The water budget and soil loss are separate estimates.",
        )}{" "}
        {wind
          ? tr("Dry wind-transport example.")
          : tr(
              "Muddy water runs down the rills into the trough. Rill depths are illustrative.",
            )}{" "}
        {tr("Model values for comparison only, not predictions for a real field.")}
      </p>
    </ScienceReadout>
  );
}
