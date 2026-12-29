import { useMemo } from "react";
import { Color } from "three";
import { Line } from "@react-three/drei";
import { useLabState } from "@/lib/store/lab-controls";
import { isostaticColumn } from "@/lib/isostasy-science";
import { ScienceStudio, ScienceReadout, Arrow } from "../shared/science-kit";
import { StudyButton } from "../shared/study-button";
import { useT } from "@/lib/i18n";
import { sampleLand } from "../shared/field-sample";
import { HabitatMesh } from "../shared/relief";
import { range, type XYZ } from "../shared/relief-geometry";
import { landscapeNoise as n } from "../shared/landscape-noise";
import { ramp } from "../shared/shores";
import { iceSection, front, crust } from "./load";
export default function Isostasy() {
  const tr = useT(),
    { params, trueScale, setParam } = useLabState("params", "trueScale", "setParam");
  const ice = params.ice ?? 1650,
    result = isostaticColumn(ice),
    gain = trueScale ? 1 : 5;
  const { land, lines, center } = useMemo(() => {
    const at = (x: number, z: number) => iceSection(x, z, ice, gain);
    const land = sampleLand(
      4.38,
      front,
      -3.14,
      (x, z) => at(x, z).top,
      (x, z, y, c) => {
        const { ice: h } = at(x, z);
        const s = n(4 * x, z * 5);
        if (h > 0) {
          c.set("#9fd6e8").lerp(new Color("#f6fdff"), 0.25 + 0.68 * n(x * 2, z * 2));
          const crack = Math.sin(39 * x + 12 * s + z * 6);
          if (crack > 0.84 && h < ice * 0.72) c.multiplyScalar(0.68);
        } else
          c.set("#7d8f50")
            .lerp(new Color("#65564e"), ramp((y - 1.5) / 0.67))
            .lerp(new Color("#fffdf1"), ramp((y + s * 0.16 - 2.11) / 0.48));
      },
      (x, z, y, c) => {
        const { moho, land } = at(x, z);
        const d = land - y,
          s = n(7 * x + z * 3, 7 * y);
        if (d < 0)
          c.set("#4498be").lerp(
            new Color("#dcf8fc"),
            0.27 + 0.49 * s + 0.13 * Math.cos(57 * d + 3 * x),
          );
        else if (y < moho)
          c.set("#8a2b19").lerp(
            new Color("#ff982f"),
            0.29 + 0.39 * n(x * 2, y * 3) + 0.19 * Math.cos(9 * y + 2 * x + 3 * s),
          );
        else {
          const fold = d + 0.15 * Math.sin(1.92 * x + z) + 0.057 * s;
          c.set(d < 0.092 ? "#534332" : d < 1.7 ? "#ad8264" : "#734f47").multiplyScalar(
            0.98 + 0.14 * Math.sin(fold * 22) + 0.15 * s,
          );
        }
      },
      (x, z) => (at(x, z).top < 1.84 && Math.abs(x) > 2.66 ? 0.67 : 0),
      208,
    );
    const lines = [0, crust].map((d) =>
      range(168).map((u): XYZ => {
        const x = 7.62 * u - 3.81;
        return [x, at(x, front).land - d, front + 0.025];
      }),
    );
    return { land, lines, center: at(0, front) };
  }, [ice, gain]);
  return (
    <>
      <ScienceStudio
        slug="isostasy"
        camera={[2.48, 4.88, 10.72]}
        scale={tr(
          "The ice and the drop in the land surface look five times larger. The ice sheet’s width is approximate",
        )}
        trueScale={tr("One vertical unit represents 10 km for both ice and rock")}
      >
        <HabitatMesh land={land} />
        {lines.map((line, i) => (
          <group key={i}>
            <Line points={line} color={i ? "#ffcd62" : "#8ff2fb"} lineWidth={2.3} />
            <Line
              points={[
                [-3.82, 1.45 - i * crust, front + 0.051],
                [3.82, 1.45 - i * crust, front + 0.051],
              ]}
              dashed
              dashSize={0.12}
              gapSize={0.08}
              color="#fff6dc"
              lineWidth={1.6}
            />
            {center.drop > 0.05 && (
              <Arrow
                from={[0, center.free - i * crust, front + 0.089]}
                to={[0, center.land - i * crust, front + 0.089]}
                color="#ffbd22"
                width={3}
              />
            )}
          </group>
        ))}
        {ice > 0 &&
          [-1.21, 0, 1.21].map((x) => {
            const y = iceSection(x, 0.57, ice, gain).top;
            return (
              <Arrow
                key={x}
                from={[x, y + 0.15 + ice / 4800, 0.57]}
                to={[x, y + 0.035, 0.57]}
                color="#367eb5"
                width={2.6}
              />
            );
          })}
      </ScienceStudio>
      <ScienceReadout>
        <div className="flex flex-wrap items-center justify-center gap-2 mb-2">
          {[0, 1500, 3000].map((v) => (
            <StudyButton key={v} aria-pressed={ice === v} onClick={() => setParam("ice", v)}>
              {v} m
            </StudyButton>
          ))}
          <span className="text-amber-200">Moho ↓ {result.depression.toFixed(0)} m</span>
        </div>
        {tr(
          "Ice {ice} m → equilibrium depression {depression} m at the center. Mantle / crust / ice densities: 3300 / 2800 / 917 kg/m³.",
          { ice: Math.round(ice), depression: result.depression.toFixed(0) },
        )}{" "}
        <br />
        {tr(
          "More ice pushes the same thickness of rock farther down. Remove the ice and the land rises. The model shows how far it rises. It can’t tell us how long that takes or how global sea level changes.",
        )}
      </ScienceReadout>
    </>
  );
}
