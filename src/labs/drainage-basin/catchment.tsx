import { basinStops as stops } from "@/lib/river-observations";
import { StudyButton } from "../shared/study-button";
import { useLabState } from "@/lib/store/lab-controls";
import { useLabTick } from "@/labs/tick";
import { Valley } from "./landscape";
import { tracer, position } from "./network";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { Line } from "@react-three/drei";
import { Tag } from "../shared/kit";
import { useT } from "@/lib/i18n";

const route = (t: number, side: number) => position(tracer(t, side), 0.035);
export default function DrainageBasin() {
  const tr = useT();
  const { params, t, setParam, setT, trueScale } = useLabState(
    "params",
    "t",
    "setParam",
    "setT",
    "trueScale",
  );
  useLabTick(1 / 20);
  const focus = Math.round(params.feature ?? 0),
    parts = [
      {
        p: position(tracer(stops[0], 0), 0.115),
        name: tr("Source"),
        note: tr(
          "The beginning of this channel. Real headwaters can be springs, wet ground, snow or glacier melt.",
        ),
      },
      {
        p: position(tracer(stops[1], 1), 0.115),
        name: tr("Tributary"),
        note: tr("A stream that joins a larger river."),
      },
      {
        p: position(tracer(stops[2], 0), 0.115),
        name: tr("Confluence"),
        note: tr("The place where two channels join."),
      },
      {
        p: position(tracer(stops[3], 0), 0.115),
        name: tr("Outlet"),
        note: tr(
          "Water leaves the catchment here. A river’s mouth is where it enters a lake, the sea or a larger river.",
        ),
      },
    ];
  return (
    <>
      <ScienceStudio
        slug="drainage-basin"
        scale={tr(
          "Cawston Creek drainage map adapted from Steven Earle, Physical Geology, Fig. 13.4. Elevations are illustrative",
        )}
        trueScale={tr("Shows how the catchment fits together · not a surveyed elevation model")}
        camera={[-0.65, 8, 3.7]}
        horizon
      >
        <group scale={[1, trueScale ? 0.58 : 1, 1]}>
          <Valley sub={focus === 1} overlay={params.overlay > 0.5} />
          <Tag
            pos={parts[focus].p}
            text={parts[focus].name}
            note={parts[focus].note}
            occlude={false}
            priority={1}
          />
          {(focus === 1 || focus === 2) && t < 0.5 && (
            <mesh position={route(t, focus === 1 ? 0 : 1)}>
              <sphereGeometry args={[0.051, 18, 12]} />
              <meshBasicMaterial color="#98deff" />
            </mesh>
          )}
          {t > 0.001 && (
            <Line
              points={Array.from({ length: 120 }, (_, i) =>
                route((t * i) / 119, focus === 1 ? 1 : 0),
              )}
              color="#ffe2a5"
              lineWidth={1.7}
            />
          )}
          <mesh position={route(t, focus === 1 ? 1 : 0)}>
            <sphereGeometry args={[0.053, 16, 16]} />
            <meshBasicMaterial color="#ffcf74" />
          </mesh>
        </group>
      </ScienceStudio>
      <ScienceReadout>
        <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
          {parts
            .map((p) => p.name)
            .map((n, i) => (
              <StudyButton
                key={n}
                aria-pressed={focus === i}
                onClick={() => {
                  setParam("feature", i);
                  setT(stops[i]);
                }}
              >
                {n}
              </StudyButton>
            ))}
        </div>
        <strong>{parts[focus].name}.</strong> {parts[focus].note}{" "}
        {params.overlay > 0.5
          ? tr(
              "The gold line is the surface drainage divide: all the land inside it drains to the outlet, not just the blue channel. Groundwater divides can differ.",
            )
          : tr(
              "Turn on Basin overlay to see the drainage divide. All the land inside it drains to the outlet, not just the blue channel.",
            )}
      </ScienceReadout>
    </>
  );
}
