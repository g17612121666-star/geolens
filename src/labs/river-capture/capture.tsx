import { useMemo, useState } from "react";
import { Color } from "three";
import { Line } from "@react-three/drei";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "../tick";
import { useT } from "@/lib/i18n";
import { ScienceStudio, ScienceReadout, Arrow } from "../shared/science-kit";
import { StudyButton } from "../shared/study-button";
import { HabitatMesh, Channel, Drift } from "../shared/relief";
import { wild, range, smooth, type XYZ } from "../shared/relief-geometry";
import { north, east, south, lower, heads, drainage } from "./watersheds";
const sand = new Color("#e4c795"),
  rock = new Color("#8f8073");
function Catchment({ stage, scale }: { stage: number; scale: number }) {
  const { land, upper, collector, relict, trail } = useMemo(() => {
    const start = heads[stage],
      diverted = stage === 2;
    const distance = (x: number, z: number) =>
      Math.min(
        Math.abs(north(x) - z),
        Math.hypot(x - south(Math.max(start, z)), Math.min(0, z - start)),
      );
    const land = wild({
      height: (x, z) => drainage(stage, x, z),
      resolution: 226,
      paint: (x, z, y, c) => {
        const r = distance(x, z);
        c.set("#8cab59")
          .lerp(rock, smooth(0.7, 1.53, y))
          .lerp(sand, 1 - smooth(0.1, 0.21, r));
      },
      plant: (x, z) => (distance(x, z) > 0.17 ? 0.86 : 0),
      count: 4200,
      size: 0.033,
    });
    const horizontal = (a: number, b: number) =>
      range(108).map((u): XYZ => {
        const x = a + (b - a) * u;
        return [x, east(x) + 0.011, north(x)];
      });
    const upper = horizontal(-2.85, diverted ? 0 : 2.84);
    const collector = range(90).map((u): XYZ => {
      const z = start + u * (1.65 - start);
      return [south(z), lower(z) + 0.011, z];
    });
    return {
      land,
      upper,
      collector,
      relict: horizontal(0.64, 2.84),
      trail: diverted ? [...upper, ...collector.slice(1)] : upper,
    };
  }, [stage]);
  const h = heads[stage];
  return (
    <group scale={[1, scale, 1]}>
      <HabitatMesh land={land} />
      <Channel path={upper} width={0.097} count={0} />
      <Channel path={collector} width={stage === 2 ? 0.12 : 0.067} count={stage === 2 ? 0 : 6} />
      <Drift path={trail} radius={0.035} count={12} pace={1} />
      {stage === 2 ? (
        <>
          <Channel path={relict} width={0.032} count={3} />
          <Line
            points={range(28).map((u): XYZ => {
              const x = 0.07 + 0.56 * u;
              return [x, drainage(stage, x, north(x)) + 0.033, north(x)];
            })}
            color="#905324"
            dashed
            dashSize={0.045}
            gapSize={0.04}
            lineWidth={2}
          />
        </>
      ) : (
        <Arrow
          from={[south(h + 0.36), lower(h) + 0.16, h + 0.36]}
          to={[south(h), lower(h) + 0.19, h]}
          color="#f59b24"
          width={3}
        />
      )}
    </group>
  );
}
export default function Capture() {
  const tr = useT(),
    { params, trueScale } = useLabState("params", "trueScale"),
    [paired, setPaired] = useState(false);
  useLabTick(1 / 24);
  const stage = Math.max(0, Math.min(2, Math.round(params.stage ?? 0))),
    scale = trueScale ? 1 : 2;
  return (
    <>
      <ScienceStudio
        slug="river-capture"
        camera={[-0.36, 10, 2.42]}
        fitKey={String(paired)}
        scale={tr("Invented 6 × 4 km catchments · relief ×2 · three selected stages")}
        trueScale={tr(
          "1 scene unit = 1 km · common distances · water and vegetation symbols enlarged",
        )}
      >
        {paired ? (
          [0, 2].map((i) => (
            <group key={i} position={[(i - 1) * 3.24, 0, 0]}>
              <Catchment stage={i} scale={scale} />
            </group>
          ))
        ) : (
          <Catchment stage={stage} scale={scale} />
        )}
      </ScienceStudio>
      <ScienceReadout>
        <StudyButton aria-pressed={paired} onClick={() => setPaired(!paired)}>
          {paired ? tr("Return to selected stage") : tr("Compare both valleys")}
        </StudyButton>{" "}
        {paired
          ? tr(
              "Follow the white dots from the same headwaters. Which outlet loses that water when the divide breaks?",
            )
          : [
              tr("Before capture: two separate drainage routes."),
              tr("Headward erosion: the captor approaches the divide."),
              tr(
                "After capture: headwater flow turns into the lower outlet; the former downstream reach loses that supply.",
              ),
            ][stage]}{" "}
        <br />
        {tr(
          "The gold arrow shows headward erosion extending the valley upstream, while its water still flows downstream. The stages are not dated. Play follows the current water route.",
        )}
      </ScienceReadout>
    </>
  );
}
